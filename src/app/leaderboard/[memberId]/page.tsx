import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { LoginScreen } from "@/components/pages/login-screen";
import { MemberWeekPage } from "@/components/pages/member-week-page";
import { PendingApproval } from "@/components/pages/pending-approval";
import { readAlmanacResponses } from "@/lib/almanac/almanac-store";
import { getCurrentMember, hasRole } from "@/lib/auth/authorization";
import { getMissingAuthConfiguration } from "@/lib/auth/local-auth";
import { readAccessData } from "@/lib/members/access-store";
import { isEmailAddress } from "@/lib/members/member-types";
import { serializeMission } from "@/lib/missions/mission-view";
import { canSeeOrphanedMission, isOrphanedMission } from "@/lib/members/orphans";
import { canViewMission, missionWeekStarts, type Mission } from "@/lib/missions/missions";
import { readMissions } from "@/lib/missions/store";
import { weeklyMissions, weeklyStations } from "@/lib/missions/weekly-work";
import { findMissionStation } from "@/lib/navigation/detail-links";
import { readPlanetSystemStatusAuthors, readPlanetSystemStatuses } from "@/lib/planets/planet-system-status-store";
import { stationPlanet } from "@/lib/stations/station-planet";
import { readAllStationPortals, type OwnedStationPortal } from "@/lib/stations/stations-store";

export const dynamic = "force-dynamic";

export default async function MemberWeekRoute({
  params,
  searchParams = Promise.resolve({}),
}: Readonly<{ params: Promise<{ memberId: string }>; searchParams?: Promise<{ week?: string | string[] }> }>) {
  const accessData = await readAccessData();
  const { name: allianceName, logoUrl: allianceLogoUrl } = accessData.alliance;
  const missingConfiguration = getMissingAuthConfiguration();
  if (missingConfiguration.length > 0) {
    return (
      <LoginScreen
        allianceLogoUrl={allianceLogoUrl}
        allianceName={allianceName}
        missingConfiguration={missingConfiguration}
      />
    );
  }
  const session = await auth();
  if (!session?.user?.email) return <LoginScreen allianceLogoUrl={allianceLogoUrl} allianceName={allianceName} />;
  const viewer = await getCurrentMember({ allowPending: true, allowBlocked: true });
  if (!viewer) return <LoginScreen allianceLogoUrl={allianceLogoUrl} allianceName={allianceName} />;
  if (viewer.membershipStatus !== "approved") return <PendingApproval member={viewer} />;

  const [{ memberId }, { week }] = await Promise.all([params, searchParams]);
  // Only the members of the weekly ranking have a page: approved and with a specialty.
  const subject = accessData.members.find(
    (candidate) => candidate.publicId === memberId && candidate.membershipStatus === "approved",
  );
  if (!subject?.specialty) notFound();

  const [missions, allStations, planetStatuses, planetStatusAuthors] = await Promise.all([
    readMissions(),
    readAllStationPortals(),
    readPlanetSystemStatuses(),
    readPlanetSystemStatusAuthors(),
  ]);
  const weeks = missionWeekStarts(missions);
  const start = weeks.find((candidate) => candidate.toISOString().slice(0, 10) === week) ?? weeks[0];
  const current = start === weeks[0];
  const isRanger = subject.specialty === "ranger";

  const canManage = hasRole(viewer, "moderator");
  const seesAllStations = canManage || Boolean(viewer.specialty);
  const ownStations = allStations.filter((station) => station.ownerId === viewer.publicId);
  const openStations = seesAllStations ? allStations : ownStations;
  const memberById = new Map(accessData.members.map((member) => [member.publicId, member]));

  const missionWork = weeklyMissions(missions, start);
  const stationWork = weeklyStations(
    allStations.filter((station) => station.ownerId === subject.publicId),
    planetStatuses,
    start,
  );
  const ofSubject = (mission: Mission) => mission.assignedMemberId === subject.publicId;
  // An orphaned mission is only for moderators and its assignee.
  const shown = (mission: Mission) =>
    ofSubject(mission) && (!isOrphanedMission(mission, accessData.members) || canSeeOrphanedMission(mission, viewer));
  const completedMissions = isRanger ? [] : missionWork.completed.filter(shown);
  const openMissions = isRanger || !current ? [] : missionWork.open.filter(shown);
  const completedStations = isRanger ? stationWork.completed : [];
  const unfinishedStations = isRanger && current ? stationWork.open : [];

  // Everything the cards need is prepared here, from the Almanac cache only: the page makes no request of its own.
  const almanac = await readAlmanacResponses(
    [
      ...[...completedMissions, ...openMissions].map((mission) => mission.systemAddress),
      ...[...completedStations, ...unfinishedStations].map((station) => station.portal),
    ],
    true,
  );
  const cachedPlanet = (portal: string, galaxy: number) =>
    almanac[portal.toUpperCase()]?.find((entry) => entry.galaxy === galaxy)?.response;

  const missionCard = (mission: Mission) => {
    const serialized = serializeMission(mission, accessData.members);
    return {
      mission: serialized,
      planet: stationPlanet(cachedPlanet(mission.systemAddress, mission.galaxy)),
      assigneeImage: memberById.get(serialized.assignedMemberId ?? "")?.image,
      discovererImage: memberById.get(serialized.stationOwnerMemberId ?? "")?.image,
      canOpenDetail: canManage || canViewMission(mission, viewer) || Boolean(findMissionStation(mission, openStations)),
    };
  };
  const stationCard = (station: OwnedStationPortal) => {
    const owner = memberById.get(station.ownerId);
    const planet = stationPlanet(cachedPlanet(station.portal, station.galaxy));
    const stationMissions = missions.filter(
      (mission) => mission.systemAddress.toUpperCase() === station.portal && mission.galaxy === station.galaxy,
    );
    return {
      station: {
        portal: station.portal,
        galaxy: station.galaxy,
        ownerId: station.ownerId,
        ownerName: [owner?.nmsName, owner?.name].find((value) => value && !isEmailAddress(value)) || "Former member",
        ownerImage: owner?.image,
        createdAt: station.createdAt,
        name: station.name,
        note: station.note,
        planet: planet ? { galaxy: station.galaxy, response: planet } : null,
        hasMissions: stationMissions.length > 0,
        canOpenOwnSpecialtyMission: false,
        hasAssignedMission: false,
        missionStatus: "none" as const,
        availableSpecialties: [],
      },
      canOpenDetail: seesAllStations || station.ownerId === viewer.publicId,
    };
  };

  const renderedAt = new Date().getTime();

  return (
    <MemberWeekPage
      alliance={accessData.alliance}
      currentMember={viewer}
      missionCount={missions.length}
      offlineCount={canManage ? accessData.members.filter((item) => item.offline).length : undefined}
      planetStatusAuthors={planetStatusAuthors}
      planetStatuses={planetStatuses}
      renderedAt={renderedAt}
      stationCount={canManage ? allStations.length : ownStations.length}
      subject={{
        name: subject.nmsName || (isEmailAddress(subject.name) ? "" : subject.name),
        specialty: subject.specialty,
        isViewer: subject.publicId === viewer.publicId,
      }}
      userCount={canManage ? accessData.members.filter((item) => !item.offline).length : undefined}
      week={{ start: start.toISOString(), current }}
      {...(isRanger
        ? { completedStations: completedStations.map(stationCard), openStations: unfinishedStations.map(stationCard) }
        : { completedMissions: completedMissions.map(missionCard), openMissions: openMissions.map(missionCard) })}
    />
  );
}
