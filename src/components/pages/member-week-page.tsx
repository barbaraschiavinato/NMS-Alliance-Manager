"use client";

import { useState } from "react";
import { MissionCard } from "@/components/cards/mission-card";
import { StationCard } from "@/components/cards/station-card";
import type { StationEntry } from "@/components/cards/station-card/parts";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { AdminPanel } from "@/components/modals/admin-panel";
import { MemberCardDialog } from "@/components/modals/member-card-dialog";
import { MemberProfilePanel } from "@/components/modals/member-profile-panel";
import { MissionDashboard } from "@/components/pages/mission-dashboard";
import { StationsPage } from "@/components/pages/stations-page";
import { weekRange } from "@/components/pages/leaderboard-page";
import { AlmanacCacheOnly } from "@/components/providers/almanac-cache-policy";
import { useLocale } from "@/components/providers/locale-provider";
import { CloseIcon } from "@/components/shared/icons";
import { DetailBackLink, DetailSection } from "@/components/shared/detail-page";
import type { AllianceMember, AllianceSettings } from "@/lib/members/access-store";
import { canViewMission, type Mission } from "@/lib/missions/missions";
import type { PlanetSystemStatusAuthors, PlanetSystemStatuses } from "@/lib/planets/planet-system-status";
import { hasRole } from "@/lib/members/member-types";
import { useRouter } from "next/navigation";

export type MemberWeekMission = Readonly<{
  mission: Mission;
  planet: Record<string, unknown> | null;
  assigneeImage?: string;
  discovererImage?: string;
  canOpenDetail: boolean;
}>;

export type MemberWeekStation = Readonly<{ station: StationEntry; canOpenDetail: boolean }>;

const ignore = () => undefined;
const ignoreAsync = async () => undefined;

function NotesDialog({
  eyebrow,
  title,
  text,
  onClose,
}: Readonly<{ eyebrow: string; title: string; text: string; onClose: () => void }>) {
  const { t } = useLocale();
  return (
    <div className="dialog-backdrop">
      <dialog aria-labelledby="week-notes-title" aria-modal="true" className="mission-dialog mission-notes-dialog" open>
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">{eyebrow}</span>
            <h2 id="week-notes-title">{t(title)}</h2>
          </div>
          <button aria-label={t("common.close")} className="icon-button" onClick={onClose} type="button">
            <CloseIcon size={18} />
          </button>
        </div>
        <p className="mission-notes-content">{text}</p>
      </dialog>
    </div>
  );
}

