import { formerMemberName } from "@/lib/members/former-member";
import { hasRole, type AllianceMember } from "@/lib/members/member-types";
import type { Mission } from "@/lib/missions/missions";

// "Orphaned" work belongs to a member who is gone or no longer approved. Only moderators see it, to reassign it.

function isApproved(members: readonly AllianceMember[], publicId: string) {
  return members.some((candidate) => candidate.publicId === publicId && candidate.membershipStatus === "approved");
}

/** The owner of the station is gone or no longer approved. */
export function isOrphanedStation(station: Readonly<{ ownerId: string }>, members: readonly AllianceMember[]) {
  return !isApproved(members, station.ownerId);
}

/** The assignee or the station owner of the mission is gone or no longer approved. */
export function isOrphanedMission(mission: Mission, members: readonly AllianceMember[]): boolean {
  // Without an id, only the placeholder the store writes for a name it could not match counts as gone.
  const assigneeGone = mission.assignedMemberId
    ? !isApproved(members, mission.assignedMemberId)
    : mission.assignedTo.trim() === formerMemberName;
  const stationOwnerGone = mission.stationOwnerMemberId
    ? !isApproved(members, mission.stationOwnerMemberId)
    : mission.stationOwnerName?.trim() === formerMemberName;
  return assigneeGone || stationOwnerGone;
}

/**
 * Moderators see every orphaned mission; a member keeps only the ones assigned to them, so that work they have started
 * does not disappear because the owner of the station is gone.
 */
export function canSeeOrphanedMission(mission: Mission, viewer: Pick<AllianceMember, "publicId" | "role">): boolean {
  return hasRole(viewer, "moderator") || mission.assignedMemberId === viewer.publicId;
}
