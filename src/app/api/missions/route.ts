import { NextResponse } from "next/server";
import {
  canViewMission,
  isDifferentPlanetInSameSystem,
  isMissionInput,
  specialtyAlreadyCovered,
  withCompletedAt,
  type Mission,
} from "@/lib/missions/missions";
import { readMissions, writeMissions } from "@/lib/missions/store";
import { getCurrentMember, hasRole } from "@/lib/auth/authorization";
import { readAccessData } from "@/lib/members/access-store";
import { readAllStationPortals, readStationPortals } from "@/lib/stations/stations-store";
import { isValidNmsFriendCode } from "@/lib/members/member-types";
import { serializeMission } from "@/lib/missions/mission-view";
import { canSeeOrphanedMission, isOrphanedMission, isOrphanedStation } from "@/lib/members/orphans";
import { findMissionStation, isSameSystem } from "@/lib/navigation/detail-links";
import { withRequestMemo } from "@/lib/storage/request-memo";
import {
  apiError,
  badRequest,
  conflict,
  forbidden,
  moderatorRequired,
  notFound,
  unauthorized,
} from "@/lib/utils/api-responses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withRequestMemo(async function GET(request?: Request) {
  try {
    const member = await getCurrentMember();
    if (!member) return unauthorized();
    const [missions, accessData] = await Promise.all([readMissions(), readAccessData()]);
    const canManage = hasRole(member, "moderator");
    // Stations of owners who are gone or no longer approved are only for moderators.
    const visibleStationsFor = <T extends { portal: string; galaxy: number; ownerId?: string }>(
      stations: readonly T[],
    ) =>
      canManage
        ? stations
        : stations.filter(
            (station) => !station.ownerId || !isOrphanedStation({ ownerId: station.ownerId }, accessData.members),
          );
    const params = request ? new URL(request.url).searchParams : new URLSearchParams();
    let visibleMissions: Mission[];
    if (params.has("detailMission")) {
      const selected = missions.find((mission) => mission.id === params.get("detailMission"));
      // An orphaned mission (gone or unapproved assignee or station owner) is only for moderators and its assignee.
      if (!selected || (isOrphanedMission(selected, accessData.members) && !canSeeOrphanedMission(selected, member))) {
        return notFound("missions.mission_not_found");
      }
      const stations =
        canManage || member.specialty === "ranger" || member.specialty === "explorer" || member.specialty === "builder"
          ? await readAllStationPortals()
          : await readStationPortals(member.publicId);
      const station = findMissionStation(selected, visibleStationsFor(stations));
      if (!station && !canManage && !canViewMission(selected, member)) {
        return notFound("missions.mission_not_found");
      }
      visibleMissions = missions.filter(
        (mission) =>
          isSameSystem(
            { portal: mission.systemAddress, galaxy: mission.galaxy },
            { portal: selected.systemAddress, galaxy: selected.galaxy },
          ) &&
          (station || canManage || canViewMission(mission, member)),
      );
    } else if (params.has("stationPortal") || params.has("galaxy")) {
      const portal = params.get("stationPortal")?.toUpperCase() ?? "";
      const galaxy = params.get("galaxy") ?? "";
      if (!/^[0-9A-F]{12}$/.test(portal) || !/^\d{1,3}$/.test(galaxy) || Number(galaxy) > 255) {
        return badRequest("stations.error_invalid_portal_and_galaxy");
      }
      const stations =
        canManage || member.specialty === "ranger" || member.specialty === "explorer" || member.specialty === "builder"
          ? await readAllStationPortals()
          : await readStationPortals(member.publicId);
      const station = visibleStationsFor(stations).find(
        (entry) => entry.portal === portal && entry.galaxy === Number(galaxy),
      );
      if (!station) {
        return notFound("stations.error_station_not_found_in_owner_archive");
      }
      visibleMissions = missions.filter((mission) =>
        isSameSystem({ portal: mission.systemAddress, galaxy: mission.galaxy }, station),
      );
    } else {
      visibleMissions = canManage ? missions : missions.filter((mission) => canViewMission(mission, member));
    }
    return NextResponse.json(
      visibleMissions
        .filter((mission) => !isOrphanedMission(mission, accessData.members) || canSeeOrphanedMission(mission, member))
        .map((mission) => serializeMission(mission, accessData.members)),
    );
  } catch (error) {
    console.error("Unable to read missions", error);
    return apiError("errors.unable_to_read_missions", 503);
  }
});

