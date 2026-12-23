"use client";

import Image from "next/image";
import { useState } from "react";
import { GalaxyWarningIcon } from "@/components/shared/icons";
import { type MemberMessageContext } from "@/components/modals/member-card-dialog";
import type { AllianceMember } from "@/lib/members/access-store";
import { galaxyLabel, numberedGalaxyLabel } from "@/lib/planets/galaxies";
import { missionSpecialties, type MissionSpecialty } from "@/lib/missions/missions";
import {
  isMissionSystemStatus,
  type MissionSystemStatus,
  type PlanetSystemStatusAuthors,
  type PlanetSystemStatuses,
} from "@/lib/planets/planet-system-status";
export { canCreateMissionFromStation } from "@/lib/missions/station-mission-availability";
import { useLocale } from "@/components/providers/locale-provider";
import { SystemFacts } from "@/components/shared/system-facts";
import { almanacStarCount, almanacSystemFacts } from "@/lib/almanac/almanac-facts";
import { almanacImageUrl } from "@/lib/almanac/almanac-config";
import type { DetailOrigin } from "@/lib/navigation/detail-links";
import { formerMemberName, localizedMemberName } from "@/lib/members/former-member";

export type CachedPlanet = Readonly<{ galaxy: number; response: Record<string, unknown> }>;
export type StationMissionStatus = "none" | "in_progress" | "completed";
export type StationFilter = "all" | "pending" | "in_progress" | "my_missions" | "completed" | "notes" | "orphaned";
export type StationEntry = Readonly<{
  portal: string;
  galaxy: number;
  ownerId: string;
  ownerName?: string;
  ownerNmsName?: string;
  ownerImage?: string;
  /** Set by the server for moderators: the owner is gone or no longer approved. */
  orphaned?: boolean;
  createdByMemberId?: string;
  createdAt?: string;
  name?: string;
  note?: string;
  planet: CachedPlanet | null;
  hasMissions: boolean;
  canOpenOwnSpecialtyMission: boolean;
  specialtyMissionId?: string;
  hasAssignedMission: boolean;
  missionStatus: StationMissionStatus;
  availableSpecialties: MissionSpecialty[];
}>;
export type StationMissionSeed = Readonly<{ portal: string; galaxy: number; title: string; ownerMemberId: string }>;

export function GalaxyLabel({ galaxy, numbered }: Readonly<{ galaxy: number; numbered?: boolean }>) {
  const { t } = useLocale();
  const foreign = galaxy !== 0;
  return (
    <span
      className={foreign ? "mission-galaxy-alert" : undefined}
      data-tooltip={foreign ? t("missions.galaxy_portals_warning") : undefined}
      tabIndex={foreign ? 0 : undefined}
    >
      {foreign && <GalaxyWarningIcon size={9} />}
      {numbered ? numberedGalaxyLabel(galaxy, t("stations.galaxy")) : galaxyLabel(galaxy)}
    </span>
  );
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

export function cachedPlanetType(planet: CachedPlanet | null) {
  const title = cachedPlanetTitle(planet);
  if (title) return title;
  const lines = asRecord(planet?.response.lines);
  return planetWord(asRecord(lines?.band), "type") ?? "";
}

export function parseStations(value: unknown): StationEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const station = asRecord(item);
    if (
      typeof station?.portal !== "string" ||
      typeof station.galaxy !== "number" ||
      typeof station.ownerId !== "string"
    )
      return [];
    const response = asRecord(station.planet);
    const planet = response ? { galaxy: station.galaxy, response } : null;
    const availableSpecialties = Array.isArray(station.availableSpecialties)
      ? station.availableSpecialties.filter((specialty): specialty is MissionSpecialty =>
          missionSpecialties.includes(specialty as MissionSpecialty),
        )
      : [];
    return [
      {
        portal: station.portal,
        galaxy: station.galaxy,
        ownerId: station.ownerId,
        ...(typeof station.ownerName === "string" ? { ownerName: station.ownerName } : {}),
        ...(typeof station.ownerNmsName === "string" ? { ownerNmsName: station.ownerNmsName } : {}),
        ...(typeof station.ownerImage === "string" ? { ownerImage: station.ownerImage } : {}),
        ...(station.orphaned === true ? { orphaned: true } : {}),
        ...(typeof station.createdByMemberId === "string" ? { createdByMemberId: station.createdByMemberId } : {}),
        ...(typeof station.createdAt === "string" ? { createdAt: station.createdAt } : {}),
        ...(typeof station.name === "string" ? { name: station.name } : {}),
        ...(typeof station.note === "string" ? { note: station.note } : {}),
        planet,
        hasMissions: station.hasMissions === true,
        canOpenOwnSpecialtyMission: station.canOpenOwnSpecialtyMission === true,
        ...(typeof station.specialtyMissionId === "string" && station.specialtyMissionId
          ? { specialtyMissionId: station.specialtyMissionId }
          : {}),
        hasAssignedMission: station.hasAssignedMission === true,
        missionStatus:
          station.missionStatus === "in_progress" || station.missionStatus === "completed"
            ? station.missionStatus
            : "none",
        availableSpecialties,
      },
    ];
  });
}

