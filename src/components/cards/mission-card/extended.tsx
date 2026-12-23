"use client";

import { GalaxyWarningIcon } from "@/components/shared/icons";
import { GlyphStrip } from "@/components/shared/portal-address-field";
import { numberedGalaxyLabel } from "@/lib/planets/galaxies";
import { planetSystemStatusKey } from "@/lib/planets/planet-system-status";
import { useLocale } from "@/components/providers/locale-provider";
import { StationSystemCoreInfo } from "@/components/shared/station-system-core-info";
import { SystemFacts } from "@/components/shared/system-facts";
import { SystemFeatureBadge } from "@/components/shared/system-feature-badge";
import { almanacStarCount, almanacSystemFacts } from "@/lib/almanac/almanac-facts";
import { editableSystemStatusRoles, systemProgressCap, systemProgressFloor } from "@/lib/planets/planet-system-status";
import { MissionSystemProgress } from "@/components/shared/mission-system-progress";
import {
  targetSpecialtyNames,
  MissionRowAction,
  MissionAssigneeActions,
  MissionStationLink,
  MissionTitle,
  almanacDiscImageUrl,
  asRecord,
  useMissionAlmanacPlanet,
  AssigneeCell,
  DiscovererCell,
  MissionProgress,
  MissionNotesButton,
  PlanetNotesButton,
  MissionPlanetThumbnail,
  missionPriorityCardClass,
} from "@/components/cards/mission-card/parts";
import type { MissionCardProps } from "@/components/cards/mission-card/parts";

