import { auth } from "@/auth";
import { LoginScreen } from "@/components/pages/login-screen";
import { getMissingAuthConfiguration } from "@/lib/auth/local-auth";
import { LeaderboardPage, type LeaderboardBoard } from "@/components/pages/leaderboard-page";
import { PendingApproval } from "@/components/pages/pending-approval";
import { getCurrentMember } from "@/lib/auth/authorization";
import { readAccessData } from "@/lib/members/access-store";
import { readMissions } from "@/lib/missions/store";
import { readFarms } from "@/lib/farms/farms-store";
import { readPets } from "@/lib/pets/pets-store";
import { coveredSpecialties, missionWeekStarts } from "@/lib/missions/missions";
import {
  applicableSystemStatuses,
  missionSystemStatuses,
  missionSystemStatusRoles,
} from "@/lib/planets/planet-system-status";
import { readPlanetSystemStatusAuthors, readPlanetSystemStatuses } from "@/lib/planets/planet-system-status-store";
import { readPlanetVisitCounts } from "@/lib/planets/planet-visits-store";
import { weeklyMissions, weeklyStations } from "@/lib/missions/weekly-work";
import { readAlmanacCache } from "@/lib/almanac/almanac-store";
import { getSystemPlanetAddresses } from "@/lib/planets/planet-addresses";
import { readAllStationPortals, readStationPortals } from "@/lib/stations/stations-store";

export const dynamic = "force-dynamic";

