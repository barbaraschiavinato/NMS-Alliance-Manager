"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BuilderIcon,
  NextPageIcon,
  PreviousPageIcon,
  ExplorerIcon,
  RangerIcon,
  sectionIcons,
  specialtyIcons,
  type IconComponent,
} from "@/components/shared/icons";

import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { Hero } from "@/components/layout/hero";
import { AdminPanel } from "@/components/modals/admin-panel";
import { MemberProfilePanel } from "@/components/modals/member-profile-panel";
import { useLocale } from "@/components/providers/locale-provider";
import { MemberProfileLink } from "@/components/shared/member-profile-link";
import type { AllianceMember, AllianceSettings } from "@/lib/members/access-store";

export type LeaderboardEntry = Readonly<{
  publicId: string;
  name: string;
  image: string;
  specialty: string;
  count: number;
  /** Work still open, shown in brackets after the score. */
  open?: number;
}>;

export type LeaderboardSection = Readonly<{
  id: string;
  title: string;
  /** What the score counts, shown under the title when it differs from the board's. */
  caption?: string;
  role?: string;
  entries: readonly LeaderboardEntry[];
}>;

export type LeaderboardBoard = Readonly<{
  id: string;
  title: string;
  empty: string;
  role?: string;
  accent?: "planets" | "stations" | "missions" | "farms" | "pets";
  /** Lists every entry instead of the top 10. */
  showAll?: boolean;
  /** Spans the whole row and shows its sections side by side, each in the colours of its role. */
  wide?: boolean;
  entries: readonly LeaderboardEntry[];
  stats?: readonly Readonly<{ label: string; value: number }>[];
  sections?: readonly LeaderboardSection[];
  /** Carousel of weekly rankings, newest first. Each week has its own sections. */
  weeks?: readonly Readonly<{
    id: string;
    start: string;
    sections: readonly LeaderboardSection[];
  }>[];
}>;

const BOARD_ENTRY_LIMIT = 10;
const ROLE_BOARD_ENTRY_TOTAL = 12;

// Specialty boards show their specialty icon, the others the icon of their section.
function boardIcon(board: Pick<LeaderboardBoard, "role" | "accent">): IconComponent | null {
  if (board.role && board.role in specialtyIcons) return specialtyIcons[board.role as keyof typeof specialtyIcons];
  return board.accent ? sectionIcons[board.accent] : null;
}

// Specialty boards always show 12 entries in total, split evenly across their tasks.
export function entryLimit(board: Pick<LeaderboardBoard, "role" | "sections" | "showAll">) {
  if (board.showAll) return Infinity;
  if (!board.role) return BOARD_ENTRY_LIMIT;
  return Math.floor(ROLE_BOARD_ENTRY_TOTAL / Math.max(board.sections?.length ?? 1, 1));
}

function Score({ entry, label, week }: Readonly<{ entry: LeaderboardEntry; label: string; week?: string }>) {
  const { t } = useLocale();
  const content = (
    <>
      {entry.count}
      {!!entry.open && <small className="leaderboard-score-open"> ({entry.open})</small>}
    </>
  );
  if (!week || (!entry.count && !entry.open))
    return (
      <span aria-label={label} className="leaderboard-score" title={label}>
        {content}
      </span>
    );
  return (
    <Link
      aria-label={t("leaderboard.open_member_work", { name: entry.name })}
      className="leaderboard-score leaderboard-score-link"
      href={`/leaderboard/${encodeURIComponent(entry.publicId)}?week=${week}`}
      prefetch={false}
      title={label}
    >
      {content}
    </Link>
  );
}

