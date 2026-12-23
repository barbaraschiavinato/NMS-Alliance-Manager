import { formerMemberName } from "@/lib/members/former-member";
import { isOrphanedMission } from "@/lib/members/orphans";
import { isEmailAddress, type AllianceMember } from "@/lib/members/member-types";
import type { Mission } from "@/lib/missions/missions";

export function serializeMission(mission: Mission, members: readonly AllianceMember[]): Mission {
  const assignedMember = members.find((candidate) => candidate.publicId === mission.assignedMemberId);
  const stationOwner = members.find((candidate) => candidate.publicId === mission.stationOwnerMemberId);
  const creator = members.find((candidate) => candidate.publicId === mission.createdByMemberId);
  const safeName = (value: string | undefined, fallback?: string) => {
    const name = value?.trim();
    if (name && !isEmailAddress(name)) return name;
    const fallbackName = fallback?.trim();
    if (fallbackName && !isEmailAddress(fallbackName)) return fallbackName;
    return name ? formerMemberName : "";
  };
  // A member who is frozen or waiting for approval is shown like one who is gone, not by name.
  const unapproved = (member?: AllianceMember) => member !== undefined && member.membershipStatus !== "approved";
  return {
    ...mission,
    ...(isOrphanedMission(mission, members) ? { orphaned: true } : {}),
    createdByName: unapproved(creator)
      ? formerMemberName
      : safeName(mission.createdByName, creator?.nmsName || creator?.name),
    createdByMemberId: creator?.publicId ?? mission.createdByMemberId,
    stationOwnerName: unapproved(stationOwner)
      ? formerMemberName
      : safeName(mission.stationOwnerName, stationOwner?.nmsName || stationOwner?.name),
    stationOwnerMemberId: stationOwner?.publicId ?? mission.stationOwnerMemberId,
    assignedTo: unapproved(assignedMember)
      ? formerMemberName
      : safeName(
          mission.assignedTo,
          assignedMember?.nmsName || assignedMember?.name || (mission.assignedMemberId ? formerMemberName : ""),
        ),
    assignedMemberId: assignedMember?.publicId ?? mission.assignedMemberId,
  };
}