export function MissionCardExtended({
  allianceName,
  onReopen,
  onStart,
  onLeave,
  mission,
  systemStatuses,
  systemStatusAuthors,
  currentMember,
  canManage,
  stationOwners,
  stationOwnersLoaded,
  requestedSpecialty,
  onCreateRangerMission,
  members,
  onEdit,
  onDeleteMission,
  onOpenPlanet,
  onClaim,
  onComplete,
  onToggleSystemStatus,
  onUpdateProgress,
  onViewNotes,
  onViewPlanetNotes,
  onOpenProfile,
  getDiscovererImage,
  systemPlanet,
  assigneeActionsOnly,
  hideDetailLink,
  detailOrigin,
  readOnly,
  canOpenDetail = true,
}: MissionCardProps) {
  const { t, systemLabel } = useLocale();
  const planet = useMissionAlmanacPlanet(mission, systemPlanet);
  const band = asRecord(asRecord(planet?.lines)?.band);
  const systemFacts = almanacSystemFacts(band);
  const systemTextIsPortal = systemLabel(mission).trim().toUpperCase() === mission.systemAddress.toUpperCase();
  const statusKey = planetSystemStatusKey(mission.systemAddress, mission.galaxy);
  const statuses = systemStatuses[statusKey] ?? [];
  const locked = mission.status === "completed" && (currentMember.simpleView === true || !canManage);
  const canUpdateSystemStatus =
    !readOnly && mission.assignedMemberId === currentMember.publicId && !locked && mission.status !== "pending";
  const canUpdateProgress = !canManage && canUpdateSystemStatus;
  return (
    <article className={`mission-card mission-card-ribbon mission-card-extended${missionPriorityCardClass(mission)}`}>
      <div className="mission-card-heading">
        <div className="mission-name-cell">
          <MissionPlanetThumbnail imageUrl={almanacDiscImageUrl(planet)} mission={mission} />
          <div className="mission-card-title-copy">
            <span
              className={`mission-galaxy${(mission.galaxy ?? 0) !== 0 ? " mission-galaxy-alert" : ""}`}
              data-tooltip={(mission.galaxy ?? 0) !== 0 ? t("missions.galaxy_portals_warning") : undefined}
              tabIndex={(mission.galaxy ?? 0) !== 0 ? 0 : undefined}
            >
              {(mission.galaxy ?? 0) !== 0 && <GalaxyWarningIcon size={9} />}
              {numberedGalaxyLabel(mission.galaxy ?? 0, t("stations.galaxy"))}
            </span>
            <div className="mission-title-with-info">
              <MissionTitle
                hideDetailLink={hideDetailLink}
                mission={mission}
                onOpenPlanet={onOpenPlanet}
                origin={detailOrigin}
                plain={readOnly && !canOpenDetail}
              />
              {!readOnly && <PlanetNotesButton mission={mission} onView={onViewPlanetNotes} />}
            </div>
            <code className="mission-card-portal-code">{mission.systemAddress.toUpperCase()}</code>
            <StationSystemCoreInfo
              key={`${mission.systemAddress}:${mission.galaxy}`}
              galaxy={mission.galaxy ?? 0}
              portal={mission.systemAddress}
            />
            <SystemFeatureBadge galaxy={mission.galaxy ?? 0} portal={mission.systemAddress} />
            {mission.description && <span className="mission-description">{mission.description}</span>}
          </div>
        </div>
        <span className={`badge badge--specialty badge--specialty-${mission.targetSpecialty ?? "all"}`}>
          {t(targetSpecialtyNames[mission.targetSpecialty ?? "all"])}
        </span>
      </div>
      <div className="mission-card-system">
        <GlyphStrip address={mission.systemAddress ?? ""} />
        {systemFacts.length > 0 ? (
          <SystemFacts economyStars={almanacStarCount(band?.economy)} facts={systemFacts} />
        ) : (
          !systemTextIsPortal && (
            <span className="mission-card-system-text">{systemLabel(mission) || t("system.system_label")}</span>
          )
        )}
      </div>
      <div className="mission-card-people">
        <div>
          <small>{t("missions.discoverer_column_heading")}</small>
          <DiscovererCell
            memberId={mission.stationOwnerMemberId}
            galaxy={mission.galaxy}
            image={getDiscovererImage(mission.stationOwnerMemberId)}
            name={mission.stationOwnerName}
            onOpenProfile={onOpenProfile}
            portal={mission.systemAddress}
          />
        </div>
        <div>
          <small>{t("missions.assignee_column_heading")}</small>
          <AssigneeCell
            currentMember={currentMember}
            members={members}
            mission={mission}
            onOpenProfile={onOpenProfile}
          />
        </div>
      </div>
      <div className="mission-card-progress">
        <span className={`badge badge--priority badge--priority-${mission.priority}`}>
          <span />
          {t(`common.${mission.priority}`)}
        </span>
        {mission.orphaned && (
          <span className="badge badge--orphaned" data-tooltip={t("missions.orphaned_hint")} tabIndex={0}>
            {t("missions.orphaned_badge")}
          </span>
        )}
        <MissionProgress
          readOnlyFloor={systemProgressFloor(statuses, mission.targetSpecialty)}
          editable={canUpdateProgress}
          minimum={systemProgressFloor(statuses, currentMember.specialty ?? "")}
          mission={mission}
          onChange={onUpdateProgress}
        />
      </div>
      <div className="mission-card-actions">
        <MissionSystemProgress
          allianceName={allianceName}
          authors={systemStatusAuthors?.[statusKey]}
          currentMemberId={currentMember.publicId}
          editable={canUpdateSystemStatus}
          editableRoles={editableSystemStatusRoles(currentMember)}
          onToggle={(status, checked) => onToggleSystemStatus(mission, status, checked)}
          pulseRoles={[currentMember.specialty ?? ""]}
          statuses={statuses}
        />
        {readOnly ? (
          <div className="mission-card-action-buttons">
            <MissionNotesButton mission={mission} onView={onViewNotes} />
          </div>
        ) : (
          <div className="mission-card-action-buttons">
            <MissionStationLink
              canManage={canManage}
              mission={mission}
              stationOwners={stationOwners}
              stationOwnersLoaded={stationOwnersLoaded}
            />
            <MissionRowAction
              assigneeActionsOnly={assigneeActionsOnly}
              tasksDone={systemProgressFloor(statuses, currentMember.specialty ?? "") >= systemProgressCap}
              requestedSpecialty={requestedSpecialty(mission)}
              canManage={canManage}
              currentMember={currentMember}
              mission={mission}
              onClaim={onClaim}
              onComplete={onComplete}
              onReopen={onReopen}
              onStart={onStart}
              onLeave={onLeave}
              onCreateRanger={onCreateRangerMission}
              onDeleteMission={onDeleteMission}
              onEdit={onEdit}
            />
            <MissionAssigneeActions
              canManage={canManage}
              currentMember={currentMember}
              mission={mission}
              onEdit={onEdit}
            >
              <MissionNotesButton mission={mission} onView={onViewNotes} />
            </MissionAssigneeActions>
          </div>
        )}
      </div>
    </article>
  );
}