function BoardSections({
  board,
  sections,
  memberId,
  week,
}: Readonly<{
  board: LeaderboardBoard;
  sections: readonly LeaderboardSection[];
  memberId: string;
  /** Date of the week shown: each score then links to the member's work of that week. */
  week?: string;
}>) {
  const { t } = useLocale();
  return (
    <div className={board.wide ? "leaderboard-sections" : undefined}>
      {sections.map((section) => (
        <div
          className={`leaderboard-section${section.role ? ` leaderboard-widget-${section.role}` : ""}`}
          key={section.id}
        >
          {section.title && <h4>{t(section.title)}</h4>}
          {section.caption && <small className="leaderboard-section-caption">{t(section.caption)}</small>}
          {section.entries.length === 0 && <p className="messages-empty">{t(board.empty)}</p>}
          <ol className="leaderboard-list">
            {section.entries.slice(0, entryLimit(board)).map((entry, index) => (
              <li
                className={`leaderboard-row${entry.publicId === memberId ? " leaderboard-row-me" : ""}${index < 3 ? ` leaderboard-row-top-${index + 1}` : ""}`}
                key={entry.publicId}
              >
                <span aria-label={t("leaderboard.rank")} className="leaderboard-rank">
                  {index + 1}
                </span>
                {entry.image ? (
                  <Image alt="" className="leaderboard-avatar" height={32} src={entry.image} unoptimized width={32} />
                ) : (
                  <span className="leaderboard-avatar" />
                )}
                <span className="leaderboard-name">
                  <MemberProfileLink memberId={entry.publicId} name={entry.name} />
                </span>
                {entry.specialty && !section.role && (
                  <span className={`badge badge--specialty badge--specialty-${entry.specialty} leaderboard-badge`}>
                    <span className="leaderboard-badge-label">{t(`common.${entry.specialty}`)}</span>
                    <span aria-label={t(`common.${entry.specialty}`)} className="leaderboard-badge-icon" role="img">
                      {entry.specialty === "ranger" ? (
                        <RangerIcon size={14} />
                      ) : entry.specialty === "builder" ? (
                        <BuilderIcon size={14} />
                      ) : (
                        <ExplorerIcon size={14} />
                      )}
                    </span>
                  </span>
                )}
                <Score entry={entry} label={t(section.caption || section.title || board.title)} week={week} />
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

// "14 Dec – 20 Dec 2026": the week starts at 00:00 UTC and lasts seven days.
export function weekRange(start: string, locale: string) {
  const first = new Date(start);
  const last = new Date(first.getTime() + 6 * 24 * 60 * 60 * 1000);
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const full = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return `${day.format(first)} – ${full.format(last)}`;
}

// Weeks are newest first: the first one is the current week and the arrows walk back to the older ones.
function WeeklyBoard({
  board,
  weeks,
  memberId,
  initialWeek,
}: Readonly<{
  board: LeaderboardBoard;
  weeks: NonNullable<LeaderboardBoard["weeks"]>;
  memberId: string;
  initialWeek?: string;
}>) {
  const { t, locale } = useLocale();
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      weeks.findIndex((item) => item.start.slice(0, 10) === initialWeek),
    ),
  );
  const week = weeks[Math.min(index, weeks.length - 1)];
  return (
    <>
      <nav aria-label={t("leaderboard.weeks")} className="leaderboard-week-nav">
        {weeks.length > 1 && (
          <button
            aria-label={t("leaderboard.previous_week")}
            className="pagination-button"
            disabled={index >= weeks.length - 1}
            onClick={() => setIndex(index + 1)}
            type="button"
          >
            <PreviousPageIcon aria-hidden="true" size={16} />
          </button>
        )}
        <span aria-live="polite" className="leaderboard-week-label">
          {weekRange(week.start, locale)}
          {index === 0 && <small>{t("leaderboard.current_week")}</small>}
        </span>
        {weeks.length > 1 && (
          <button
            aria-label={t("leaderboard.next_week")}
            className="pagination-button"
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
            type="button"
          >
            <NextPageIcon aria-hidden="true" size={16} />
          </button>
        )}
      </nav>
      <BoardSections board={board} memberId={memberId} sections={week.sections} week={week.start.slice(0, 10)} />
    </>
  );
}

export function LeaderboardPage({
  currentMember,
  alliance,
  boards,
  missionCount,
  stationCount,
  userCount,
  offlineCount,
  initialWeek,
}: Readonly<{
  currentMember: AllianceMember;
  alliance: AllianceSettings;
  boards: readonly LeaderboardBoard[];
  missionCount: number;
  stationCount: number;
  userCount?: number;
  offlineCount?: number;
  initialWeek?: string;
}>) {
  const { t } = useLocale();
  const [member, setMember] = useState(currentMember);
  const [settings, setSettings] = useState(alliance);
  const [adminOpen, setAdminOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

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
        <Hero settings={settings} subtitle={t("leaderboard.description")} title="leaderboard.title" />
        <main className="content-wrap leaderboard-page">
          {[boards.filter((board) => !board.role), boards.filter((board) => board.role)].map((group, groupIndex) => (
            <div className={"leaderboard-widgets"} key={groupIndex}>
              {group.map((board) => {
                const BoardIcon = boardIcon(board);
                return (
                  <section
                    className={`leaderboard-widget${board.role ? ` leaderboard-widget-${board.role}` : ""}${board.accent ? ` leaderboard-widget-${board.accent}` : ""}${board.wide ? " leaderboard-widget-wide" : ""}`}
                    key={board.id}
                  >
                    <h3>
                      {BoardIcon && <BoardIcon size={14} />}
                      {t(board.title)}
                    </h3>
                    {board.stats && (
                      <dl className="leaderboard-stats">
                        {board.stats.map((stat) => (
                          <div key={stat.label}>
                            <dt>{t(stat.label)}</dt>
                            <dd>{stat.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {board.weeks ? (
                      <WeeklyBoard
                        board={board}
                        initialWeek={initialWeek}
                        memberId={member.publicId}
                        weeks={board.weeks}
                      />
                    ) : (
                      !board.stats && (
                        <BoardSections
                          board={board}
                          memberId={member.publicId}
                          sections={board.sections ?? [{ id: board.id, title: "", entries: board.entries }]}
                        />
                      )
                    )}
                  </section>
                );
              })}
            </div>
          ))}
        </main>
      </section>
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
