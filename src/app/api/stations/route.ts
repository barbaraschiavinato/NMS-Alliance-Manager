import { NextResponse } from "next/server";
import { getCurrentMember, hasRole } from "@/lib/auth/authorization";
import { readAccessData, type AllianceMember } from "@/lib/members/access-store";
import { lookupAlmanacPlanet, lookupAlmanacPlanets } from "@/lib/almanac/almanac-lookup";
import { readAlmanacResponse, readAlmanacResponses } from "@/lib/almanac/almanac-store";
import { coveredSpecialties, decodePortalAddress, isDifferentPlanetInSameSystem } from "@/lib/missions/missions";
import { availableMissionSpecialties } from "@/lib/missions/station-mission-availability";
import { formerMemberName } from "@/lib/members/former-member";
import { isOrphanedStation } from "@/lib/members/orphans";
import { isEmailAddress } from "@/lib/members/member-types";
import {
  addStationPortal,
  readAllStationPortals,
  readStationPortals,
  removeStationPortal,
  updateStationPortal,
} from "@/lib/stations/stations-store";
import { readMissions, writeMissions } from "@/lib/missions/store";
import { isSameSystem, type SystemIdentity } from "@/lib/navigation/detail-links";
import { stationsApiLimit, stationsApiSystem } from "@/lib/stations/stations-api";
import { stationPlanet } from "@/lib/stations/station-planet";
import { sortByCreatedAtDescending } from "@/lib/utils/created-at";
import { planetOnePortal } from "@/lib/planets/planet-addresses";
import { withRequestMemo } from "@/lib/storage/request-memo";
import { apiError, badRequest, conflict, forbidden, notFound } from "@/lib/utils/api-responses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withRequestMemo(async function GET(request?: Request) {
  const member = await getCurrentMember();
  if (!member) return apiError("stations.error_access_required", 401);
  try {
    const cacheOnly = request ? new URL(request.url).searchParams.get("cacheOnly") === "1" : false;
    const limit = request && stationsApiLimit(request.url);
    // A first page never waits for the Almanac: the full request that goes with it completes the missing planets.
    const stations = await readStations(
      member,
      !cacheOnly && !limit,
      cacheOnly || Boolean(limit),
      request && stationsApiSystem(request.url),
      limit,
    );
    return NextResponse.json({ stations }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Unable to read station portals", error);
    return apiError("stations.error_unable_to_read_stations", 503);
  }
});

