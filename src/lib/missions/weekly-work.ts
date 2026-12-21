import { isInWeek, type Mission } from "@/lib/missions/missions";
import {
  planetSystemStatusKey,
  systemRangerTasksComplete,
  type PlanetSystemStatuses,
} from "@/lib/planets/planet-system-status";

// The work behind the weekly ranking, shared by the board and the member's page so that their numbers always match.
// `open` is today's unfinished work: callers show it beside the current week only, as no history of it is stored.

export function weeklyMissions(missions: readonly Mission[], weekStart: Date) {
  return {
    completed: missions.filter(
      (mission) =>
        mission.status === "completed" && mission.assignedMemberId && isInWeek(mission.completedAt, weekStart),
    ),
    open: missions.filter((mission) => mission.status === "in_progress" && mission.assignedMemberId),
  };
}

// Rangers are measured by the stations registered in the week: finished once all their tasks are checked.
export function weeklyStations<T extends Readonly<{ portal: string; galaxy: number; createdAt?: string }>>(
  stations: readonly T[],
  planetStatuses: PlanetSystemStatuses,
  weekStart: Date,
) {
  const completed: T[] = [];
  const open: T[] = [];
  for (const station of stations) {
    if (!isInWeek(station.createdAt, weekStart)) continue;
    const statuses = planetStatuses[planetSystemStatusKey(station.portal, station.galaxy)] ?? [];
    (systemRangerTasksComplete(statuses) ? completed : open).push(station);
  }
  return { completed, open };
}
