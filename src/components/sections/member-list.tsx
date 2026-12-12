"use client";

import { Tabs } from "@/components/layout/tabs";
import { useMemo } from "react";
import { SearchIcon } from "@/components/shared/icons";
import type { AllianceMember, MemberRole, MembershipStatus } from "@/lib/members/member-types";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { useLocale } from "@/components/providers/locale-provider";

export type MemberFilter = "all" | "moderators" | MembershipStatus;
import { MemberCard, specialtyLabels, statusLabels, type ManagedMember } from "@/components/cards/member-card";

export type { ManagedMember };

export function MemberList({
  members,
  counts,
  filter,
  onFilterChange,
  search,
  onSearchChange,
  loading,
  memberActivity,
  canChangeRole,
  currentMemberEmail,
  simpleView,
  onStatus,
  onRole,
  onDelete,
  onEdit,
}: Readonly<{
  members: ManagedMember[];
  counts: Record<MemberFilter, number>;
  filter: MemberFilter;
  onFilterChange: (filter: MemberFilter) => void;
  search: string;
  onSearchChange: (search: string) => void;
  loading: boolean;
  memberActivity: { missionOwnerIds: string[]; stationOwnerIds: string[] };
  canChangeRole: boolean;
  currentMemberEmail: string;
  simpleView: boolean;
  onStatus: (email: string, status: MembershipStatus) => void;
  onRole: (email: string, role: MemberRole) => void;
  onDelete: (member: AllianceMember) => void;
  onEdit: (member: ManagedMember) => void;
}>) {
  const { t } = useLocale();
  const searchedMembers = useMemo(
    () =>
      members.filter((member) =>
        `${member.name} ${member.nmsName} ${member.email} ${member.nmsCode} ${member.specialty ? t(specialtyLabels[member.specialty]) : ""}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [members, search, t],
  );
  const tabCounts = useMemo<Record<MemberFilter, number>>(
    () => ({
      all: searchedMembers.length,
      pending: searchedMembers.filter((member) => member.membershipStatus === "pending").length,
      approved: searchedMembers.filter((member) => member.membershipStatus === "approved").length,
      blocked: searchedMembers.filter((member) => member.membershipStatus === "blocked").length,
      moderators: searchedMembers.filter((member) => member.role === "moderator" || member.role === "admin").length,
    }),
    [searchedMembers],
  );
  const visibleMembers = useMemo(
    () =>
      searchedMembers
        .filter((member) => {
          if (filter === "all") return true;
          if (filter === "moderators") return member.role === "moderator" || member.role === "admin";
          return member.membershipStatus === filter;
        })
        .sort((a, b) => a.name.localeCompare(b.name)),
    [filter, searchedMembers],
  );
  let emptyMessage = t("members.no_users_match_this_filter");
  const tabLabel = (status: MemberFilter) => {
    if (status === "all") return t("common.all");
    if (status === "moderators") return t("members.moderators");
    return t(statusLabels[status]);
  };
  if (counts.all === 0)
    emptyMessage = t("auth.no_registered_users_members_will_appear_after_their_first_google_sign_in");
  else if (filter === "pending") emptyMessage = t("auth.there_are_no_requests_awaiting_approval");
  return (
    <section className="members-list-section">
      <div className="toolbar members-toolbar sticky-list-controls">
        <Tabs
          className="member-filter-tabs"
          items={(["pending", "approved", "blocked", "moderators", "all"] as MemberFilter[])
            .filter((status) => status === "all" || status === filter || tabCounts[status] > 0)
            .map((status) => ({
              key: status,
              label: tabLabel(status),
              count: tabCounts[status],
              selected: filter === status,
              onSelect: () => onFilterChange(status),
            }))}
          label={t("members.filter_users_by_status")}
        />
        <div className="toolbar-actions member-toolbar-actions">
          <label className="search-field member-search">
            <SearchIcon size={15} />
            <input
              aria-label={t("members.search_users")}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={t("common.search_name_email_or_code")}
              value={search}
            />
          </label>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : visibleMembers.length === 0 ? (
        <p className="messages-empty">{emptyMessage}</p>
      ) : (
        <div className="member-card-grid">
          {visibleMembers.map((member) => (
            <MemberCard
              canChangeRole={canChangeRole}
              currentMemberEmail={currentMemberEmail}
              key={member.email}
              member={member}
              memberActivity={memberActivity}
              onDelete={onDelete}
              onEdit={onEdit}
              onRole={onRole}
              onStatus={onStatus}
            />
          ))}
        </div>
      )}
      {!simpleView && (
        <footer className="members-list-footer">
          {loading
            ? t("members.loading_users")
            : t("members.showing_visible_of_total_users", { visible: visibleMembers.length, total: counts.all })}
        </footer>
      )}
    </section>
  );
}