export const POST = withRequestMemo(async function POST(request: Request) {
  const member = await getCurrentMember();
  if (!member) return apiError("stations.error_access_required", 401);
  const body: unknown = await request.json().catch(() => null);
  const payload = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const portal = typeof payload.portal === "string" ? payload.portal.toUpperCase() : "";
  const galaxy = payload.galaxy;
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const note = typeof payload.note === "string" ? payload.note.trim() : "";
  const requestedOwnerId = typeof payload.ownerId === "string" ? payload.ownerId.trim() : member.publicId;
  const decoded = decodePortalAddress(portal);
  if (
    !decoded ||
    decoded.errors.length > 0 ||
    typeof galaxy !== "number" ||
    !Number.isInteger(galaxy) ||
    galaxy < 0 ||
    galaxy > 255
  ) {
    return badRequest("stations.error_invalid_portal_and_galaxy");
  }
  if (name.length > 80) {
    return badRequest("stations.error_station_name_too_long");
  }
  if (note.length > 1000) {
    return badRequest("stations.error_station_note_too_long");
  }
  try {
    const accessData = await readAccessData();
    const isModerator = hasRole(member, "moderator");
    const ownerMember = accessData.members.find(
      (candidate) => candidate.publicId === requestedOwnerId && candidate.membershipStatus === "approved",
    );
    if (!ownerMember) {
      return badRequest("stations.error_owner_must_be_approved");
    }
    if (!isModerator && ownerMember.publicId !== member.publicId) {
      return forbidden("stations.error_cannot_create_stations_for_another_member");
    }
    const [stations, missions] = await Promise.all([readAllStationPortals(), readMissions()]);
    if (stations.some((station) => station.portal === portal && station.galaxy === galaxy)) {
      return conflict("stations.this_portal_is_already_in_the_selected_owner_s_list");
    }
    const conflictsWithRegisteredPlanet = [
      ...missions.map((mission) => ({ portal: mission.systemAddress, galaxy: mission.galaxy })),
      ...stations.map((station) => ({ portal: station.portal, galaxy: station.galaxy })),
    ].some((entry) => isDifferentPlanetInSameSystem(portal, galaxy, entry.portal, entry.galaxy));
    if (conflictsWithRegisteredPlanet) {
      return conflict("errors.another_planet_from_system_already_registered");
    }
    await addStationPortal(ownerMember.publicId, portal, galaxy, name, member.publicId, note);
    if (new URL(request.url).searchParams.get("cacheOnly") !== "1") await cacheStationPlanet(portal, galaxy);
    return NextResponse.json(
      {
        stations: await readStations(
          member,
          false,
          new URL(request.url).searchParams.get("cacheOnly") === "1",
          stationsApiSystem(request.url),
        ),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Unable to save station portal", error);
    return apiError("stations.error_unable_to_save_station", 503);
  }
});

export const DELETE = withRequestMemo(async function DELETE(request: Request) {
  const member = await getCurrentMember();
  if (!member) return apiError("stations.error_access_required", 401);
  const body: unknown = await request.json().catch(() => null);
  const payload = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const portal = typeof payload.portal === "string" ? payload.portal.toUpperCase() : "";
  const galaxy = payload.galaxy;
  const ownerId = typeof payload.ownerId === "string" ? payload.ownerId.trim() : "";
  const decoded = decodePortalAddress(portal);
  if (
    !decoded ||
    decoded.errors.length > 0 ||
    typeof galaxy !== "number" ||
    !Number.isInteger(galaxy) ||
    galaxy < 0 ||
    galaxy > 255
  ) {
    return badRequest("stations.error_invalid_portal_or_galaxy");
  }

  try {
    const accessData = await readAccessData();
    const isModerator = hasRole(member, "moderator");
    const requestedOwnerId = ownerId || member.publicId;
    const approvedOwner = accessData.members.find(
      (candidate) => candidate.publicId === requestedOwnerId && candidate.membershipStatus === "approved",
    );
    // A moderator may also remove a station whose owner is gone or no longer approved.
    const ownerMember = approvedOwner ?? (isModerator ? { publicId: requestedOwnerId } : undefined);
    if (!ownerMember) return badRequest("stations.error_invalid_station_owner");
    if (!isModerator && ownerMember.publicId !== member.publicId) {
      return forbidden("stations.error_cannot_remove_another_member_s_station");
    }
    const missions = await readMissions();
    if (missions.some((mission) => mission.systemAddress.toUpperCase() === portal && mission.galaxy === galaxy)) {
      return conflict("stations.error_station_associated_with_mission_cannot_be_removed");
    }
    const ownedStations = await readStationPortals(ownerMember.publicId);
    if (!ownedStations.some((station) => station.portal === portal && station.galaxy === galaxy)) {
      return notFound("stations.error_station_not_found_in_owner_archive");
    }
    await removeStationPortal(ownerMember.publicId, portal, galaxy);
    return NextResponse.json({
      stations: await readStations(
        member,
        false,
        new URL(request.url).searchParams.get("cacheOnly") === "1",
        stationsApiSystem(request.url),
      ),
    });
  } catch (error) {
    console.error("Unable to remove station portal", error);
    return apiError("stations.error_unable_to_remove_station", 503);
  }
});

export const PATCH = withRequestMemo(async function PATCH(request: Request) {
  const member = await getCurrentMember();
  if (!member) return apiError("stations.error_access_required", 401);

  const body: unknown = await request.json().catch(() => null);
  const payload = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
  const currentPortal = typeof payload.currentPortal === "string" ? payload.currentPortal.toUpperCase() : "";
  const currentGalaxy = payload.currentGalaxy;
  const currentOwnerId = typeof payload.currentOwnerId === "string" ? payload.currentOwnerId.trim() : "";
  const portal = typeof payload.portal === "string" ? payload.portal.toUpperCase() : "";
  const galaxy = payload.galaxy;
  const ownerId = typeof payload.ownerId === "string" ? payload.ownerId.trim() : "";
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const note = typeof payload.note === "string" ? payload.note.trim() : "";

  if (
    !decodePortalAddress(currentPortal) ||
    decodePortalAddress(currentPortal)?.errors.length !== 0 ||
    typeof currentGalaxy !== "number" ||
    !Number.isInteger(currentGalaxy) ||
    currentGalaxy < 0 ||
    currentGalaxy > 255 ||
    !currentOwnerId ||
    !decodePortalAddress(portal) ||
    decodePortalAddress(portal)?.errors.length !== 0 ||
    typeof galaxy !== "number" ||
    !Number.isInteger(galaxy) ||
    galaxy < 0 ||
    galaxy > 255 ||
    !ownerId ||
    name.length > 80 ||
    note.length > 1000 ||
    Object.keys(payload).some(
      (key) =>
        !["currentPortal", "currentGalaxy", "currentOwnerId", "portal", "galaxy", "ownerId", "name", "note"].includes(
          key,
        ),
    )
  ) {
    return badRequest("stations.error_invalid_station_data");
  }
  const isModerator = hasRole(member, "moderator");

  try {
    const access = await readAccessData();
    const approvedCurrentOwner = access.members.find(
      (candidate) => candidate.publicId === currentOwnerId && candidate.membershipStatus === "approved",
    );
    // A moderator may also edit a station whose owner is gone or no longer approved, to give it a new owner.
    const currentOwner = approvedCurrentOwner ?? (isModerator ? { publicId: currentOwnerId } : undefined);
    const owner = access.members.find(
      (candidate) => candidate.publicId === ownerId && candidate.membershipStatus === "approved",
    );
    if (!currentOwner || !owner) {
      return badRequest("stations.error_invalid_station_owner");
    }
    if (!isModerator && (currentOwner.publicId !== member.publicId || owner.publicId !== member.publicId)) {
      return forbidden("stations.error_cannot_edit_another_member_s_station");
    }
    const [missions, stations, currentStations] = await Promise.all([
      readMissions(),
      readAllStationPortals(),
      readStationPortals(currentOwner.publicId),
    ]);
    const currentStation = currentStations.find(
      (station) => station.portal === currentPortal && station.galaxy === currentGalaxy,
    );
    if (!currentStation) {
      return notFound("stations.error_station_not_found_in_owner_archive");
    }
    const isMissionOfStation = (mission: { systemAddress: string; galaxy: number }) =>
      mission.systemAddress.toUpperCase() === currentPortal && mission.galaxy === currentGalaxy;
    const hasAssociatedMission = missions.some(isMissionOfStation);
    // An admin may change everything on an orphaned station, even with missions: they move with it.
    const adminMovesOrphan = hasRole(member, "admin") && !approvedCurrentOwner;
    if (
      hasAssociatedMission &&
      !adminMovesOrphan &&
      (portal !== currentPortal ||
        galaxy !== currentGalaxy ||
        (!isModerator && owner.publicId !== currentOwner.publicId))
    ) {
      return conflict("stations.error_station_associated_with_mission_title_only");
    }
    if (
      stations.some(
        (station) =>
          station.portal === portal &&
          station.galaxy === galaxy &&
          !(
            station.ownerId === currentOwner.publicId &&
            station.portal === currentPortal &&
            station.galaxy === currentGalaxy
          ),
      )
    ) {
      return conflict("stations.this_portal_is_already_in_the_selected_owner_s_list");
    }
    const conflictsWithRegisteredPlanet = [
      ...missions
        .filter((mission) => !(adminMovesOrphan && isMissionOfStation(mission)))
        .map((mission) => ({ portal: mission.systemAddress, galaxy: mission.galaxy })),
      ...stations
        .filter(
          (station) =>
            !(
              station.ownerId === currentOwner.publicId &&
              station.portal === currentPortal &&
              station.galaxy === currentGalaxy
            ),
        )
        .map((station) => ({ portal: station.portal, galaxy: station.galaxy })),
    ].some((entry) => isDifferentPlanetInSameSystem(portal, galaxy, entry.portal, entry.galaxy));
    if (conflictsWithRegisteredPlanet) {
      return conflict("errors.another_planet_from_system_already_registered");
    }

    const updated = await updateStationPortal(
      currentOwner.publicId,
      currentPortal,
      currentGalaxy,
      owner.publicId,
      portal,
      galaxy,
      name,
      note,
    );
    if (!updated) {
      return conflict("stations.error_station_missing_or_portal_already_saved");
    }
    const moved = portal !== currentPortal || galaxy !== currentGalaxy;
    if (currentOwner.publicId !== owner.publicId || moved) {
      await writeMissions(
        missions.map((mission) => {
          if (!isMissionOfStation(mission)) return mission;
          return {
            ...mission,
            ...(mission.stationOwnerMemberId === currentOwner.publicId ? { stationOwnerMemberId: owner.publicId } : {}),
            ...(moved ? { systemAddress: portal, galaxy } : {}),
          };
        }),
      );
    }
    if (new URL(request.url).searchParams.get("cacheOnly") !== "1") await cacheStationPlanet(portal, galaxy);
    return NextResponse.json({
      stations: await readStations(
        member,
        false,
        new URL(request.url).searchParams.get("cacheOnly") === "1",
        stationsApiSystem(request.url),
      ),
    });
  } catch (error) {
    console.error("Unable to update station portal", error);
    return apiError("stations.error_unable_to_update_station", 503);
  }
});

async function readStations(
  member: AllianceMember,
  loadMissingZeroPlanets = true,
  cacheOnly = false,
  system?: SystemIdentity,
  limit?: number,
) {
  const canViewAllStations =
    hasRole(member, "moderator") ||
    member.specialty === "explorer" ||
    member.specialty === "builder" ||
    member.specialty === "ranger";
  const accessData = await readAccessData();
  // Only moderators see the stations whose owner is gone or no longer approved ("orphaned"); they can reassign them.
  const showOrphans = hasRole(member, "moderator");
  const visibleStations = canViewAllStations
    ? (await readAllStationPortals()).filter(
        (station) => showOrphans || !isOrphanedStation(station, accessData.members),
      )
    : (await readStationPortals(member.publicId)).map((station) => ({ ...station, ownerId: member.publicId }));
  // Filter before any Almanac work, so a detail view only pays for its own system.
  const selected = system ? visibleStations.filter((station) => isSameSystem(station, system)) : visibleStations;
  // Newest first, as the list shows them.
  const stations = limit ? sortByCreatedAtDescending(selected).slice(0, limit) : selected;
  const missions = await readMissions();
  const almanacByPortal = await readAlmanacResponses(
    stations.map((station) => station.portal),
    cacheOnly,
  );
  if (loadMissingZeroPlanets) {
    const missing = stations.filter((station) => {
      const cached = almanacByPortal[station.portal]?.find((entry) => entry.galaxy === station.galaxy)?.response;
      return station.portal.startsWith("0") && (!cached || !hasStationPlanetData(cached));
    });
    if (missing.length > 0) {
      // A 0 portal is planet 1: a single lookup, which archives what it finds.
      const results = await lookupAlmanacPlanets(
        missing.map(({ portal, galaxy }) => ({ portal: planetOnePortal(portal), galaxy })),
      );
      for (const { portal, galaxy } of missing) {
        const planet = results.get(`${planetOnePortal(portal)}:${galaxy}`)?.planet;
        if (!planet) continue;
        almanacByPortal[portal] = [
          ...(almanacByPortal[portal] ?? []).filter((entry) => entry.galaxy !== galaxy),
          { galaxy, response: planet },
        ];
      }
    }
  }
  return stations.map((station) => {
    const owner = accessData.members.find(
      (candidate) => candidate.publicId === station.ownerId && candidate.membershipStatus === "approved",
    );
    const matchingMissions = missions.filter(
      (mission) => mission.systemAddress.toUpperCase() === station.portal && mission.galaxy === station.galaxy,
    );
    const ownSpecialty = member.specialty;
    const canOpenOwnSpecialtyMission =
      (ownSpecialty === "explorer" || ownSpecialty === "builder") &&
      matchingMissions.some(
        (mission) =>
          coveredSpecialties(mission.targetSpecialty).includes(ownSpecialty) &&
          ((mission.status === "pending" && !mission.assignedMemberId && !mission.assignedTo.trim()) ||
            mission.assignedMemberId === member.publicId),
      );
    const specialtyMission = matchingMissions.find(
      (mission) =>
        coveredSpecialties(mission.targetSpecialty).some((specialty) => specialty === ownSpecialty) &&
        (hasRole(member, "moderator") ||
          (canOpenOwnSpecialtyMission &&
            ((mission.status === "pending" && !mission.assignedMemberId && !mission.assignedTo.trim()) ||
              mission.assignedMemberId === member.publicId))),
    );
    const availableSpecialties = availableMissionSpecialties(matchingMissions, station.portal, station.galaxy);

    return {
      ...station,
      ownerId: station.ownerId,
      ...(owner ? {} : { orphaned: true }),
      ownerName: [owner?.nmsName, owner?.name].find((value) => value && !isEmailAddress(value)) || formerMemberName,
      ownerNmsName: owner?.nmsName ?? "",
      ...(owner?.publicId ? { ownerMemberId: owner.publicId } : {}),
      ...(owner?.image ? { ownerImage: owner.image } : {}),
      planet: stationPlanet(
        almanacByPortal[station.portal]?.find((entry) => entry.galaxy === station.galaxy)?.response,
      ),
      hasMissions: matchingMissions.length > 0,
      canOpenOwnSpecialtyMission,
      ...(specialtyMission ? { specialtyMissionId: specialtyMission.id } : {}),
      hasAssignedMission: matchingMissions.some((mission) => mission.assignedMemberId === member.publicId),
      missionStatus:
        matchingMissions.length === 0
          ? "none"
          : matchingMissions.every((mission) => mission.status === "completed")
            ? "completed"
            : "in_progress",
      availableSpecialties,
    };
  });
}

async function cacheStationPlanet(portal: string, galaxy: number) {
  try {
    const cached = await readAlmanacResponse(portal, galaxy);
    if (cached && (!portal.startsWith("0") || hasStationPlanetData(cached))) return;
    await lookupAlmanacPlanet(planetOnePortal(portal), galaxy);
  } catch (error) {
    console.error("Unable to cache station planet from NMS Almanac", error);
  }
}

function hasStationPlanetData(planet: Record<string, unknown>) {
  const pictures = planet.pictures;
  const disc = pictures && typeof pictures === "object" ? (pictures as Record<string, unknown>).disc : null;
  const lines = planet.lines;
  const band = lines && typeof lines === "object" ? (lines as Record<string, unknown>).band : null;
  return typeof disc === "string" && Boolean(band && typeof band === "object");
}
