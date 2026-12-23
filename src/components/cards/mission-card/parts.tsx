import {
  BuilderIcon,
  CheckIcon,
  CreateStationIcon,
  DeleteIcon,
  EditIcon,
  ExplorerIcon,
  NotesIcon,
  PlanetNotesIcon,
  RangerIcon,
  ReopenIcon,
  SpecialistRequestIcon,
  StationIcon,
} from "@/components/shared/icons";
import Image from "next/image";
import Link from "next/link";
import { DetailLink } from "@/components/shared/detail-page";
import type { Mission, MissionSpecialty } from "@/lib/missions/missions";
import type { AllianceMember } from "@/lib/members/access-store";
import { formerMemberName, localizedMemberName } from "@/lib/members/former-member";
import {
  type MissionSystemStatus,
  type PlanetSystemStatusAuthors,
  type PlanetSystemStatuses,
} from "@/lib/planets/planet-system-status";
import { useEffect, useRef, useState, useId, type ReactNode } from "react";
import { type MemberMessageContext } from "@/components/modals/member-card-dialog";
import { useLocale } from "@/components/providers/locale-provider";
import { useAlmanacCacheOnly } from "@/components/providers/almanac-cache-policy";
import type { StationOwnerOption } from "@/components/modals/mission-form";
import {
  findMissionStation,
  missionDetailHref,
  stationDetailHref,
  type DetailOrigin,
} from "@/lib/navigation/detail-links";
import { almanacImageUrl } from "@/lib/almanac/almanac-config";

export function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

export function isMissionAssignee(mission: Mission, member: AllianceMember): boolean {
  return Boolean(mission.assignedMemberId && mission.assignedMemberId === member.publicId);
}

export const targetSpecialtyNames: Record<MissionSpecialty, string> = {
  all: "common.all",
  explorer_builder: "common.explorers_and_builders",
  builder: "common.builders",
  ranger: "common.ranger",
  explorer: "common.explorers",
  other: "common.other",
};

export const requestTooltipKeys = {
  ranger: "missions.create_ranger_mission",
  explorer: "missions.create_explorer_mission",
  builder: "missions.create_builder_mission",
  all: "missions.create_ranger_mission",
  other: "missions.create_ranger_mission",
  explorer_builder: "missions.create_ranger_mission",
} as const;

