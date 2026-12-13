export const missionStatuses = ["in_progress", "pending", "completed"] as const;
export const missionPriorities = ["urgent", "high", "normal"] as const;
export const missionSpecialties = ["all", "explorer_builder", "builder", "ranger", "explorer", "other"] as const;

export type MissionStatus = (typeof missionStatuses)[number];
export type MissionPriority = (typeof missionPriorities)[number];
export type MissionSpecialty = (typeof missionSpecialties)[number];

const legacyMissionStatuses: Record<string, MissionStatus> = {
  "In corso": "in_progress",
  "In attesa": "pending",
  Completata: "completed",
  "In progress": "in_progress",
  Pending: "pending",
  Completed: "completed",
};

const legacyMissionPriorities: Record<string, MissionPriority> = {
  Urgente: "urgent",
  Alta: "high",
  Normale: "normal",
  Urgent: "urgent",
  High: "high",
  Normal: "normal",
};

export function normalizeMissionStatus(value: unknown): MissionStatus | null {
  if (typeof value !== "string") return null;
  const currentStatus = missionStatuses.find((status) => status === value);
  return currentStatus ?? legacyMissionStatuses[value] ?? null;
}

export function normalizeMissionPriority(value: unknown): MissionPriority | null {
  if (typeof value !== "string") return null;
  const currentPriority = missionPriorities.find((priority) => priority === value);
  return currentPriority ?? legacyMissionPriorities[value] ?? null;
}

export function isMissionStatus(value: unknown): value is MissionStatus {
  return typeof value === "string" && missionStatuses.some((status) => status === value);
}

export function isMissionPriority(value: unknown): value is MissionPriority {
  return typeof value === "string" && missionPriorities.some((priority) => priority === value);
}

/**
 * Stable sort that moves urgent, then high-priority missions ahead of the others, keeping the
 * incoming order (usually newest first) inside each priority. Completed missions no longer need
 * attention, so they rank like normal ones.
 */
export function sortMissionsByPriority<T extends Pick<Mission, "priority" | "status">>(missions: readonly T[]): T[] {
  const lowest = missionPriorities.length - 1;
  const rank = (mission: T) => {
    if (mission.status === "completed") return lowest;
    const index = missionPriorities.indexOf(mission.priority);
    return index === -1 ? lowest : index;
  };
  return missions
    .map((mission, index) => ({ mission, index }))
    .sort((first, second) => rank(first.mission) - rank(second.mission) || first.index - second.index)
    .map(({ mission }) => mission);
}

export type Mission = {
  id: string;
  title: string;
  description: string;
  notes?: string;
  system: string;
  systemAddress: string;
  galaxy: number;
  systemVerified?: boolean;
  systemLabelFromAlmanac?: boolean;
  createdByName?: string;
  createdByMemberId?: string;
  createdAt?: string;
  /** Server-set when the mission becomes completed. Missing on missions completed before it was recorded. */
  completedAt?: string;
  stationOwnerName?: string;
  stationOwnerMemberId?: string;
  assignedTo: string;
  assignedMemberId?: string;
  targetSpecialty: MissionSpecialty;
  dueDate: string;
  status: MissionStatus;
  priority: MissionPriority;
  progress: number;
};

// The only writer of completedAt: any value sent by a client is discarded.
export function withCompletedAt(mission: Mission, previous?: Mission, now = new Date().toISOString()): Mission {
  const next = { ...mission };
  delete next.completedAt;
  if (next.status !== "completed") return next;
  // An already completed mission keeps its date, or stays without one: never date it at a later edit.
  const completedAt = previous?.status === "completed" ? previous.completedAt : now;
  return completedAt ? { ...next, completedAt } : next;
}

/** First day of the week for the weekly rankings: 0 = Sunday, 1 = Monday ... 6 = Saturday. */
export const WEEK_START_DAY = 0;
/** Most weeks the weekly leaderboard keeps, the current one included. */
export const WEEKLY_BOARD_MAX_WEEKS = 12;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** 00:00 UTC of the first day of the week containing `now`. */
export function startOfWeek(now: Date, weekStartDay = WEEK_START_DAY): Date {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() - weekStartDay + 7) % 7));
  return day;
}

/**
 * Starts of the weeks the leaderboard can show, newest first: from the current week back to the week of the first
 * recorded completion, at most `maxWeeks`. Missions without completedAt do not extend the range.
 */