export function MemberWeekPage({
  currentMember,
  alliance,
  subject,
  week,
  completedMissions,
  openMissions,
  completedStations,
  openStations,
  planetStatuses,
  planetStatusAuthors,
  renderedAt,
  missionCount,
  stationCount,
  userCount,
  offlineCount,
}: Readonly<{
  currentMember: AllianceMember;
  alliance: AllianceSettings;
  subject: Readonly<{ name: string; specialty: string; isViewer?: boolean }>;
  week: Readonly<{ start: string; current: boolean }>;
  completedMissions?: readonly MemberWeekMission[];
  openMissions?: readonly MemberWeekMission[];
  completedStations?: readonly MemberWeekStation[];
  openStations?: readonly MemberWeekStation[];
  planetStatuses: PlanetSystemStatuses;
  planetStatusAuthors: PlanetSystemStatusAuthors;
  renderedAt: number;
  missionCount: number;
  stationCount: number;
  userCount?: number;
  offlineCount?: number;
}>) {
  const { t, locale } = useLocale();
  const [member, setMember] = useState(currentMember);
  const [settings, setSettings] = useState(alliance);
  const [adminOpen, setAdminOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [viewedMemberId, setViewedMemberId] = useState<string | null>(null);
  const [note, setNote] = useState<{ eyebrow: string; title: string; text: string } | null>(null);
  const router = useRouter();
  // Effective role: in the simple view moderators and admins read like everyone else.
  const canManage = hasRole(member, "moderator");
  // Members act on their own week too, with the permissions they have on the Missions and Stations pages.
  const canAct = canManage || subject.isViewer === true;
  // A mission the Missions page would not list for them (its type no longer matches their specialty) stays read-only.
  const actionable = (item: MemberWeekMission) => canManage || canViewMission(item.mission, member);

  const missionGroups = [
    completedMissions && {
      title: "leaderboard.completed_missions",
      empty: "leaderboard.no_completed_missions",
      items: completedMissions,
    },
    openMissions &&
      week.current && {
        title: "leaderboard.open_missions",
        empty: "leaderboard.no_open_missions",
        items: openMissions,
      },
  ].filter((group) => !!group);
  const stationGroups = [
    completedStations && {
      title: "leaderboard.completed_stations",
      empty: "leaderboard.no_completed_stations",
      items: completedStations,
    },
    openStations &&
      week.current && {
        title: "leaderboard.open_stations",
        empty: "leaderboard.no_open_stations",
        items: openStations,
      },
  ].filter((group) => !!group);

  const missionCards = (items: readonly MemberWeekMission[]) => {
    // Only the pictures reach the client, never the rest of the assignees' profiles.
    const assignees = items.map((item) => ({
      publicId: item.mission.assignedMemberId ?? "",
      image: item.assigneeImage ?? "",
    })) as AllianceMember[];
    return (
      <div className="mission-card-grid">
        {items.map((item) => (
          <MissionCard
            allianceName={settings.name}
            canManage={false}
            canOpenDetail={item.canOpenDetail}
            currentMember={member}
            detailOrigin="leaderboard"
            getDiscovererImage={() => item.discovererImage}
            key={item.mission.id}
            members={assignees}
            mission={item.mission}
            onClaim={ignore}
            onComplete={ignore}
            onCreateRangerMission={ignore}
            onDeleteMission={ignore}
            onEdit={ignore}
            onOpenPlanet={ignore}
            onOpenProfile={setViewedMemberId}
            onReopen={ignore}
            onStart={ignore}
            onToggleSystemStatus={ignore}
            onUpdateProgress={ignoreAsync}
            onViewNotes={(mission) =>
              setNote({ eyebrow: mission.title, title: "missions.mission_notes", text: mission.notes ?? "" })
            }
            onViewPlanetNotes={ignore}
            readOnly
            requestedSpecialty={() => null}
            stationOwners={[]}
            stationOwnersLoaded={false}
            systemPlanet={item.planet}
            systemStatusAuthors={planetStatusAuthors}
            systemStatuses={planetStatuses}
          />
        ))}
      </div>
    );
  };

  const missionBlock = (title: string, empty: string, items: readonly MemberWeekMission[]) => (
    <DetailSection key={title} title={title}>
      {items.length === 0 ? <p className="messages-empty">{t(empty)}</p> : missionCards(items)}
    </DetailSection>
  );

  const stationBlock = (title: string, empty: string, items: readonly MemberWeekStation[]) => (
    <DetailSection key={title} title={title}>
      {items.length === 0 && <p className="messages-empty">{t(empty)}</p>}
      <ul className="station-list station-list-cards">
        {items.map((item) => (
          <StationCard
            allianceName={settings.name}
            canCreateMissions={false}
            canOpenDetail={item.canOpenDetail}
            canSeeAll={false}
            detailOrigin="leaderboard"
            key={`${item.station.portal}:${item.station.galaxy}`}
            member={member}
            onCreateMission={ignore}
            onEdit={ignore}
            onOpenProfile={(target) => setViewedMemberId(target.memberId)}
            onOpenStation={ignore}
            onRemove={ignore}
            onToggleStatus={ignore}
            onViewNote={(station) =>
              setNote({ eyebrow: station.portal, title: "stations.station_notes", text: station.note ?? "" })
            }
            planetStatusAuthors={planetStatusAuthors}
            planetStatuses={planetStatuses}
            planetStatusesLoaded
            readOnly
            renderedAt={renderedAt}
            savingStatusKeys={[]}
            station={item.station}
          />
        ))}
      </ul>
    </DetailSection>
  );

  return (
    <div className={`app-shell${member.pulseEffectsEnabled === false ? " pulse-effects-disabled" : ""}`}>
      <Sidebar
        activeSection="classifica"
        currentMember={member}
        missionCount={missionCount}
        settings={settings}
        stationCount={stationCount}
        offlineCount={offlineCount}
        userCount={userCount}
      />
      <section className="main-panel">
        <Header
          currentMember={member}
          onAdminOpen={() => setAdminOpen(true)}
          onProfileOpen={() => setProfileOpen(true)}
          onProfileSaved={(profile) => setMember((current) => ({ ...current, ...profile }))}
          sectionTitle="leaderboard.title"
          settings={settings}
        />
        <main className="content-wrap leaderboard-member">
          <DetailBackLink href={`/leaderboard?week=${week.start.slice(0, 10)}`} label="details.back_to_leaderboard" />
          <h1>{subject.name}</h1>
          <p className="leaderboard-member-week">
            {t(`common.${subject.specialty}`)} · {weekRange(week.start, locale)}
          </p>
          <AlmanacCacheOnly>
            {canAct && missionGroups.length > 0 && (
              <MissionDashboard
                alliance={settings}
                currentMember={member}
                detailOrigin="leaderboard"
                groups={missionGroups.map(({ title, empty, items }) => {
                  const others = items.filter((item) => !actionable(item));
                  return {
                    title,
                    empty,
                    ids: items.filter(actionable).map((item) => item.mission.id),
                    children: others.length > 0 ? missionCards(others) : undefined,
                  };
                })}
                onChanged={() => router.refresh()}
                sidebarStationCount={stationCount}
              />
            )}
            {canAct && stationGroups.length > 0 && (
              <StationsPage
                alliance={settings}
                currentMember={member}
                embedded
                embeddedOrigin="leaderboard"
                groups={stationGroups.map(({ title, empty, items }) => ({
                  title,
                  empty,
                  keys: items.map(({ station }) => `${station.portal}:${station.galaxy}`),
                }))}
                missionCount={missionCount}
                sidebarStationCount={stationCount}
              />
            )}
            {!canAct && missionGroups.map((group) => missionBlock(group.title, group.empty, group.items))}
            {!canAct && stationGroups.map((group) => stationBlock(group.title, group.empty, group.items))}
          </AlmanacCacheOnly>
        </main>
      </section>
      {note && <NotesDialog {...note} onClose={() => setNote(null)} />}
      {viewedMemberId && <MemberCardDialog memberId={viewedMemberId} onClose={() => setViewedMemberId(null)} />}
      {adminOpen && member.role === "admin" && <AdminPanel onClose={() => setAdminOpen(false)} onSaved={setSettings} />}
      {profileOpen && (
        <MemberProfilePanel
          member={member}
          onClose={() => setProfileOpen(false)}
          onSaved={(profile) => setMember((current) => ({ ...current, ...profile }))}
        />
      )}
    </div>
  );
}