export function MissionRowAction({
  mission,
  currentMember,
  canManage,
  requestedSpecialty = null,
  onCreateRanger,
  onEdit,
  onDeleteMission,
  onClaim,
  onComplete,
  onReopen,
  onStart,
  onLeave,
  tasksDone = true,
  assigneeActionsOnly = false,
}: Readonly<{
  mission: Mission;
  currentMember: AllianceMember;
  canManage: boolean;
  requestedSpecialty?: MissionSpecialty | null;
  onCreateRanger?: (mission: Mission) => void;
  onEdit: (mission: Mission) => void;
  onDeleteMission: (mission: Mission) => void;
  onClaim: (mission: Mission) => void;
  onComplete: (mission: Mission) => void;
  onReopen: (mission: Mission) => void;
  onStart: (mission: Mission) => void;
  onLeave?: (mission: Mission) => void;
  tasksDone?: boolean;
  assigneeActionsOnly?: boolean;
}>) {
  const { t } = useLocale();
  // A mission that has not started and whose people are gone cannot be started, claimed or used for a request.
  const unavailable = mission.orphaned === true && mission.status === "pending";
  const unavailableTooltip = unavailable ? t("missions.orphaned_hint") : undefined;
  const canClaimInDetail =
    !mission.assignedMemberId &&
    !mission.assignedTo.trim() &&
    (mission.targetSpecialty === "all" || mission.targetSpecialty === currentMember.specialty);
  if (assigneeActionsOnly && !canManage && !isMissionAssignee(mission, currentMember) && !canClaimInDetail) {
    return null;
  }
  const requestButton = requestedSpecialty && onCreateRanger && (
    <button
      aria-label={t(requestTooltipKeys[requestedSpecialty])}
      className={`row-action row-action-${requestedSpecialty}`}
      data-tooltip={unavailableTooltip ?? t(requestTooltipKeys[requestedSpecialty])}
      disabled={unavailable}
      onClick={() => onCreateRanger(mission)}
      type="button"
    >
      {requestedSpecialty === "builder" ? (
        <BuilderIcon size={15} />
      ) : requestedSpecialty === "ranger" ? (
        <RangerIcon size={15} />
      ) : requestedSpecialty === "explorer" ? (
        <ExplorerIcon size={15} />
      ) : (
        <SpecialistRequestIcon size={15} />
      )}
    </button>
  );
  if (mission.status === "completed" && (currentMember.simpleView === true || !canManage)) {
    if (mission.assignedMemberId === currentMember.publicId) {
      return (
        <span className="mission-row-actions">
          {requestButton}
          <button
            aria-label={t("missions.reopen_mission")}
            className="row-action row-action-reopen"
            data-tooltip={t("missions.reopen_mission")}
            onClick={() => onReopen(mission)}
            type="button"
          >
            <ReopenIcon size={15} />
          </button>
        </span>
      );
    }
    return null;
  }
  if (canManage) {
    return (
      <span className="mission-row-actions">
        {requestButton}
        {mission.status === "completed" && mission.assignedMemberId === currentMember.publicId && (
          <button
            aria-label={t("missions.reopen_mission")}
            className="row-action row-action-reopen"
            data-tooltip={t("missions.reopen_mission")}
            onClick={() => onReopen(mission)}
            type="button"
          >
            <ReopenIcon size={15} />
          </button>
        )}
        <button
          aria-label={`${t("common.edit")} ${mission.title}`}
          className="row-action row-action-edit"
          data-tooltip={t("missions.edit_mission")}
          onClick={() => onEdit(mission)}
          type="button"
        >
          <EditIcon size={15} />
        </button>
        <button
          aria-label={`${t("common.delete")} ${mission.title}`}
          className="row-action row-action-delete"
          data-tooltip={t("missions.delete_mission")}
          onClick={() => onDeleteMission(mission)}
          type="button"
        >
          <DeleteIcon size={15} />
        </button>
      </span>
    );
  }
  if (mission.assignedMemberId === currentMember.publicId && mission.status === "pending") {
    // The assignee of an orphaned mission cannot start it, but can give it back.
    if (unavailable && onLeave) {
      return (
        <button
          className="claim-button claim-button-leave claim-button-leave-pulse mission-action-button"
          data-tooltip={unavailableTooltip}
          onClick={() => onLeave(mission)}
          type="button"
        >
          {t("missions.leave_mission")}
        </button>
      );
    }
    return (
      <button
        className={`claim-button claim-button-progress mission-action-button${unavailable ? "" : " claim-button-start-pulse"}`}
        data-tooltip={unavailableTooltip}
        disabled={unavailable}
        onClick={() => onStart(mission)}
        type="button"
      >
        {t("missions.start_mission")}
      </button>
    );
  }
  if (mission.assignedMemberId === currentMember.publicId && mission.status !== "completed") {
    return (
      <button
        className={`claim-button mission-action-button${tasksDone ? " claim-button-complete-pulse" : ""}`}
        disabled={!tasksDone}
        onClick={() => onComplete(mission)}
        type="button"
      >
        {t("missions.complete_mission")}
      </button>
    );
  }
  if (!mission.assignedMemberId && !mission.assignedTo.trim()) {
    return (
      <button
        className={`claim-button claim-button-take mission-action-button${unavailable ? "" : " claim-button-pulse"}`}
        data-tooltip={unavailableTooltip}
        disabled={unavailable}
        onClick={() => onClaim(mission)}
        type="button"
      >
        {t("missions.claim")}
      </button>
    );
  }
  return null;
}

// The assignee gets a pencil, which also shows the notes, in place of the read-only notes button (the children).
// Moderators and admins get their pencil from MissionRowAction and keep the notes button.
export function MissionAssigneeActions({
  mission,
  currentMember,
  canManage,
  onEdit,
  children,
}: Readonly<{
  mission: Mission;
  currentMember: AllianceMember;
  canManage: boolean;
  onEdit: (mission: Mission) => void;
  children: ReactNode;
}>) {
  const { t } = useLocale();
  if (canManage || mission.assignedMemberId !== currentMember.publicId) return children;
  return (
    <div className="mission-card-assignee-actions">
      <button
        aria-label={`${t("common.edit")} ${mission.title}`}
        className="row-action row-action-edit"
        data-tooltip={t("missions.edit_mission")}
        onClick={() => onEdit(mission)}
        type="button"
      >
        <EditIcon size={15} />
      </button>
    </div>
  );
}