export function missionWeekStarts(
  missions: readonly Mission[],
  now = new Date(),
  maxWeeks = WEEKLY_BOARD_MAX_WEEKS,
  weekStartDay = WEEK_START_DAY,
): Date[] {
  const current = startOfWeek(now, weekStartDay).getTime();
  const completions = missions
    .filter((mission) => mission.status === "completed" && mission.completedAt)
    .map((mission) => Date.parse(String(mission.completedAt)))
    .filter((time) => !Number.isNaN(time));
  const earliest =
    completions.length > 0 ? startOfWeek(new Date(Math.min(...completions)), weekStartDay).getTime() : current;
  const weeks = Math.min(maxWeeks, Math.max(1, Math.round((current - earliest) / WEEK_MS) + 1));
  return Array.from({ length: weeks }, (_, index) => new Date(current - index * WEEK_MS));
}

/** Whether an ISO instant falls in the week starting at `weekStart`. A missing or invalid date never does. */
export function isInWeek(date: string | undefined, weekStart: Date): boolean {
  const time = date ? Date.parse(date) : Number.NaN;
  return time >= weekStart.getTime() && time < weekStart.getTime() + WEEK_MS;
}

/** Completed missions per assignee in the week starting at `weekStart`. Missions without completedAt are skipped. */
export function completedInWeekByMember(missions: readonly Mission[], weekStart: Date): Map<string, number> {
  const counts = new Map<string, number>();
  for (const mission of missions) {
    if (mission.status !== "completed" || !mission.assignedMemberId || !isInWeek(mission.completedAt, weekStart))
      continue;
    counts.set(mission.assignedMemberId, (counts.get(mission.assignedMemberId) ?? 0) + 1);
  }
  return counts;
}

export function coveredSpecialties(specialty: MissionSpecialty): MissionSpecialty[] {
  if (specialty === "all") return ["builder", "ranger", "explorer"];
  if (specialty === "explorer_builder") return ["builder", "explorer"];
  return [specialty];
}

export function specialtyAlreadyCovered(
  specialty: MissionSpecialty,
  missions: readonly Mission[],
  systemAddress: string,
  galaxy: number,
  excludeId?: string,
) {
  const taken = new Set(
    missions
      .filter(
        (mission) =>
          mission.id !== excludeId &&
          mission.systemAddress.toUpperCase() === systemAddress.toUpperCase() &&
          mission.galaxy === galaxy,
      )
      .flatMap((mission) => coveredSpecialties(mission.targetSpecialty)),
  );
  return coveredSpecialties(specialty).some((covered) => taken.has(covered));
}

export type MissionInput = Omit<Mission, "id">;

export type MissionViewer = Readonly<{
  publicId?: string;
  email: string;
  name: string;
  nmsName?: string;
  specialty: string;
}>;

export function canViewMission(mission: Mission, viewer: MissionViewer): boolean {
  const matchesType =
    mission.targetSpecialty === "all" ||
    mission.targetSpecialty === viewer.specialty ||
    (mission.targetSpecialty === "explorer_builder" &&
      (viewer.specialty === "builder" || viewer.specialty === "explorer"));
  if (!matchesType) return false;
  const assignedMemberId = mission.assignedMemberId?.trim() ?? "";
  if (assignedMemberId || mission.assignedTo.trim()) {
    return Boolean(viewer.publicId && assignedMemberId === viewer.publicId);
  }
  return true;
}

export type PortalAddressDecode = {
  kind: "portal";
  planet: number;
  systemIndex: number;
  y: number;
  z: number | null;
  x: number | null;
  errors: string[];
};

function signedCoordinate(value: number, bits: 8 | 12) {
  const size = 2 ** bits;
  const midpoint = size / 2;
  return value < midpoint ? value : value - size;
}

export function decodePortalAddress(address: string): PortalAddressDecode | null {
  if (!/^[0-9A-F]{12}$/i.test(address)) return null;

  const normalized = address.toUpperCase();
  const planet = Number.parseInt(normalized.slice(0, 1), 16);
  const systemIndex = Number.parseInt(normalized.slice(1, 4), 16);
  const rawY = Number.parseInt(normalized.slice(4, 6), 16);
  const rawZ = Number.parseInt(normalized.slice(6, 9), 16);
  const rawX = Number.parseInt(normalized.slice(9, 12), 16);
  const errors: string[] = [];

  if (planet > 6) errors.push(`Planet index ${planet}: allowed range is 0–6.`);
  if (systemIndex > 0xffe) errors.push("System index FFF is reserved.");
  if (rawY === 0x80) errors.push(`Y coordinate ${rawY.toString(16).toUpperCase().padStart(2, "0")}: unused value.`);
  if (rawZ === 0 || rawZ === 0x800)
    errors.push(`Z coordinate ${rawZ.toString(16).toUpperCase().padStart(3, "0")}: unused value.`);
  if (rawX === 0 || rawX === 0x800)
    errors.push(`X coordinate ${rawX.toString(16).toUpperCase().padStart(3, "0")}: unused value.`);

  return {
    kind: "portal",
    planet,
    systemIndex,
    y: signedCoordinate(rawY, 8),
    z: rawZ === null ? null : signedCoordinate(rawZ, 12),
    x: rawX === null ? null : signedCoordinate(rawX, 12),
    errors,
  };
}