export function parsePlanetSystemStatuses(value: unknown): PlanetSystemStatuses {
  const statuses = asRecord(value);
  if (!statuses) throw new Error("Invalid system status response.");
  return Object.fromEntries(
    Object.entries(statuses).map(([key, values]) => {
      if (!Array.isArray(values) || !values.every(isMissionSystemStatus)) {
        throw new Error("Invalid system status response.");
      }
      return [key, [...new Set(values)]];
    }),
  );
}

export function stationOwnerName(station: StationEntry, translate?: (key: string) => string) {
  const profileName = station.ownerName?.trim();
  const name = profileName && !profileName.includes("@") ? profileName : formerMemberName;
  return translate ? localizedMemberName(name, translate) : name;
}

export function StationOwnerCell({
  station,
  onOpenProfile,
  ownerLabel,
}: Readonly<{
  station: StationEntry;
  onOpenProfile: (memberId: string) => void;
  ownerLabel: string;
}>) {
  const { t } = useLocale();
  const [imageFailed, setImageFailed] = useState(false);
  const name = stationOwnerName(station, t);
  const initials = name.slice(0, 2).toUpperCase() || "—";
  const content = (
    <>
      <span
        aria-hidden="true"
        className={`assignee-avatar ${station.ownerImage && !imageFailed ? "assignee-avatar-image" : ""}`}
      >
        {station.ownerImage && !imageFailed ? (
          <Image
            alt=""
            height={21}
            onError={() => setImageFailed(true)}
            src={station.ownerImage}
            unoptimized
            width={21}
          />
        ) : (
          initials
        )}
      </span>
      <span className="assignee-name">{name}</span>
    </>
  );

  return (
    <div className="station-owner-card">
      <small>{ownerLabel}</small>
      {station.orphaned ? (
        // The owner has no profile to open.
        <span className="assignee-cell station-owner-link">{content}</span>
      ) : (
        <button
          aria-label={name}
          className="assignee-cell mission-member-link station-owner-link"
          data-tooltip={name}
          onClick={() => onOpenProfile(station.ownerId)}
          type="button"
        >
          {content}
        </button>
      )}
    </div>
  );
}

export function planetWord(band: Record<string, unknown> | null, key: string) {
  const attribute = band ? asRecord(band[key]) : null;
  return typeof attribute?.word === "string" ? attribute.word : null;
}

export function cachedPlanetTitle(planet: CachedPlanet | null) {
  const lines = asRecord(planet?.response.lines);
  const headline = asRecord(lines?.headline);
  return typeof headline?.word === "string" ? headline.word : "";
}

export function cachedPlanetImageUrl(planet: CachedPlanet | null) {
  return almanacImageUrl(asRecord(planet?.response.pictures)?.disc);
}

export function CachedPlanetInfo({ planet, onOpen }: Readonly<{ planet: CachedPlanet; onOpen?: () => void }>) {
  const { t } = useLocale();
  const lines = asRecord(planet.response.lines);
  const band = lines ? asRecord(lines.band) : null;
  const headline = lines ? asRecord(lines.headline) : null;
  const title = typeof headline?.word === "string" ? headline.word : planetWord(band, "type");
  const facts = almanacSystemFacts(band);
  const economyStars = almanacStarCount(band?.economy);
  const heading = (
    <>
      <GalaxyLabel galaxy={planet.galaxy} numbered />
      <strong>{title || t("planet.planet_data")}</strong>
    </>
  );

  return (
    <div className="station-planet-info">
      {onOpen ? (
        <button
          className="station-planet-open"
          onClick={onOpen}
          type="button"
          aria-label={`${t("common.open_details_for")} ${title || t("planet.this_planet")}`}
        >
          {heading}
        </button>
      ) : (
        <div className="station-planet-open">{heading}</div>
      )}
      <SystemFacts economyStars={economyStars} facts={facts} />
    </div>
  );
}

export type StationCardProps = Readonly<{
  allianceName?: string;
  /** For the cards visible when the list opens: their planet picture is usually the largest element of the page. */
  eagerImage?: boolean;
  isAllianceHub?: boolean;
  station: StationEntry;
  member: AllianceMember;
  canSeeAll: boolean;
  canCreateMissions: boolean;
  showDetailLink?: boolean;
  showAssociatedMissionsLink?: boolean;
  showMapLink?: boolean;
  renderedAt: number;
  planetStatuses: PlanetSystemStatuses;
  planetStatusAuthors?: PlanetSystemStatusAuthors;
  planetStatusesLoaded: boolean;
  savingStatusKeys: string[];
  onToggleStatus: (station: StationEntry, status: MissionSystemStatus, checked: boolean) => void;
  onOpenStation: (station: StationEntry) => void;
  onOpenProfile: (target: { memberId: string; messageContext: MemberMessageContext }) => void;
  onCreateMission: (station: StationEntry) => void;
  onEdit: (station: StationEntry) => void;
  onRemove: (station: StationEntry) => void;
  onViewNote: (station: StationEntry) => void;
  /** No actions or task editing; the title links to the detail only when the viewer may open it. */
  readOnly?: boolean;
  canOpenDetail?: boolean;
  detailOrigin?: DetailOrigin;
}>;