export function MissionStationLink({
  mission,
  canManage,
  stationOwners,
  stationOwnersLoaded,
}: Readonly<{
  mission: Mission;
  canManage: boolean;
  stationOwners: StationOwnerOption[];
  stationOwnersLoaded: boolean;
}>) {
  const { t } = useLocale();
  const station = findMissionStation(mission, stationOwners);
  const cacheOnly = useAlmanacCacheOnly();
  if (!canManage || !stationOwnersLoaded) return null;
  if (station) {
    const label = t("missions.open_linked_station");
    return (
      <DetailLink
        aria-label={label}
        className="member-icon-action mission-station-link member-station-filter"
        data-tooltip={label}
        href={stationDetailHref(station, "missions")}
        title={label}
      >
        <StationIcon size={14} />
      </DetailLink>
    );
  }
  const params = new URLSearchParams({
    createStation: "1",
    portal: mission.systemAddress.toUpperCase(),
    galaxy: String(mission.galaxy),
  });
  if (mission.stationOwnerMemberId) params.set("ownerId", mission.stationOwnerMemberId);
  const label = t("stations.create_station_from_mission");
  return (
    <Link
      aria-label={label}
      className="member-icon-action member-station-filter mission-create-station"
      data-tooltip={label}
      href={`/stations?${params.toString()}`}
      prefetch={cacheOnly ? false : undefined}
      title={label}
    >
      <CreateStationIcon size={15} />
    </Link>
  );
}

export function MissionTitle({
  mission,
  origin,
  hideDetailLink,
  plain,
  onOpenPlanet,
}: Readonly<{
  mission: Mission;
  origin?: DetailOrigin;
  hideDetailLink?: boolean;
  /** Text only: neither the detail link nor the planet dialog. */
  plain?: boolean;
  onOpenPlanet: (mission: Mission) => void;
}>) {
  const { t } = useLocale();
  const ribbonId = useId();
  if (plain)
    return (
      <span className="mission-title">
        <NewMissionRibbon mission={mission} />
        {mission.title}
      </span>
    );
  if (!hideDetailLink)
    return (
      // The ribbon is inside the link to be clickable: it describes the link without becoming part of its name.
      <DetailLink
        aria-describedby={ribbonId}
        aria-label={mission.title}
        className="mission-title"
        href={missionDetailHref(mission.id, origin)}
      >
        <NewMissionRibbon id={ribbonId} mission={mission} />
        {mission.title}
      </DetailLink>
    );
  return (
    <button
      aria-label={`${t("planet.open_planet_details_for")} ${mission.title}`}
      className="mission-title"
      onClick={() => onOpenPlanet(mission)}
      type="button"
    >
      <NewMissionRibbon mission={mission} />
      {mission.title}
    </button>
  );
}

export function AssigneeCell({
  mission,
  members,
  currentMember,
  onOpenProfile,
}: Readonly<{
  mission: Mission;
  members: AllianceMember[];
  currentMember: AllianceMember;
  onOpenProfile: (memberId: string, context: MemberMessageContext) => void;
}>) {
  const { t } = useLocale();
  const assignedMember =
    members.find((member) => member.publicId === mission.assignedMemberId) ??
    (mission.assignedMemberId === currentMember.publicId ? currentMember : undefined);
  const image = assignedMember?.image;
  const name = localizedMemberName(mission.assignedTo, t) || t("missions.not_assigned");
  // A member who is gone or no longer approved has no profile to open.
  const memberId =
    mission.assignedTo === formerMemberName ? undefined : mission.assignedMemberId || assignedMember?.publicId;

  const content = (
    <>
      <MemberAvatar image={image} key={image || "fallback"} label={name === t("missions.not_assigned") ? "—" : name} />
      <span className="assignee-name">{name}</span>
    </>
  );
  return memberId ? (
    <button
      aria-label={name}
      className="assignee-cell mission-member-link"
      data-tooltip={name}
      onClick={() => onOpenProfile(memberId, { type: "mission", missionCode: mission.id, subjectLabel: mission.title })}
      type="button"
    >
      {content}
    </button>
  ) : (
    <span className="assignee-cell">{content}</span>
  );
}