export function portalSearchMatches(address: string, search: string): boolean {
  const normalizedAddress = address.replace(/[\s-]/g, "").toUpperCase();
  const normalizedSearch = search.replace(/[\s-]/g, "").toUpperCase();
  if (!normalizedSearch) return false;
  if (normalizedAddress.includes(normalizedSearch)) return true;
  return (
    /^[0-9A-F]{12}$/.test(normalizedSearch) &&
    /^[0-9A-F]{12}$/.test(normalizedAddress) &&
    normalizedAddress.slice(1) === normalizedSearch.slice(1)
  );
}

export function isDifferentPlanetInSameSystem(
  firstAddress: string,
  firstGalaxy: number,
  secondAddress: string,
  secondGalaxy: number,
): boolean {
  if (firstGalaxy !== secondGalaxy || !/^[0-9A-F]{12}$/i.test(firstAddress) || !/^[0-9A-F]{12}$/i.test(secondAddress))
    return false;

  const first = firstAddress.toUpperCase();
  const second = secondAddress.toUpperCase();
  return first[0] !== second[0] && first.slice(1) === second.slice(1);
}

// What the assignee of a mission may edit: its texts, never its address, type, assignment, priority or progress.
export type MissionTextUpdate = Pick<Mission, "title" | "description" | "system"> & { notes: string };

const missionTextKeys = ["title", "description", "system", "notes"] as const;

export function isMissionTextUpdate(value: unknown): value is MissionTextUpdate {
  if (!value || typeof value !== "object") return false;
  const update = value as Record<string, unknown>;
  return (
    Object.keys(update).length === missionTextKeys.length &&
    missionTextKeys.every((key) => typeof update[key] === "string") &&
    (update.title as string).trim().length > 0 &&
    (update.title as string).length <= 120 &&
    (update.notes as string).length <= 1000
  );
}

export function isMissionInput(value: unknown): value is MissionInput {
  if (!value || typeof value !== "object") return false;
  const mission = value as Record<string, unknown>;
  return (
    typeof mission.title === "string" &&
    mission.title.trim().length > 0 &&
    mission.title.length <= 120 &&
    typeof mission.description === "string" &&
    (mission.notes === undefined || (typeof mission.notes === "string" && mission.notes.length <= 1000)) &&
    typeof mission.system === "string" &&
    typeof mission.systemAddress === "string" &&
    decodePortalAddress(mission.systemAddress)?.errors.length === 0 &&
    typeof mission.galaxy === "number" &&
    Number.isInteger(mission.galaxy) &&
    mission.galaxy >= 0 &&
    mission.galaxy <= 255 &&
    (mission.systemVerified === undefined || typeof mission.systemVerified === "boolean") &&
    (mission.systemLabelFromAlmanac === undefined || typeof mission.systemLabelFromAlmanac === "boolean") &&
    (mission.createdByName === undefined ||
      (typeof mission.createdByName === "string" && mission.createdByName.length <= 80)) &&
    (mission.createdByMemberId === undefined || typeof mission.createdByMemberId === "string") &&
    (mission.stationOwnerName === undefined ||
      (typeof mission.stationOwnerName === "string" && mission.stationOwnerName.length <= 80)) &&
    (mission.stationOwnerMemberId === undefined || typeof mission.stationOwnerMemberId === "string") &&
    typeof mission.assignedTo === "string" &&
    (mission.assignedMemberId === undefined || typeof mission.assignedMemberId === "string") &&
    mission.createdByEmail === undefined &&
    mission.assignedEmail === undefined &&
    missionSpecialties.includes(mission.targetSpecialty as MissionSpecialty) &&
    typeof mission.dueDate === "string" &&
    isMissionStatus(mission.status) &&
    isMissionPriority(mission.priority) &&
    typeof mission.progress === "number" &&
    Number.isInteger(mission.progress) &&
    mission.progress >= 0 &&
    mission.progress <= 100 &&
    mission.systemStatus === undefined
  );
}
