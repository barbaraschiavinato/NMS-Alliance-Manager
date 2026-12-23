"use client";

import Image from "next/image";
import NextLink from "next/link";
import { DetailLink as Link } from "@/components/shared/detail-page";
import { CreateMissionIcon, DeleteIcon, EditIcon, MapIcon, MissionIcon, NotesIcon } from "@/components/shared/icons";
import { missionDetailHref, stationDetailHref } from "@/lib/navigation/detail-links";
import { GlyphStrip } from "@/components/shared/portal-address-field";
import { StationSystemCoreInfo } from "@/components/shared/station-system-core-info";
import { SystemFeatureBadge } from "@/components/shared/system-feature-badge";
import { MissionSystemProgress } from "@/components/shared/mission-system-progress";
import { galaxyLabel } from "@/lib/planets/galaxies";
import { editableSystemStatusRoles, planetSystemStatusKey } from "@/lib/planets/planet-system-status";
import { useLocale } from "@/components/providers/locale-provider";
import {
  GalaxyLabel,
  canCreateMissionFromStation,
  cachedPlanetType,
  stationOwnerName,
  StationOwnerCell,
  cachedPlanetTitle,
  cachedPlanetImageUrl,
  CachedPlanetInfo,
} from "@/components/cards/station-card/parts";
import type { StationCardProps } from "@/components/cards/station-card/parts";
import { isNewItem } from "@/lib/utils/limits";
import { imageLoading } from "@/lib/utils/image-loading";