export function DiscovererCell({
  memberId,
  name,
  image,
  portal,
  galaxy,
  onOpenProfile,
}: Readonly<{
  memberId?: string;
  name?: string;
  image?: string;
  portal: string;
  galaxy: number;
  onOpenProfile: (memberId: string, context: MemberMessageContext) => void;
}>) {
  const { t } = useLocale();
  const label = (name && localizedMemberName(name, t)) || t("common.not_specified");
  const content = (
    <>
      <MemberAvatar image={image} key={image || "fallback"} label={label} />
      <span className="assignee-name">{label}</span>
    </>
  );

  return memberId && name !== formerMemberName ? (
    <button
      aria-label={label}
      className="assignee-cell mission-member-link"
      data-tooltip={label}
      onClick={() => onOpenProfile(memberId, { type: "planet", portal, galaxy, subjectLabel: "" })}
      type="button"
    >
      {content}
    </button>
  ) : (
    <span className="assignee-cell">{content}</span>
  );
}

export function MissionProgress({
  mission,
  editable,
  minimum = 0,
  readOnlyFloor = 0,
  onChange,
}: Readonly<{
  mission: Mission;
  editable: boolean;
  minimum?: number;
  readOnlyFloor?: number;
  onChange: (mission: Mission, progress: number) => Promise<void>;
}>) {
  const { t } = useLocale();
  const [draft, setDraft] = useState<{ source: number; value: number } | null>(null);
  const [seenProgress, setSeenProgress] = useState(mission.progress);
  if (seenProgress !== mission.progress) {
    setSeenProgress(mission.progress);
    setDraft(null);
  }
  const progress = draft?.source === mission.progress ? draft.value : mission.progress;
  const committedProgress = useRef(mission.progress);

  useEffect(() => {
    committedProgress.current = mission.progress;
  }, [mission.progress]);

  function commitProgress(rawValue: number) {
    const value = Math.max(rawValue, minimum);
    setDraft({ source: mission.progress, value });
    if (value === committedProgress.current) return;
    committedProgress.current = value;
    void onChange(mission, value).catch(() => {
      committedProgress.current = mission.progress;
      setDraft(null);
    });
  }

  if (
    mission.targetSpecialty !== "ranger" &&
    mission.targetSpecialty !== "explorer" &&
    mission.targetSpecialty !== "builder"
  )
    return null;

  const shownProgress = editable ? progress : mission.progress === 0 ? readOnlyFloor : mission.progress;

  return (
    <div
      className={`progress-cell progress-cell-${mission.targetSpecialty}${editable ? " progress-cell-editable" : ""}`}
    >
      {editable ? (
        <input
          aria-label={t("missions.progress_for_mission", { title: mission.title })}
          max={100}
          min={0}
          onBlur={(event) => commitProgress(Number(event.currentTarget.value))}
          onChange={(event) =>
            setDraft({ source: mission.progress, value: Math.max(Number(event.target.value), minimum) })
          }
          onKeyUp={(event) => commitProgress(Number(event.currentTarget.value))}
          onPointerUp={(event) => commitProgress(Number(event.currentTarget.value))}
          type="range"
          value={progress}
        />
      ) : (
        <div aria-hidden="true" className="progress-track">
          <span style={{ width: `${shownProgress}%` }} />
        </div>
      )}
      <span>{shownProgress}%</span>
    </div>
  );
}

export function MissionNotesButton({
  mission,
  onView,
}: Readonly<{
  mission: Mission;
  onView: (mission: Mission) => void;
}>) {
  const { t } = useLocale();
  if (!mission.notes?.trim()) return null;
  return (
    <button
      aria-label={t("missions.view_notes_for_mission", { title: mission.title })}
      className="mission-notes-button"
      data-tooltip={t("missions.view_mission_notes")}
      onClick={() => onView(mission)}
      type="button"
    >
      <NotesIcon size={14} />
    </button>
  );
}

export type PlanetNotes = Readonly<{ title: string; portal: string; notes: string[] }>;
export const planetNotesRequests = new Map<string, Promise<string[]>>();
const planetNotesCache = new Map<string, Readonly<{ notes: string[]; expiresAt: number }>>();
const planetNotesCacheMs = 30_000;

