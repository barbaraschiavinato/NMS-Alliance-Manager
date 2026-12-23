import { CloseIcon, SearchIcon, ShowingAllIcon, ShowingMineIcon } from "@/components/shared/icons";
import { Tabs } from "@/components/layout/tabs";
import { MissionCard } from "@/components/cards/mission-card";
import { type PlanetNotes } from "@/components/cards/mission-card/parts";
import type { Mission, MissionSpecialty, MissionStatus } from "@/lib/missions/missions";
import type { AllianceMember } from "@/lib/members/access-store";
import {
  type MissionSystemStatus,
  type PlanetSystemStatusAuthors,
  type PlanetSystemStatuses,
} from "@/lib/planets/planet-system-status";
import { useEffect, useState } from "react";
import { MemberCardDialog, type MemberMessageContext } from "@/components/modals/member-card-dialog";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { useLocale } from "@/components/providers/locale-provider";
import type { StationOwnerOption } from "@/components/modals/mission-form";
import { Pagination, usePagination } from "@/components/shared/pagination";
import { listPageSize } from "@/lib/navigation/pagination";
import type { DetailOrigin } from "@/lib/navigation/detail-links";

export type MissionFilter = "all" | MissionStatus | "pending_assigned" | "pending_unassigned" | "orphaned";
type MissionCounts = Record<MissionFilter, number>;
const missionFilterLabels: Record<MissionFilter, string> = {
  all: "common.all",
  in_progress: "missions.status_in_progress",
  pending: "missions.status_pending",
  pending_assigned: "missions.pending_assigned",
  pending_unassigned: "missions.pending_unassigned",
  completed: "missions.status_completed",
  orphaned: "missions.orphaned",
};