export function StationCardExtended({
  allianceName,
  station,
  member,
  canSeeAll,
  canCreateMissions,
  renderedAt,
  planetStatuses,
  planetStatusAuthors,
  planetStatusesLoaded,
  savingStatusKeys,
  onToggleStatus,
  onOpenStation,
  onOpenProfile,
  onCreateMission,
  onEdit,
  onRemove,
  onViewNote,
  showDetailLink = true,
  showAssociatedMissionsLink = true,
  showMapLink = true,
  isAllianceHub = false,
  eagerImage = false,
  readOnly = false,
  canOpenDetail = true,
  detailOrigin,
}: StationCardProps) {
  const { t } = useLocale();
  const planetImageUrl = cachedPlanetImageUrl(station.planet);
  const stationDisplayName =
    station.name || cachedPlanetType(station.planet) || cachedPlanetTitle(station.planet) || t("planet.unnamed_planet");
  const statusKey = planetSystemStatusKey(station.portal, station.galaxy);
  const isNewStation = !station.hasMissions && isNewItem(station.createdAt, renderedAt);
  const canEditStation = canSeeAll || station.ownerId === member.publicId;
  // An orphaned station is unavailable: no mission can start from it.
  const canCreateMission = !station.orphaned && canCreateMissionFromStation(station, member, canCreateMissions);
  const showCreateMissionPrompt = canCreateMission && member.specialty !== "ranger";
  // The "Unavailable" ribbon replaces every other one on an orphaned station.
  const newRibbon = station.orphaned ? (
    <span className="station-new-ribbon-clip">
      <span className="station-new-ribbon station-unavailable-ribbon">{t("common.unavailable_ribbon")}</span>
    </span>
  ) : (
    (isAllianceHub || isNewStation) && (
      <span className="station-new-ribbon-clip">
        <span className={`station-new-ribbon${isAllianceHub ? " station-hub-ribbon" : ""}`}>
          {t(isAllianceHub ? "stations.alliance_hub_badge" : "stations.new_badge")}
        </span>
      </span>
    )
  );
  const createMissionRibbon = showCreateMissionPrompt && (
    <span className="station-mission-ribbon-clip">
      <span className="station-mission-create-ribbon">{t("stations.create_mission_ribbon")}</span>
    </span>
  );
  const stationOwner = (
    <StationOwnerCell
      onOpenProfile={(memberId) =>
        onOpenProfile({
          memberId,
          messageContext: {
            type: "planet",
            portal: station.portal,
            galaxy: station.galaxy,
            subjectLabel: station.name || cachedPlanetTitle(station.planet) || cachedPlanetType(station.planet),
          },
        })
      }
      ownerLabel={t("stations.station_owner")}
      station={station}
    />
  );
  const titleClassName = `station-card-title${planetImageUrl ? " station-card-title-with-image" : ""}`;
  const titleContent = (
    <>
      {newRibbon}
      {createMissionRibbon}
      {planetImageUrl && (
        <Image
          alt=""
          {...imageLoading(eagerImage)}
          className="station-card-planet-image"
          height={112}
          src={planetImageUrl}
          unoptimized
          width={112}
        />
      )}
      <span className="station-card-title-copy">
        <GalaxyLabel galaxy={station.galaxy} numbered />
        <strong>{stationDisplayName}</strong>
        <code>{station.portal}</code>
        <StationSystemCoreInfo
          key={`${station.portal}:${station.galaxy}`}
          galaxy={station.galaxy}
          portal={station.portal}
        />
        <SystemFeatureBadge galaxy={station.galaxy} portal={station.portal} />
      </span>
    </>
  );
  const notesButton = station.note && (
    <button
      aria-label={t("stations.view_notes_for_station", { station: stationDisplayName })}
      className="member-icon-action station-notes-action"
      data-tooltip={t("stations.view_station_notes")}
      onClick={() => onViewNote(station)}
      type="button"
    >
      <NotesIcon size={14} />
    </button>
  );
  return (
    <li
      className={`station-card-extended${station.orphaned || isAllianceHub || isNewStation ? " station-is-new" : ""}${
        canCreateMission ? " station-can-create-mission" : ""
      }`}
    >
      {(readOnly && !canOpenDetail) || station.orphaned ? (
        <div className={titleClassName}>{titleContent}</div>
      ) : showDetailLink ? (
        <Link className={titleClassName} href={stationDetailHref(station, detailOrigin)}>
          {titleContent}
        </Link>
      ) : (
        <button className={titleClassName} onClick={() => onOpenStation(station)} type="button">
          {titleContent}
        </button>
      )}
      <div className="station-card-owner">{stationOwner}</div>
      <div className="station-portal-code">
        <strong className="station-name">{stationDisplayName}</strong>
        <GlyphStrip address={station.portal} />
      </div>
      <div className="station-planet-info-list">
        {station.planet ? (
          <CachedPlanetInfo
            onOpen={readOnly || station.orphaned ? undefined : () => onOpenStation(station)}
            planet={station.planet}
          />
        ) : (
          <p className="station-card-no-planet">{t("planet.no_almanac_data")}</p>
        )}
      </div>
      <div className="station-card-footer">
        {(readOnly || canSeeAll || station.ownerId === member.publicId) && planetStatusesLoaded && (
          <div className="station-system-status">
            <MissionSystemProgress
              allianceName={allianceName}
              authors={planetStatusAuthors?.[statusKey]}
              currentMemberId={member.publicId}
              disabled={savingStatusKeys.includes(statusKey)}
              editable={!readOnly && !station.orphaned}
              editableRoles={canSeeAll ? editableSystemStatusRoles(member) : ["ranger"]}
              onToggle={(status, checked) => onToggleStatus(station, status, checked)}
              pulseRoles={[member.specialty]}
              statuses={planetStatuses[statusKey] ?? []}
            />
          </div>
        )}
        {readOnly ? (
          <div className="station-actions">{notesButton}</div>
        ) : (
          <div className="station-actions">
            {!station.orphaned && (
              <>
                {canCreateMission && (
                  <button
                    aria-label={t("stations.create_mission_from_portal", { portal: station.portal })}
                    className={`member-icon-action create-station-mission${
                      member.specialty === "ranger" ? "" : " station-create-mission-pulse"
                    }`}
                    data-tooltip={t("stations.create_mission_from_station")}
                    onClick={() => onCreateMission(station)}
                    type="button"
                  >
                    <CreateMissionIcon size={14} />
                  </button>
                )}
                {!canCreateMission &&
                  !canSeeAll &&
                  (member.specialty === "explorer" ||
                    member.specialty === "builder" ||
                    member.specialty === "ranger") &&
                  station.hasMissions &&
                  !station.canOpenOwnSpecialtyMission && (
                    <span
                      aria-label={t("stations.mission_in_progress", {
                        specialty: t(
                          member.specialty === "explorer"
                            ? "common.explorers"
                            : member.specialty === "builder"
                              ? "common.builders"
                              : "common.explorers_and_builders",
                        ),
                      })}
                      className="member-icon-action create-station-mission station-mission-disabled"
                      data-tooltip={t("stations.mission_in_progress", {
                        specialty: t(
                          member.specialty === "explorer"
                            ? "common.explorers"
                            : member.specialty === "builder"
                              ? "common.builders"
                              : "common.explorers_and_builders",
                        ),
                      })}
                      role="img"
                    >
                      <CreateMissionIcon size={14} />
                    </span>
                  )}
                {showAssociatedMissionsLink && station.hasMissions && station.specialtyMissionId ? (
                  canSeeAll || station.canOpenOwnSpecialtyMission ? (
                    <Link
                      aria-label={t("planet.open_missions_for_planet_portal", { portal: station.portal })}
                      className="member-icon-action station-missions-link"
                      data-tooltip={t("missions.open_associated_missions")}
                      href={`${missionDetailHref(station.specialtyMissionId, "stations")}&source=station-card`}
                    >
                      <MissionIcon size={14} />
                    </Link>
                  ) : null
                ) : null}
                {showMapLink && (
                  <NextLink
                    aria-label={t("stations.show_on_map_for_portal", { portal: station.portal })}
                    className="member-icon-action station-map-link"
                    data-tooltip={t("stations.show_on_map")}
                    href={`/map?${new URLSearchParams({ galaxy: String(station.galaxy), portal: station.portal })}`}
                  >
                    <MapIcon size={14} />
                  </NextLink>
                )}
              </>
            )}
            {canEditStation && (
              <button
                aria-label={t("stations.edit_station_portal", { portal: station.portal })}
                className="member-icon-action station-edit-action"
                data-tooltip={t("stations.edit_station")}
                onClick={() => onEdit(station)}
                type="button"
              >
                <EditIcon size={14} />
              </button>
            )}
            {notesButton}
            {!station.hasMissions && (canSeeAll || station.ownerId === member.publicId) && (
              <button
                aria-label={t("stations.remove_portal_portal_in_galaxy_from_owner_s_archive", {
                  portal: station.portal,
                  galaxy: galaxyLabel(station.galaxy),
                  owner: stationOwnerName(station, t),
                })}
                className="member-icon-action delete-member"
                data-tooltip={t("stations.delete_station")}
                onClick={() => onRemove(station)}
                type="button"
              >
                <DeleteIcon size={14} />
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