export function readPlanetNotes(mission: Mission): Promise<string[]> {
  const key = mission.id;
  const cached = planetNotesCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.notes);
  const cachedRequest = planetNotesRequests.get(key);
  if (cachedRequest) return cachedRequest;

  const request = fetch(`/api/missions/${encodeURIComponent(mission.id)}/planet-notes`, {
    cache: "no-store",
  })
    .then(async (response) => {
      const body: unknown = await response.json();
      if (!response.ok) {
        const message = body && typeof body === "object" && "error" in body ? body.error : null;
        throw new Error(typeof message === "string" ? message : "Unable to read planet notes.");
      }
      const note = asRecord(body)?.note;
      return typeof note === "string" && note.trim() ? [note.trim()] : [];
    })
    .then((notes) => {
      if (planetNotesRequests.get(key) === request) planetNotesRequests.delete(key);
      planetNotesCache.set(key, { notes, expiresAt: Date.now() + planetNotesCacheMs });
      return notes;
    })
    .catch((error: unknown) => {
      if (planetNotesRequests.get(key) === request) planetNotesRequests.delete(key);
      throw error;
    });
  planetNotesRequests.set(key, request);
  return request;
}

export function PlanetNotesButton({
  mission,
  onView,
}: Readonly<{
  mission: Mission;
  onView: (notes: PlanetNotes) => void;
}>) {
  const { t } = useLocale();
  const [hasNotes, setHasNotes] = useState(false);

  useEffect(() => {
    let active = true;
    readPlanetNotes(mission)
      .then((notes) => {
        if (active) setHasNotes(notes.length > 0);
      })
      .catch(() => {
        if (active) setHasNotes(false);
      });
    return () => {
      active = false;
    };
  }, [mission]);

  if (!hasNotes) return null;
  return (
    <button
      aria-label={t("planet.view_notes_for_planet", { title: mission.title })}
      className="planet-notes-button"
      data-tooltip={t("planet.view_planet_notes")}
      onClick={() =>
        void readPlanetNotes(mission)
          .then((notes) => onView({ title: mission.title, portal: mission.systemAddress, notes }))
          .catch(() => undefined)
      }
      type="button"
    >
      <PlanetNotesIcon size={14} />
    </button>
  );
}

export function MemberAvatar({ image, label }: Readonly<{ image?: string; label: string }>) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = label.slice(0, 2).toUpperCase() || "—";

  return (
    <span aria-hidden="true" className={`assignee-avatar ${image && !imageFailed ? "assignee-avatar-image" : ""}`}>
      {image && !imageFailed ? (
        <Image alt="" height={21} onError={() => setImageFailed(true)} src={image} unoptimized width={21} />
      ) : (
        initials
      )}
    </span>
  );
}