export const POST = withRequestMemo(async function POST(request: Request) {
  const member = await getCurrentMember();
  if (!member) return unauthorized();
  const isModerator = hasRole(member, "moderator");
  const canCreateOwnSpecialtyMission =
    !isModerator && (member.specialty === "explorer" || member.specialty === "builder");
  const input: unknown = await request.json().catch(() => null);
  if (!isMissionInput(input)) {
    return badRequest("errors.invalid_mission_data");
  }
  const isFollowUp =
    !isModerator &&
    !input.assignedMemberId &&
    ["builder", "explorer", "ranger"].includes(input.targetSpecialty) &&
    (await readMissions().catch(() => [])).some(
      (mission) =>
        mission.assignedMemberId === member.publicId &&
        mission.systemAddress.toUpperCase() === input.systemAddress.toUpperCase() &&
        mission.galaxy === input.galaxy &&
        mission.targetSpecialty !== input.targetSpecialty,
    );
  if (!isModerator && !isFollowUp && member.specialty !== "ranger" && !canCreateOwnSpecialtyMission) {
    return moderatorRequired();
  }
  if (
    !isModerator &&
    !isFollowUp &&
    member.specialty === "ranger" &&
    (input.stationOwnerMemberId !== member.publicId ||
      input.assignedMemberId ||
      !["explorer_builder", "explorer", "builder"].includes(input.targetSpecialty))
  ) {
    return forbidden("errors.rangers_can_only_create_explorer_builder_missions_from_their_own_stations");
  }
  if (
    canCreateOwnSpecialtyMission &&
    !isFollowUp &&
    (input.targetSpecialty !== member.specialty ||
      input.assignedMemberId !== member.publicId ||
      !input.stationOwnerMemberId)
  ) {
    return forbidden("missions.only_create_and_assign_your_specialty");
  }

  try {
    const [missions, stations] = await Promise.all([readMissions(), readAllStationPortals()]);
    if (
      (canCreateOwnSpecialtyMission || isFollowUp) &&
      specialtyAlreadyCovered(input.targetSpecialty, missions, input.systemAddress, input.galaxy)
    ) {
      return conflict("missions.mission_already_exists_for_specialty");
    }
    const conflictsWithRegisteredPlanet = [
      ...missions.map((mission) => ({ portal: mission.systemAddress, galaxy: mission.galaxy })),
      ...stations.map((station) => ({ portal: station.portal, galaxy: station.galaxy })),
    ].some((entry) => isDifferentPlanetInSameSystem(input.systemAddress, input.galaxy, entry.portal, entry.galaxy));
    if (conflictsWithRegisteredPlanet) {
      return conflict("errors.another_planet_from_system_already_registered");
    }
    const assignedMember =
      typeof input.assignedMemberId === "string" ? await findAssignableMember(input.assignedMemberId) : null;
    if (input.assignedMemberId && !assignedMember) {
      return badRequest("members.select_a_registered_member_to_assign_the_mission");
    }
    const stationOwner =
      typeof input.stationOwnerMemberId === "string"
        ? await findStationOwner(input.stationOwnerMemberId, input.systemAddress, input.galaxy)
        : null;
    if (input.stationOwnerMemberId && !stationOwner) {
      return badRequest("stations.the_specified_station_does_not_belong_to_the_selected_user");
    }
    const targetSpecialties =
      input.targetSpecialty === "all"
        ? (["builder", "ranger", "explorer"] as const)
        : input.targetSpecialty === "explorer_builder"
          ? (["builder", "explorer"] as const)
          : [input.targetSpecialty];
    const createdMissions: Mission[] = targetSpecialties.map((targetSpecialty) => {
      const assignedMemberMatches =
        (input.targetSpecialty !== "all" && input.targetSpecialty !== "explorer_builder") ||
        assignedMember?.specialty === targetSpecialty;
      const assignee = assignedMemberMatches ? assignedMember : null;
      return withCompletedAt({
        ...input,
        targetSpecialty,
        createdAt: new Date().toISOString(),
        createdByMemberId: member.publicId,
        createdByName: member.nmsName || member.name,
        stationOwnerMemberId: stationOwner?.publicId,
        stationOwnerName: stationOwner?.name,
        assignedTo: assignee?.nmsName || assignee?.name || "",
        assignedMemberId: assignee?.publicId,
        systemAddress: input.systemAddress.toUpperCase(),
        id: crypto.randomUUID(),
      });
    });
    await writeMissions([...createdMissions, ...missions]);
    const accessData = await readAccessData();
    return NextResponse.json(
      createdMissions.map((mission) => serializeMission(mission, accessData.members)),
      { status: 201 },
    );
  } catch (error) {
    console.error("Unable to save mission", error);
    return apiError("errors.unable_to_save_the_mission", 503);
  }
});

async function findStationOwner(publicId: string, portal: string, galaxy: number) {
  const access = await readAccessData();
  const owner = access.members.find(
    (candidate) => candidate.publicId === publicId && candidate.membershipStatus === "approved",
  );
  if (!owner) return null;
  const stations = await readStationPortals(owner.publicId);
  if (!stations.some((station) => station.portal === portal.toUpperCase() && station.galaxy === galaxy)) return null;
  return { publicId: owner.publicId, name: owner.nmsName || owner.name };
}

async function findAssignableMember(publicId: string) {
  const data = await readAccessData();
  return (
    data.members.find(
      (candidate) =>
        candidate.publicId === publicId.trim() &&
        candidate.membershipStatus === "approved" &&
        candidate.nmsName &&
        (candidate.offline || isValidNmsFriendCode(candidate.nmsCode)) &&
        candidate.specialty,
    ) ?? null
  );
}
