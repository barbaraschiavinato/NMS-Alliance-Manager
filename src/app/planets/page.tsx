import { auth } from "@/auth";
import { LoginScreen } from "@/components/pages/login-screen";
import { getMissingAuthConfiguration } from "@/lib/auth/local-auth";
import { PlanetsPage } from "@/components/pages/planets-page";
import { PendingApproval } from "@/components/pages/pending-approval";
import { getCurrentMember, hasRole } from "@/lib/auth/authorization";
import { readAccessData } from "@/lib/members/access-store";
import { readAllStationPortals, readStationPortals } from "@/lib/stations/stations-store";
import { readMissions } from "@/lib/missions/store";
import { canSeeOrphanedMission, isOrphanedMission, isOrphanedStation } from "@/lib/members/orphans";
import { loadPlanetDestinations, newestSystems } from "@/lib/planets/planet-destinations";
import { planetSystemsPageSize } from "@/lib/navigation/pagination";

export const dynamic = "force-dynamic";

export default async function PlanetsRoute() {
  const accessData = await readAccessData();
  const { alliance } = accessData;
  const missingConfiguration = getMissingAuthConfiguration();
  if (missingConfiguration.length > 0) {
    return (
      <LoginScreen
        allianceLogoUrl={alliance.logoUrl}
        allianceName={alliance.name}
        missingConfiguration={missingConfiguration}
      />
    );
  }
  const session = await auth();
  if (!session?.user?.email) return <LoginScreen allianceLogoUrl={alliance.logoUrl} allianceName={alliance.name} />;
  const member = await getCurrentMember({ allowPending: true, allowBlocked: true });
  if (!member) return <LoginScreen allianceLogoUrl={alliance.logoUrl} allianceName={alliance.name} />;
  if (member.membershipStatus !== "approved") return <PendingApproval member={member} />;

  const canManage = hasRole(member, "moderator");
  const [storedMissions, storedStations] = await Promise.all([
    readMissions(),
    canManage || member.specialty === "explorer" || member.specialty === "builder" || member.specialty === "ranger"
      ? readAllStationPortals()
      : readStationPortals(member.publicId).then((entries) =>
          entries.map((station) => ({ ...station, ownerId: member.publicId })),
        ),
  ]);
  // Orphaned stations are only for moderators; an orphaned mission also stays with its assignee.
  const missions = storedMissions.filter(
    (mission) => !isOrphanedMission(mission, accessData.members) || canSeeOrphanedMission(mission, member),
  );
  const stations = canManage
    ? storedStations
    : storedStations.filter((station) => !isOrphanedStation(station, accessData.members));
  // With many stations the page is sent with the first systems only, read from the cache; everything else follows in
  // the same response, as the promise resolves.
  const twoSteps = stations.length > planetSystemsPageSize;
  const first = newestSystems(missions, stations, planetSystemsPageSize);
  const destinations = twoSteps
    ? await loadPlanetDestinations(member, accessData.members, first.missions, first.stations, { cacheOnly: true })
    : await loadPlanetDestinations(member, accessData.members, missions, stations);
  const allDestinations = twoSteps
    ? // Deferred so that the first part is sent before this work starts.
      new Promise((resolve) => setTimeout(resolve, 0))
        .then(() => loadPlanetDestinations(member, accessData.members, missions, stations))
        .catch((error: unknown) => {
          console.error("Unable to load all planets", error);
          return null;
        })
    : undefined;
  return (
    <PlanetsPage
      alliance={alliance}
      currentMember={member}
      {...destinations}
      allDestinations={allDestinations}
      missionCount={missions.length}
      stationCount={stations.length}
      offlineCount={canManage ? accessData.members.filter((item) => item.offline).length : undefined}
      userCount={canManage ? accessData.members.filter((item) => !item.offline).length : undefined}
    />
  );
}