// Archived Almanac record of the mission's system, fetched once per card and shared by the thumbnail and the system facts.
// A given record (even null) replaces the request, e.g. for the guide examples.
export function useMissionAlmanacPlanet(
  mission: Mission,
  provided?: Record<string, unknown> | null,
): Record<string, unknown> | null {
  const cacheOnly = useAlmanacCacheOnly();
  const [planet, setPlanet] = useState<Record<string, unknown> | null>(null);
  const enabled = provided === undefined;
  const address = mission.systemAddress;
  const validPortalAddress = /^[0-9a-f]{12}$/i.test(address);

  useEffect(() => {
    if (
      !enabled ||
      !validPortalAddress ||
      !Number.isInteger(mission.galaxy) ||
      mission.galaxy < 0 ||
      mission.galaxy > 255
    )
      return;
    const controller = new AbortController();
    const params = new URLSearchParams({ address, galaxy: String(mission.galaxy) });
    if (cacheOnly) params.set("cacheOnly", "1");

    fetch(`/api/missions/planet?${params}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        // The record is optional (it only exists when the planet comes from Almanac): any failed lookup keeps the fallbacks.
        if (!response.ok) return;
        const body: unknown = await response.json();
        setPlanet(asRecord(asRecord(body)?.planet));
      })
      .catch(() => {
        // Nothing to report: the server already logs lookup failures.
      });

    return () => controller.abort();
  }, [address, cacheOnly, enabled, mission.galaxy, validPortalAddress]);

  return provided ?? planet;
}

export function almanacDiscImageUrl(planet: Record<string, unknown> | null): string {
  return almanacImageUrl(asRecord(planet?.pictures)?.disc) ?? "";
}

export function MissionPlanetThumbnail({
  mission,
  imageUrl: fixedImageUrl,
}: Readonly<{ mission: Mission; imageUrl?: string }>) {
  const planet = useMissionAlmanacPlanet(mission, fixedImageUrl === undefined ? undefined : null);
  const imageUrl = fixedImageUrl ?? almanacDiscImageUrl(planet);
  const [imageFailed, setImageFailed] = useState(false);

  const completed = mission.status === "completed";
  if (imageUrl && !imageFailed) {
    return (
      <span
        aria-hidden="true"
        className={`mission-card-planet-thumb${completed ? " mission-card-planet-thumb-done" : ""}`}
      >
        <Image alt="" height={56} onError={() => setImageFailed(true)} src={imageUrl} unoptimized width={56} />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`mission-card-planet-thumb mission-card-planet-fallback${completed ? " mission-card-planet-thumb-done" : ""}`}
    >
      {completed ? <CheckIcon size={15} /> : <RangerIcon size={15} />}
    </span>
  );
}

/** Priority highlight of a free (unassigned, not completed) mission, or null. */
export function freeMissionPriority(mission: Mission): "urgent" | "high" | null {
  if (mission.status === "completed" || mission.assignedMemberId?.trim() || mission.assignedTo.trim()) return null;
  return mission.priority === "urgent" || mission.priority === "high" ? mission.priority : null;
}

/** Card class that makes the border pulse for free urgent or high-priority missions. */
export function missionPriorityCardClass(mission: Mission): string {
  if (mission.orphaned) return "";
  const priority = freeMissionPriority(mission);
  return priority ? ` mission-card-pulse mission-card-pulse-${priority}` : "";
}

export function NewMissionRibbon({ mission, id }: Readonly<{ mission: Mission; id?: string }>) {
  const { t } = useLocale();
  // The "Unavailable" ribbon replaces every other one on an orphaned mission.
  if (mission.orphaned)
    return (
      <span className="station-new-ribbon-clip" id={id}>
        <span className="station-new-ribbon station-unavailable-ribbon">{t("common.unavailable_ribbon")}</span>
      </span>
    );
  if (mission.status === "completed")
    return (
      <span className="station-new-ribbon-clip" id={id}>
        <span className="station-new-ribbon station-completed-ribbon">{t("missions.status_completed")}</span>
      </span>
    );
  if (!mission.assignedMemberId?.trim() && !mission.assignedTo.trim()) {
    // A free urgent or high-priority mission shows its priority instead of "Available".
    const priority = freeMissionPriority(mission);
    const [className, label] =
      priority === "urgent"
        ? ["station-urgent-ribbon", "missions.urgent_ribbon"]
        : priority === "high"
          ? ["station-priority-ribbon", "missions.priority_ribbon"]
          : ["station-available-ribbon", "missions.available_ribbon"];
    return (
      <span className="station-new-ribbon-clip" id={id}>
        <span className={`station-new-ribbon ${className}`}>{t(label)}</span>
      </span>
    );
  }
  return null;
}

export type MissionCardProps = Readonly<{
  allianceName?: string;
  hideDetailLink?: boolean;
  detailOrigin?: DetailOrigin;
  assigneeActionsOnly?: boolean;
  mission: Mission;
  systemStatuses: PlanetSystemStatuses;
  systemStatusAuthors?: PlanetSystemStatusAuthors;
  currentMember: AllianceMember;
  canManage: boolean;
  stationOwners: StationOwnerOption[];
  stationOwnersLoaded: boolean;
  requestedSpecialty: (mission: Mission) => MissionSpecialty | null;
  onCreateRangerMission: (mission: Mission) => void;
  members: AllianceMember[];
  onEdit: (mission: Mission) => void;
  onDeleteMission: (mission: Mission) => void;
  onOpenPlanet: (mission: Mission) => void;
  onClaim: (mission: Mission) => void;
  onComplete: (mission: Mission) => void;
  onReopen: (mission: Mission) => void;
  onStart: (mission: Mission) => void;
  onLeave?: (mission: Mission) => void;
  onToggleSystemStatus: (mission: Mission, status: MissionSystemStatus, checked: boolean) => void;
  onUpdateProgress: (mission: Mission, progress: number) => Promise<void>;
  onViewNotes: (mission: Mission) => void;
  onViewPlanetNotes: (notes: PlanetNotes) => void;
  onOpenProfile: (memberId: string, context: MemberMessageContext) => void;
  getDiscovererImage: (memberId?: string) => string | undefined;
  planetImageUrl?: string;
  systemPlanet?: Record<string, unknown> | null;
  /** No actions, editing or notes; the title links to the detail only when the viewer may open it. */
  readOnly?: boolean;
  canOpenDetail?: boolean;
}>;