export function MissionList({
  allianceName,
  missions,
  counts,
  filter,
  search,
  searchInput,
  onFilterChange,
  onSearchChange,
  onScopeChange,
  showAll = true,
  onEdit,
  onDeleteMission,
  onOpenPlanet,
  onClaim,
  onComplete,
  onReopen,
  onStart,
  onLeave,
  requestedSpecialty,
  onCreateRangerMission,
  onToggleSystemStatus,
  onUpdateProgress,
  currentMember,
  canManage,
  stationOwners,
  stationOwnersLoaded,
  members,
  planetStatuses,
  planetStatusAuthors,
  loading = false,
  compact = false,
  assigneeActionsOnly = false,
  fullWidth = false,
  detailMissionId,
  detailOrigin,
}: Readonly<{
  allianceName?: string;
  missions: Mission[];
  counts: MissionCounts;
  filter: MissionFilter;
  search: string;
  searchInput: React.RefObject<HTMLInputElement | null>;
  onFilterChange: (filter: MissionFilter) => void;
  onSearchChange: (search: string) => void;
  onScopeChange?: (showAll: boolean) => void;
  showAll?: boolean;
  onEdit: (mission: Mission) => void;
  onDeleteMission: (mission: Mission) => void;
  onOpenPlanet: (mission: Mission) => void;
  onClaim: (mission: Mission) => void;
  onComplete: (mission: Mission) => void;
  onReopen: (mission: Mission) => void;
  onStart: (mission: Mission) => void;
  onLeave?: (mission: Mission) => void;
  requestedSpecialty: (mission: Mission) => MissionSpecialty | null;
  onCreateRangerMission: (mission: Mission) => void;
  onToggleSystemStatus: (mission: Mission, status: MissionSystemStatus, checked: boolean) => void;
  onUpdateProgress: (mission: Mission, progress: number) => Promise<void>;
  currentMember: AllianceMember;
  canManage: boolean;
  stationOwners: StationOwnerOption[];
  stationOwnersLoaded: boolean;
  members: AllianceMember[];
  planetStatuses: PlanetSystemStatuses;
  planetStatusAuthors?: PlanetSystemStatusAuthors;
  loading?: boolean;
  compact?: boolean;
  assigneeActionsOnly?: boolean;
  fullWidth?: boolean;
  detailMissionId?: string;
  detailOrigin?: DetailOrigin;
}>) {
  const { t } = useLocale();
  const pagination = usePagination(missions, listPageSize, JSON.stringify([filter, search, showAll]));
  const [profileTarget, setProfileTarget] = useState<{ memberId: string; messageContext: MemberMessageContext } | null>(
    null,
  );
  const [missionNoteView, setMissionNoteView] = useState<Mission | null>(null);
  const [planetNoteView, setPlanetNoteView] = useState<PlanetNotes | null>(null);
  const simpleView = currentMember.simpleView === true;
  const [discovererImages, setDiscovererImages] = useState<Record<string, string>>({});
  const discovererIdKey = [
    ...new Set(missions.flatMap((mission) => (mission.stationOwnerMemberId ? [mission.stationOwnerMemberId] : []))),
  ]
    .sort()
    .join(",");

  useEffect(() => {
    const memberIds = discovererIdKey ? discovererIdKey.split(",") : [];
    const approvedMembers = new Map(members.map((member) => [member.publicId, member.image]));
    if (currentMember.image) approvedMembers.set(currentMember.publicId, currentMember.image);
    const missingIds = memberIds.filter((memberId) => !approvedMembers.get(memberId));
    if (missingIds.length === 0) return;

    const controller = new AbortController();
    fetch(`/api/members?ids=${encodeURIComponent(missingIds.join(","))}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return [];
        const body: unknown = await response.json();
        if (!Array.isArray(body)) return [];
        return body.flatMap((profile): [string, string][] => {
          if (!profile || typeof profile !== "object") return [];
          const entry = profile as Record<string, unknown>;
          return typeof entry.publicId === "string" && typeof entry.image === "string" && entry.image
            ? [[entry.publicId, entry.image]]
            : [];
        });
      })
      .then((images) => {
        if (!controller.signal.aborted)
          setDiscovererImages((current) => ({ ...current, ...Object.fromEntries(images) }));
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [currentMember.publicId, currentMember.image, discovererIdKey, members]);

  function getDiscovererImage(memberId?: string) {
    if (!memberId) return undefined;
    return (
      discovererImages[memberId] ??
      members.find((member) => member.publicId === memberId)?.image ??
      (currentMember.publicId === memberId ? currentMember.image : undefined)
    );
  }

  return (
    <section className="mission-section">
      {!compact && (
        <div className="toolbar sticky-list-controls">
          <Tabs
            items={(
              [
                "all",
                "in_progress",
                "pending_assigned",
                "pending_unassigned",
                "completed",
                ...(canManage ? ["orphaned" as const] : []),
              ] as MissionFilter[]
            )
              .filter((item) => item === "all" || item === filter || counts[item] > 0)
              .map((item) => ({
                key: item,
                label: t(missionFilterLabels[item]),
                count: counts[item],
                selected: filter === item,
                onSelect: () => onFilterChange(item),
              }))}
            label={t("common.filter_by_status")}
          />
          <div className="toolbar-actions mission-toolbar-actions">
            <label className="search-field">
              <SearchIcon size={15} />
              <input
                aria-label={t("planet.search_missions_planets_users_or_mission_type")}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder={t("members.search_missions_users_or_type")}
                ref={searchInput}
                value={search}
              />
            </label>
            {onScopeChange && (
              <button
                aria-label={t(showAll ? "missions.showing_all" : "missions.showing_mine")}
                aria-pressed={showAll}
                className={showAll ? "member-icon-action scope-toggle selected" : "member-icon-action scope-toggle"}
                data-tooltip={t(showAll ? "missions.showing_all" : "missions.showing_mine")}
                onClick={() => onScopeChange(!showAll)}
                type="button"
              >
                {showAll ? <ShowingAllIcon size={15} /> : <ShowingMineIcon size={15} />}
              </button>
            )}
          </div>
        </div>
      )}
      <div className={`mission-card-grid${fullWidth ? " mission-card-grid-full-width" : ""}`}>
        {(compact ? missions : pagination.items).map((mission) => (
          <MissionCard
            allianceName={allianceName}
            hideDetailLink={mission.id === detailMissionId}
            detailOrigin={detailOrigin}
            assigneeActionsOnly={assigneeActionsOnly}
            requestedSpecialty={requestedSpecialty}
            canManage={canManage}
            stationOwners={stationOwners}
            stationOwnersLoaded={stationOwnersLoaded}
            onCreateRangerMission={onCreateRangerMission}
            currentMember={currentMember}
            getDiscovererImage={getDiscovererImage}
            key={mission.id}
            members={members}
            mission={mission}
            onClaim={onClaim}
            onComplete={onComplete}
            onReopen={onReopen}
            onStart={onStart}
            onLeave={onLeave}
            onDeleteMission={onDeleteMission}
            onEdit={onEdit}
            onOpenPlanet={onOpenPlanet}
            onOpenProfile={(memberId, messageContext) => setProfileTarget({ memberId, messageContext })}
            onToggleSystemStatus={onToggleSystemStatus}
            onUpdateProgress={onUpdateProgress}
            onViewNotes={setMissionNoteView}
            onViewPlanetNotes={setPlanetNoteView}
            systemStatuses={planetStatuses}
            systemStatusAuthors={planetStatusAuthors}
          />
        ))}
        {loading && (
          <div className="mission-cards-loading">
            <LoadingSpinner />
          </div>
        )}
        {!loading && missions.length === 0 && (
          <p className="mission-cards-empty">{t("missions.no_missions_match_the_filters")}</p>
        )}
      </div>
      {!compact && <Pagination {...pagination} />}
      {!compact && !simpleView && (
        <div className="table-footer">
          <span>
            <span className="footer-live" />
            {t("missions.showing_visible_of_total_missions", { visible: pagination.items.length, total: counts.all })}
          </span>
        </div>
      )}
      {profileTarget && (
        <MemberCardDialog
          memberId={profileTarget.memberId}
          messageContext={profileTarget.messageContext}
          onClose={() => setProfileTarget(null)}
        />
      )}
      {missionNoteView && (
        <div className="dialog-backdrop">
          <dialog
            aria-labelledby="mission-notes-title"
            aria-modal="true"
            className="mission-dialog mission-notes-dialog"
            open
          >
            <div className="dialog-heading">
              <div>
                <span className="eyebrow">{missionNoteView.title}</span>
                <h2 id="mission-notes-title">{t("missions.mission_notes")}</h2>
              </div>
              <button
                aria-label={t("common.close")}
                className="icon-button"
                onClick={() => setMissionNoteView(null)}
                type="button"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <p className="mission-notes-content">{missionNoteView.notes}</p>
          </dialog>
        </div>
      )}
      {planetNoteView && (
        <div className="dialog-backdrop">
          <dialog
            aria-labelledby="planet-notes-title"
            aria-modal="true"
            className="mission-dialog mission-notes-dialog"
            open
          >
            <div className="dialog-heading">
              <div>
                <span className="eyebrow">{planetNoteView.portal}</span>
                <h2 id="planet-notes-title">{t("planet.planet_notes_for")}</h2>
              </div>
              <button
                aria-label={t("common.close")}
                className="icon-button"
                onClick={() => setPlanetNoteView(null)}
                type="button"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <ul className="planet-notes-list">
              {planetNoteView.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </dialog>
        </div>
      )}
    </section>
  );
}