export default async function LeaderboardRoute({
  searchParams = Promise.resolve({}),
}: Readonly<{ searchParams?: Promise<{ week?: string | string[] }> }> = {}) {
  const { week: requestedWeek } = await searchParams;
  const accessData = await readAccessData();
  const allianceName = accessData.alliance.name;
  const allianceLogoUrl = accessData.alliance.logoUrl;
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

  const member = await getCurrentMember({ allowPending: true, allowBlocked: true });
  if (!member) return <LoginScreen allianceLogoUrl={allianceLogoUrl} allianceName={allianceName} />;
  if (member.membershipStatus !== "approved") return <PendingApproval member={member} />;

  const isModerator = member.role === "admin" || member.role === "moderator";
  const [missions, stations] = await Promise.all([
    readMissions(),
    isModerator ? readAllStationPortals() : readStationPortals(member.publicId),
  ]);
  const stationsByMember = new Map<string, number>();
  const allStations = await readAllStationPortals();
  for (const station of allStations) {
    stationsByMember.set(station.ownerId, (stationsByMember.get(station.ownerId) ?? 0) + 1);
  }
  const missionsByMember = new Map<string, number>();
  for (const mission of missions) {
    if (mission.status !== "completed" || !mission.assignedMemberId) continue;
    missionsByMember.set(mission.assignedMemberId, (missionsByMember.get(mission.assignedMemberId) ?? 0) + 1);
  }
  const [planetStatuses, planetStatusAuthors] = await Promise.all([
    readPlanetSystemStatuses(),
    readPlanetSystemStatusAuthors(),
  ]);
  const tasksByMember = new Map<string, Map<string, number>>();
  const creditedTasks = new Set<string>();
  const addTask = (task: string, memberId: string) => {
    const counts = tasksByMember.get(task) ?? new Map<string, number>();
    counts.set(memberId, (counts.get(memberId) ?? 0) + 1);
    tasksByMember.set(task, counts);
  };
  // Ranger tasks checked by the discoverer or the assigned Ranger credit whoever checked them first.
  for (const [key, authors] of Object.entries(planetStatusAuthors)) {
    const statuses = planetStatuses[key] ?? [];
    const applicable = applicableSystemStatuses(statuses);
    for (const task of statuses) {
      const author = authors[task];
      if (!author || !applicable.includes(task)) continue;
      addTask(task, author.memberId);
      creditedTasks.add(`${key}:${task}`);
    }
  }
  // Other tasks have no recorded author: credit goes to the assignee of the mission covering the role on that system.
  for (const mission of missions) {
    const assigneeId = mission.assignedMemberId;
    const assignee = accessData.members.find((candidate) => candidate.publicId === assigneeId);
    if (!assigneeId || !assignee) continue;
    const statuses = planetStatuses[`${mission.galaxy}:${mission.systemAddress.toUpperCase()}`] ?? [];
    const applicable = applicableSystemStatuses(statuses);
    for (const task of statuses) {
      if (task === "data_error" || !applicable.includes(task)) continue;
      if (!coveredSpecialties(mission.targetSpecialty).includes(missionSystemStatusRoles[task])) continue;
      const creditKey = `${mission.galaxy}:${mission.systemAddress.toUpperCase()}:${task}`;
      if (!creditedTasks.has(creditKey)) addTask(task, assigneeId);
      creditedTasks.add(creditKey);
    }
  }
  // Senza una missione che copra il task, il merito va allo scopritore della stazione.
  for (const station of allStations) {
    const statuses = planetStatuses[`${station.galaxy}:${station.portal.toUpperCase()}`] ?? [];
    const applicable = applicableSystemStatuses(statuses);
    for (const task of statuses) {
      if (
        task === "data_error" ||
        !applicable.includes(task) ||
        creditedTasks.has(`${station.galaxy}:${station.portal.toUpperCase()}:${task}`)
      )
        continue;
      addTask(task, station.ownerId);
    }
  }
  const buildEntries = (counts: ReadonlyMap<string, number>, openCounts?: ReadonlyMap<string, number>) =>
    accessData.members
      .filter((candidate) => candidate.membershipStatus === "approved" && counts.has(candidate.publicId))
      .map((candidate) => ({
        publicId: candidate.publicId,
        name: candidate.nmsName || candidate.name,
        image: candidate.image,
        specialty: candidate.specialty,
        count: counts.get(candidate.publicId) ?? 0,
        open: openCounts?.get(candidate.publicId) ?? 0,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  // Every approved member is listed, also with zero, in the box of their specialty, for each week that can be shown.
  const approvedIds = accessData.members
    .filter((candidate) => candidate.membershipStatus === "approved")
    .map((candidate) => candidate.publicId);
  const memberSpecialtyById = new Map(accessData.members.map((candidate) => [candidate.publicId, candidate.specialty]));
  let visitedByMember = new Map<string, number>();
  try {
    visitedByMember = await readPlanetVisitCounts();
  } catch (error) {
    console.error("Unable to read planet visits", error instanceof Error ? error.message : "Unknown error");
  }
  const farmsByMember = new Map<string, number>();
  let farmTotal = 0;
  try {
    const farms = await readFarms();
    farmTotal = farms.length;
    for (const farm of farms) {
      if (farm.ownerId) farmsByMember.set(farm.ownerId, (farmsByMember.get(farm.ownerId) ?? 0) + 1);
    }
  } catch (error) {
    console.error("Unable to read farms", error instanceof Error ? error.message : "Unknown error");
  }
  const petsByMember = new Map<string, number>();
  let petTotal = 0;
  try {
    const pets = await readPets();
    petTotal = pets.length;
    for (const pet of pets) {
      if (pet.ownerId) petsByMember.set(pet.ownerId, (petsByMember.get(pet.ownerId) ?? 0) + 1);
    }
  } catch (error) {
    console.error("Unable to read pets", error instanceof Error ? error.message : "Unknown error");
  }
  const approvedMembers = accessData.members.filter((candidate) => candidate.membershipStatus === "approved");
  const completedTasks = Object.values(planetStatuses).reduce(
    (total, statuses) => total + statuses.filter((task) => task !== "data_error").length,
    0,
  );
  // Pianeti dei sistemi dell'alleanza già presenti nella cache dell'almanacco, senza chiamate di rete.
  const systems = new Map<string, { portal: string; galaxy: number }>();
  for (const item of [
    ...missions.map((mission) => ({ portal: mission.systemAddress, galaxy: mission.galaxy })),
    ...allStations,
  ]) {
    systems.set(`${item.portal.slice(1).toUpperCase()}:${item.galaxy}`, { portal: item.portal, galaxy: item.galaxy });
  }
  const almanacCache = await readAlmanacCache();
  const planetCounts = await Promise.all(
    [...systems.values()].map(async (system) => {
      try {
        return (await getSystemPlanetAddresses(system.portal, system.galaxy)).filter((planet) =>
          almanacCache(planet.portal, system.galaxy),
        ).length;
      } catch {
        return 0;
      }
    }),
  );
  const planetCount = planetCounts.reduce((total, count) => total + count, 0);
  const countBy = <T,>(items: readonly T[], memberId: (item: T) => string | undefined) => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const id = memberId(item);
      if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  };
  const weeks = missionWeekStarts(missions).map((start, index) => {
    const current = index === 0;
    const work = weeklyMissions(missions, start);
    const stationWork = weeklyStations(allStations, planetStatuses, start);
    const byAssignee = (mission: (typeof missions)[number]) => mission.assignedMemberId;
    const byOwner = (station: (typeof allStations)[number]) => station.ownerId;
    const completed = countBy(work.completed, byAssignee);
    const openMissions = countBy(work.open, byAssignee);
    const discovered = countBy(stationWork.completed, byOwner);
    const unfinished = countBy(stationWork.open, byOwner);
    return {
      id: start.toISOString(),
      start: start.toISOString(),
      sections: (["ranger", "builder", "explorer"] as const).map((role) => {
        const counts = role === "ranger" ? discovered : completed;
        const openCounts = role === "ranger" ? unfinished : openMissions;
        const caption = role === "ranger" ? "leaderboard.count_stations_complete" : "leaderboard.count_missions";
        return {
          id: role,
          title: `common.${role}`,
          caption: current ? `${caption}_current` : caption,
          role,
          entries: buildEntries(
            new Map(
              approvedIds
                .filter((memberId) => memberSpecialtyById.get(memberId) === role)
                .map((memberId) => [memberId, counts.get(memberId) ?? 0]),
            ),
            current ? openCounts : undefined,
          ),
        };
      }),
    };
  });
  const boards: LeaderboardBoard[] = [
    {
      id: "missions_week",
      title: "leaderboard.board_missions_week",
      empty: "leaderboard.empty_week_role",
      accent: "missions" as const,
      showAll: true,
      wide: true,
      entries: [],
      weeks,
    },
    {
      id: "alliance_stats",
      title: "leaderboard.board_alliance",
      empty: "",
      entries: [],
      stats: [
        { label: "leaderboard.stat_stations", value: allStations.length },
        { label: "leaderboard.stat_missions", value: missions.length },
        {
          label: "leaderboard.stat_missions_completed",
          value: missions.filter((mission) => mission.status === "completed").length,
        },
        { label: "leaderboard.stat_tasks", value: completedTasks },
        { label: "leaderboard.stat_planets", value: planetCount },
        { label: "leaderboard.stat_farms", value: farmTotal },
        { label: "leaderboard.stat_pets", value: petTotal },
        { label: "leaderboard.stat_members", value: approvedMembers.filter((candidate) => !candidate.offline).length },
      ],
    },
    {
      id: "stations",
      title: "leaderboard.board_stations",
      empty: "leaderboard.empty_stations",
      accent: "stations" as const,
      entries: buildEntries(stationsByMember),
    },
    {
      id: "missions",
      title: "leaderboard.board_missions",
      empty: "leaderboard.empty_missions",
      accent: "missions" as const,
      entries: buildEntries(missionsByMember),
    },
    {
      id: "planets_visited",
      title: "leaderboard.board_planets_visited",
      empty: "leaderboard.empty_planets_visited",
      accent: "planets" as const,
      entries: buildEntries(visitedByMember),
    },
    {
      id: "farms",
      title: "leaderboard.board_farms",
      empty: "leaderboard.empty_farms",
      accent: "farms" as const,
      entries: buildEntries(farmsByMember),
    },
    {
      id: "pets",
      title: "leaderboard.board_pets",
      empty: "leaderboard.empty_pets",
      accent: "pets" as const,
      entries: buildEntries(petsByMember),
    },
    ...(["ranger", "explorer", "builder"] as const).map((role) => ({
      id: `${role}_tasks`,
      title: `common.${role}`,
      empty: "leaderboard.empty_task",
      role,
      entries: [],
      sections: missionSystemStatuses
        .filter((task) => task !== "data_error" && missionSystemStatusRoles[task] === role)
        .map((task) => ({
          id: task,
          title: task === "mapped" ? "leaderboard.task_mapped" : `system.${task}`,
          entries: buildEntries(tasksByMember.get(task) ?? new Map<string, number>()),
        })),
    })),
  ];

  return (
    <LeaderboardPage
      alliance={accessData.alliance}
      currentMember={member}
      boards={boards}
      initialWeek={typeof requestedWeek === "string" ? requestedWeek : undefined}
      missionCount={missions.length}
      stationCount={stations.length}
      offlineCount={isModerator ? accessData.members.filter((item) => item.offline).length : undefined}
      userCount={isModerator ? accessData.members.filter((item) => !item.offline).length : undefined}
    />
  );
}
