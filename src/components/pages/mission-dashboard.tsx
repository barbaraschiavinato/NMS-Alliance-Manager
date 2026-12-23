"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, CloseIcon } from "@/components/shared/icons";
import { MissionMetrics } from "@/components/sections/mission-metrics";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { Hero, HeroAddButton } from "@/components/layout/hero";
import { MissionForm, type StationOwnerOption } from "@/components/modals/mission-form";
import { MissionTextForm } from "@/components/modals/mission-text-form";
import { MissionList, type MissionFilter } from "@/components/sections/mission-list";
import {
  canViewMission,
  coveredSpecialties,
  portalSearchMatches,
  sortMissionsByPriority,
  specialtyAlreadyCovered,
  type Mission,
  type MissionInput,
  type MissionTextUpdate,
  type MissionSpecialty,
} from "@/lib/missions/missions";
import type { AllianceMember, AllianceSettings } from "@/lib/members/access-store";
import { AdminPanel } from "@/components/modals/admin-panel";
import { MemberProfilePanel } from "@/components/modals/member-profile-panel";
import { PlanetCard } from "@/components/modals/planet-card";
import { isValidNmsFriendCode } from "@/lib/members/member-types";
import {
  applicableSystemStatuses,
  missionSystemStatusRoles,
  planetSystemStatusKey,
  systemProgressFloor,
  type MissionSystemStatus,
  editableSystemStatusRoles,
  parsePlanetSystemStatusAuthors,
  parseSystemStatusAuthors,
  type PlanetSystemStatusAuthors,
  type PlanetSystemStatuses,
} from "@/lib/planets/planet-system-status";
import { useLocale } from "@/components/providers/locale-provider";
import { useNavigationSearchState } from "@/components/shared/navigation-search-reset";
import { sortByCreatedAtDescending } from "@/lib/utils/created-at";
import { isSameSystem, type DetailOrigin, type SystemIdentity } from "@/lib/navigation/detail-links";
import { DetailSection, useDetailReturn } from "@/components/shared/detail-page";
import { stationsApiUrl } from "@/lib/stations/stations-api";

const missionTypeLabels: Record<Mission["targetSpecialty"], string> = {
  all: "Tutti",
  explorer_builder: "Esploratori e Costruttori",
  builder: "Costruttori",
  ranger: "Ranger",
  explorer: "Esploratori",
  other: "Altro",
};

async function fetchStationOwners(url: string): Promise<StationOwnerOption[]> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("Unable to load station owners.");
  const body: unknown = await response.json();
  if (!body || typeof body !== "object" || !("stations" in body) || !Array.isArray(body.stations)) {
    throw new Error("Unable to load station owners.");
  }
  return body.stations.flatMap((value): StationOwnerOption[] => {
    if (!value || typeof value !== "object") return [];
    const station = value as Record<string, unknown>;
    return station.orphaned !== true &&
      typeof station.portal === "string" &&
      typeof station.galaxy === "number" &&
      typeof station.ownerId === "string" &&
      typeof station.ownerName === "string"
      ? [{ portal: station.portal, galaxy: station.galaxy, ownerId: station.ownerId, ownerName: station.ownerName }]
      : [];
  });
}

function missionCounts(missions: Mission[]) {
  const waitingMissions = missions.filter((mission) => mission.status === "pending");
  const isAssigned = (mission: Mission) => Boolean(mission.assignedMemberId || mission.assignedTo.trim());
  return {
    all: missions.length,
    in_progress: missions.filter((mission) => mission.status === "in_progress").length,
    pending: waitingMissions.length,
    pending_assigned: waitingMissions.filter(isAssigned).length,
    pending_unassigned: waitingMissions.filter((mission) => !isAssigned(mission)).length,
    completed: missions.filter((mission) => mission.status === "completed").length,
    orphaned: missions.filter((mission) => mission.orphaned).length,
  };
}

export function MissionDashboard({
  currentMember,
  alliance: initialAlliance,
  initialSearch = "",
  sidebarOfflineCount,
  sidebarStationCount,
  sidebarUserCount,
  systemScope,
  onChanged,
  featuredMissionId,
  beforeAssociated,
  associatedFirst = false,
  returnHref = "/missions",
  refreshRevision = 0,
  detailOrigin,
  groups,
}: Readonly<{
  currentMember: AllianceMember;
  alliance: AllianceSettings;
  initialSearch?: string;
  sidebarStationCount: number;
  sidebarOfflineCount?: number;
  sidebarUserCount?: number;
  systemScope?: SystemIdentity;
  onChanged?: () => void;
  featuredMissionId?: string;
  beforeAssociated?: ReactNode;
  associatedFirst?: boolean;
  returnHref?: string;
  refreshRevision?: number;
  detailOrigin?: DetailOrigin;
  /** Renders only these blocks of cards, with all their actions and no page around them. */
  groups?: readonly Readonly<{
    title: string;
    empty: string;
    ids: readonly string[];
    /** Cards of the same block that the viewer cannot act on, shown after the others. */
    children?: ReactNode;
  }>[];
}>) {
  const embedded = Boolean(systemScope || groups);
  const router = useRouter();
  const returnDestination = useDetailReturn(returnHref);
  const { t, systemLabel } = useLocale();
  const [member, setMember] = useState(currentMember);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loadingMissions, setLoadingMissions] = useState(true);
  const [coveredMap, setCoveredMap] = useState<Record<string, string[]>>({});
  const [planetStatuses, setPlanetStatuses] = useState<PlanetSystemStatuses>({});
  const [planetStatusAuthors, setPlanetStatusAuthors] = useState<PlanetSystemStatusAuthors>({});
  const [filter, setFilter] = useState<MissionFilter>("all");
  const [search, setSearch] = useNavigationSearchState(initialSearch);
  const [dialogMission, setDialogMission] = useState<Mission | null>(null);
  const [dialogInitialValues, setDialogInitialValues] = useState<Partial<MissionInput> | undefined>();
  const [planetMission, setPlanetMission] = useState<Mission | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [members, setMembers] = useState<AllianceMember[]>([]);
  const [stationOwners, setStationOwners] = useState<StationOwnerOption[]>([]);
  const [stationOwnersLoaded, setStationOwnersLoaded] = useState(false);
  const [allStationOwners, setAllStationOwners] = useState<StationOwnerOption[] | null>(null);
  const [alliance, setAlliance] = useState(initialAlliance);
  const [adminOpen, setAdminOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const canManage = member.role === "moderator" || member.role === "admin";
  const tooltipAllianceName = systemScope ? initialAlliance.name : alliance.name;
  const [showAllMissions, setShowAllMissions] = useState(true);
  const profileComplete = Boolean(member.nmsName.trim() && isValidNmsFriendCode(member.nmsCode) && member.specialty);

  function loadCovered() {
    fetch("/api/missions/covered", { cache: "no-store" })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (response.ok && body && typeof body === "object" && "covered" in body)
          setCoveredMap(body.covered as Record<string, string[]>);
      })
      .catch(() => undefined);
  }

  const missionsUrl = featuredMissionId
    ? `/api/missions?${new URLSearchParams({
        detailMission: featuredMissionId,
        ...(systemScope ? { stationPortal: systemScope.portal, galaxy: String(systemScope.galaxy) } : {}),
      })}`
    : systemScope
      ? `/api/missions?${new URLSearchParams({ stationPortal: systemScope.portal, galaxy: String(systemScope.galaxy) })}`
      : "/api/missions";
  const stationsCacheOnly = detailOrigin === "farms" || detailOrigin === "pets" || detailOrigin === "leaderboard";
  const stationOwnersUrl = stationsApiUrl({ system: systemScope, cacheOnly: stationsCacheOnly });
  // The mission form can move a mission to any system: in a detail it needs every station, loaded only while it is open.
  const allStationOwnersUrl =
    systemScope && canManage && dialogOpen && !dialogInitialValues
      ? stationsApiUrl({ cacheOnly: stationsCacheOnly })
      : null;
  useEffect(() => {
    if (!allStationOwnersUrl) return;
    fetchStationOwners(allStationOwnersUrl)
      .then(setAllStationOwners)
      .catch(() => setAllStationOwners(null));
  }, [allStationOwnersUrl]);
  useEffect(() => {
    loadCovered();
    fetch(missionsUrl, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load missions.");
        setMissions((await response.json()) as Mission[]);
      })
      .catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Unable to load missions."))
      .finally(() => setLoadingMissions(false));
    fetch("/api/planet-status", { cache: "no-store" })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (!response.ok) throw new Error("Unable to read planet status.");
        if (
          !body ||
          typeof body !== "object" ||
          !("planets" in body) ||
          !body.planets ||
          typeof body.planets !== "object"
        ) {
          throw new Error("Invalid planet status data.");
        }
        setPlanetStatuses(body.planets as PlanetSystemStatuses);
        setPlanetStatusAuthors(parsePlanetSystemStatusAuthors("authors" in body ? body.authors : null));
      })
      .catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Unable to read planet status."));
    if (canManage) {
      fetch("/api/members", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error("Unable to load members.");
          setMembers((await response.json()) as AllianceMember[]);
        })
        .catch(() => setMembers([]));
      fetchStationOwners(stationOwnersUrl)
        .then((options) => {
          setStationOwners(options);
          setStationOwnersLoaded(true);
        })
        .catch(() => {
          setStationOwners([]);
        });
    }
  }, [canManage, missionsUrl, refreshRevision, stationOwnersUrl]);

  const permittedMissions = systemScope
    ? missions
    : canManage
      ? showAllMissions
        ? missions
        : missions.filter((mission) =>
            [mission.assignedMemberId, mission.stationOwnerMemberId].includes(member.publicId),
          )
      : missions.filter((mission) => canViewMission(mission, member));
  const availableMissions = systemScope
    ? permittedMissions.filter((mission) =>
        isSameSystem({ portal: mission.systemAddress, galaxy: mission.galaxy }, systemScope),
      )
    : permittedMissions;

  function updateMissions(update: (current: Mission[]) => Mission[]) {
    setMissions(update);
    onChanged?.();
  }

  const counts = useMemo(() => missionCounts(availableMissions), [availableMissions]);

  const searchedMissions = useMemo(() => {
    const searchText = search.trim().toLowerCase();
    if (!searchText) return availableMissions;
    return availableMissions.filter((mission) => {
      const searchableText = [
        mission.id,
        mission.title,
        mission.notes,
        mission.system,
        mission.assignedTo,
        mission.stationOwnerName,
        missionTypeLabels[mission.targetSpecialty],
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return searchableText.includes(searchText) || portalSearchMatches(mission.systemAddress, search);
    });
  }, [availableMissions, search]);
  const tabCounts = useMemo(() => missionCounts(searchedMissions), [searchedMissions]);

  const visibleMissions = useMemo(() => {
    if (systemScope) return sortMissionsByPriority(sortByCreatedAtDescending(availableMissions));
    const chronological = sortByCreatedAtDescending(
      searchedMissions.filter((mission) => {
        if (filter === "all") return true;
        if (filter === "orphaned") return Boolean(mission.orphaned);
        const isAssigned = Boolean(mission.assignedMemberId || mission.assignedTo.trim());
        if (filter === "pending_assigned") return mission.status === "pending" && isAssigned;
        if (filter === "pending_unassigned") return mission.status === "pending" && !isAssigned;
        return mission.status === filter;
      }),
    );
    const prioritized = sortMissionsByPriority(chronological);
    if (filter !== "all" || (canManage && !member.simpleView)) return prioritized;
    const rank = (mission: Mission) => {
      if (mission.status === "completed") return 3;
      if (mission.status === "in_progress") return 0;
      return mission.assignedMemberId || mission.assignedTo.trim() ? 1 : 2;
    };
    return prioritized
      .map((mission, index) => ({ mission, index }))
      .sort((first, second) => rank(first.mission) - rank(second.mission) || first.index - second.index)
      .map(({ mission }) => mission);
  }, [availableMissions, canManage, filter, member.simpleView, searchedMissions, systemScope]);

  async function saveMission(input: MissionInput, editing: Mission | null = dialogMission) {
    const response = await fetch(editing ? `/api/missions/${editing.id}` : "/api/missions", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Unable to save the mission.");
    if (editing) {
      const saved = body as Mission;
      updateMissions((current) => current.map((mission) => (mission.id === saved.id ? saved : mission)));
      setNotice("Mission updated.");
      return;
    }

    const created = body as Mission[];
    updateMissions((current) => [...created.filter((item) => canManage || canViewMission(item, member)), ...current]);
    loadCovered();
    setNotice(
      created.length === 3
        ? "Created 3 missions: one each for Builders, Rangers, and Explorers."
        : "Mission added to the log.",
    );
  }

  async function saveMissionTexts(id: string, input: MissionTextUpdate) {
    const response = await fetch(`/api/missions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Unable to save the mission.");
    const saved = body as Mission;
    updateMissions((current) => current.map((mission) => (mission.id === saved.id ? saved : mission)));
    setNotice("Mission updated.");
  }

  async function deleteMission(id: string) {
    const response = await fetch(`/api/missions/${id}`, { method: "DELETE" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Deletion failed.");
    updateMissions((current) => current.filter((mission) => mission.id !== id));
    if (id === featuredMissionId) router.replace(returnDestination);
    setNotice("Mission deleted.");
  }

  async function claimMission(mission: Mission) {
    const response = await fetch(`/api/missions/${mission.id}/claim`, { method: "POST" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Unable to claim the mission.");
    const claimed = body as Mission;
    updateMissions((current) => current.map((item) => (item.id === claimed.id ? claimed : item)));
    setNotice("Mission claimed.");
  }

  async function leaveMission(mission: Mission) {
    if (!window.confirm(t("missions.leave_mission_confirm", { title: mission.title }))) return;
    const response = await fetch(`/api/missions/${mission.id}/claim`, { method: "DELETE" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Unable to leave the mission.");
    const released = body as Mission;
    // Once given back, an orphaned mission is hidden from the former assignee (staff never see this button).
    updateMissions((current) => current.filter((item) => item.id !== released.id));
    setNotice("Mission left.");
  }

  async function completeMission(mission: Mission) {
    const response = await fetch(`/api/missions/${mission.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "completed", progress: mission.progress }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Unable to complete the mission.");
    updateMissions((current) => current.map((item) => (item.id === mission.id ? (body as Mission) : item)));
    setNotice("Mission completed.");
  }

  async function startMission(mission: Mission) {
    const response = await fetch(`/api/missions/${mission.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "in_progress", progress: mission.progress }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Unable to start the mission.");
    updateMissions((current) => current.map((item) => (item.id === mission.id ? (body as Mission) : item)));
    setNotice("Mission started.");
  }

  async function reopenMission(mission: Mission) {
    const response = await fetch(`/api/missions/${mission.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "in_progress", progress: Math.min(mission.progress, 99) }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Unable to reopen the mission.");
    updateMissions((current) => current.map((item) => (item.id === mission.id ? (body as Mission) : item)));
    setNotice("Mission reopened.");
  }

  async function updateMissionProgress(mission: Mission, progress: number) {
    const status = progress === 100 ? "completed" : "in_progress";
    const response = await fetch(`/api/missions/${mission.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, progress }),
    });
    const body: unknown = await response.json();
    if (!response.ok || !body || typeof body !== "object" || !("id" in body) || body.id !== mission.id) {
      const message = body && typeof body === "object" && "error" in body ? body.error : null;
      throw new Error(typeof message === "string" ? message : t("errors.update_failed"));
    }
    updateMissions((current) => current.map((item) => (item.id === mission.id ? (body as Mission) : item)));
  }

  async function togglePlanetSystemStatus(mission: Mission, status: MissionSystemStatus, checked: boolean) {
    const key = planetSystemStatusKey(mission.systemAddress, mission.galaxy);
    const currentStatuses = planetStatuses[key] ?? [];
    const nextStatuses = checked
      ? [...currentStatuses, status]
      : currentStatuses.filter((selected) => selected !== status);
    const response = await fetch("/api/planet-status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portal: mission.systemAddress, galaxy: mission.galaxy, systemStatuses: nextStatuses }),
    });
    const body: unknown = await response.json();
    if (!response.ok) {
      const message = body && typeof body === "object" && "error" in body ? body.error : null;
      throw new Error(typeof message === "string" ? message : "Unable to update planet status.");
    }
    const savedStatuses = body && typeof body === "object" && "systemStatuses" in body ? body.systemStatuses : null;
    if (!Array.isArray(savedStatuses)) throw new Error("Invalid planet status response.");
    setPlanetStatuses((current) => ({ ...current, [key]: savedStatuses }));
    const savedAuthors = parseSystemStatusAuthors(
      body && typeof body === "object" && "systemStatusAuthors" in body ? body.systemStatusAuthors : null,
    );
    setPlanetStatusAuthors((current) => ({ ...current, [key]: savedAuthors }));
    onChanged?.();
    if (!canManage && mission.assignedMemberId === member.publicId && mission.status === "in_progress") {
      const floor = systemProgressFloor(savedStatuses, member.specialty ?? "");
      const progress = checked ? Math.max(mission.progress, floor) : floor;
      if (progress !== mission.progress) await updateMissionProgress(mission, progress);
    }
  }

  function requestedSpecialty(mission: Mission): MissionSpecialty | null {
    if (!canManage && (mission.assignedMemberId !== member.publicId || mission.status !== "completed")) return null;
    const statuses = planetStatuses[planetSystemStatusKey(mission.systemAddress, mission.galaxy)] ?? [];
    const done = (role: "explorer" | "builder") =>
      applicableSystemStatuses(statuses)
        .filter((status) => status !== "data_error" && missionSystemStatusRoles[status] === role)
        .every((status) => statuses.includes(status));
    const explorersDone = done("explorer");
    const buildersDone = done("builder");
    const target: MissionSpecialty | null =
      explorersDone && buildersDone ? "ranger" : explorersDone ? "builder" : buildersDone ? "explorer" : null;
    if (!target || mission.targetSpecialty === target) return null;
    if (specialtyAlreadyCovered(target, missions, mission.systemAddress, mission.galaxy)) return null;
    if (
      coveredSpecialties(target).some((item) =>
        (coveredMap[`${mission.galaxy}:${mission.systemAddress.toUpperCase()}`] ?? []).includes(item),
      )
    )
      return null;
    const targetDone = applicableSystemStatuses(statuses)
      .filter((status) => status !== "data_error" && missionSystemStatusRoles[status] === target)
      .every((status) => statuses.includes(status));
    if (targetDone) return null;
    return target;
  }

  function createRangerMission(mission: Mission) {
    const target = requestedSpecialty(mission);
    if (!target) return;
    if (!canManage) {
      void saveMission(
        {
          title: mission.title,
          description: "",
          notes: "",
          system: mission.system,
          systemAddress: mission.systemAddress,
          galaxy: mission.galaxy,
          systemVerified: mission.systemVerified,
          systemLabelFromAlmanac: mission.systemLabelFromAlmanac,
          stationOwnerMemberId: mission.stationOwnerMemberId,
          stationOwnerName: mission.stationOwnerName,
          assignedTo: "",
          targetSpecialty: target,
          dueDate: new Date().toISOString().slice(0, 10),
          status: "pending",
          priority: "normal",
          progress: 0,
        },
        null,
      ).catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Unable to save the mission."));
      return;
    }
    setDialogInitialValues({
      title: mission.title,
      system: mission.system,
      systemAddress: mission.systemAddress,
      galaxy: mission.galaxy,
      systemVerified: mission.systemVerified,
      systemLabelFromAlmanac: mission.systemLabelFromAlmanac,
      stationOwnerMemberId: mission.stationOwnerMemberId,
      stationOwnerName: mission.stationOwnerName,
      targetSpecialty: target,
      status: "pending",
    });
    openMission(null, true);
  }

  function openMission(mission: Mission | null, keepInitialValues = false) {
    if (!keepInitialValues) setDialogInitialValues(undefined);
    setDialogMission(mission);
    setDialogOpen(true);
  }

  function renderMissionList(listMissions: Mission[], featured = false) {
    return (
      <MissionList
        allianceName={tooltipAllianceName}
        compact={embedded}
        fullWidth={featured}
        detailMissionId={featuredMissionId}
        detailOrigin={detailOrigin ?? (systemScope && !featuredMissionId ? "stations" : "missions")}
        assigneeActionsOnly={Boolean(systemScope)}
        counts={tabCounts}
        filter={filter}
        missions={listMissions}
        currentMember={member}
        canManage={canManage}
        members={members}
        stationOwners={stationOwners}
        stationOwnersLoaded={stationOwnersLoaded}
        planetStatuses={planetStatuses}
        planetStatusAuthors={planetStatusAuthors}
        requestedSpecialty={requestedSpecialty}
        onCreateRangerMission={createRangerMission}
        onClaim={(mission) =>
          void claimMission(mission).catch((error: unknown) =>
            setNotice(error instanceof Error ? error.message : t("errors.request_failed")),
          )
        }
        onComplete={(mission) =>
          void completeMission(mission).catch((error: unknown) =>
            setNotice(error instanceof Error ? error.message : t("errors.request_failed")),
          )
        }
        onStart={(mission) =>
          void startMission(mission).catch((error: unknown) =>
            setNotice(error instanceof Error ? error.message : t("errors.request_failed")),
          )
        }
        onLeave={(mission) =>
          void leaveMission(mission).catch((error: unknown) =>
            setNotice(error instanceof Error ? error.message : t("errors.request_failed")),
          )
        }
        onReopen={(mission) =>
          void reopenMission(mission).catch((error: unknown) =>
            setNotice(error instanceof Error ? error.message : t("errors.request_failed")),
          )
        }
        onUpdateProgress={async (mission, progress) => {
          try {
            await updateMissionProgress(mission, progress);
          } catch (error: unknown) {
            setNotice(error instanceof Error ? error.message : t("errors.request_failed"));
            throw error;
          }
        }}
        onToggleSystemStatus={(mission, status, checked) =>
          void togglePlanetSystemStatus(mission, status, checked).catch((error: unknown) =>
            setNotice(error instanceof Error ? error.message : t("errors.request_failed")),
          )
        }
        onEdit={(mission) => openMission(mission)}
        onDeleteMission={(mission) => {
          if (!window.confirm(t("common.delete_title", { title: mission.title }))) return;
          void deleteMission(mission.id).catch((error: unknown) =>
            setNotice(error instanceof Error ? error.message : t("errors.deletion_failed")),
          );
        }}
        onOpenPlanet={setPlanetMission}
        onFilterChange={setFilter}
        onSearchChange={setSearch}
        onScopeChange={canManage ? setShowAllMissions : undefined}
        showAll={showAllMissions}
        search={search}
        searchInput={searchInput}
        loading={loadingMissions}
      />
    );
  }

  const Container = embedded ? "div" : "main";

  function renderGroup(group: NonNullable<typeof groups>[number]) {
    const grouped = sortMissionsByPriority(
      sortByCreatedAtDescending(availableMissions.filter((mission) => group.ids.includes(mission.id))),
    );
    return (
      <DetailSection key={group.title} title={group.title}>
        {!loadingMissions && grouped.length === 0
          ? !group.children && <p className="messages-empty">{t(group.empty)}</p>
          : renderMissionList(grouped)}
        {group.children}
      </DetailSection>
    );
  }
  return (
    <Container
      className={
        embedded ? undefined : `app-shell${member.pulseEffectsEnabled === false ? " pulse-effects-disabled" : ""}`
      }
    >
      {!embedded && (
        <Sidebar
          activeSection="missioni"
          currentMember={member}
          missionCount={missions.length}
          settings={alliance}
          stationCount={sidebarStationCount}
          offlineCount={sidebarOfflineCount}
          userCount={sidebarUserCount}
        />
      )}
      {featuredMissionId && !associatedFirst && (
        <DetailSection title="details.mission">
          {renderMissionList(
            visibleMissions.filter((mission) => mission.id === featuredMissionId),
            true,
          )}
        </DetailSection>
      )}
      {!associatedFirst && beforeAssociated}
      {groups ? (
        groups.map(renderGroup)
      ) : (
        <DetailSection title={systemScope && availableMissions.length > 0 ? "details.associated_missions" : undefined}>
          {(!systemScope || availableMissions.length > 0) && (
            <section className={systemScope ? undefined : "main-panel"} id="missioni">
              {!systemScope && (
                <>
                  <Header
                    currentMember={member}
                    onAdminOpen={() => setAdminOpen(true)}
                    onProfileOpen={() => setProfileOpen(true)}
                    onProfileSaved={(profile) => setMember((current) => ({ ...current, ...profile }))}
                    settings={alliance}
                  />
                  <Hero
                    settings={alliance}
                    subtitle="Coordinate the next frontier, one expedition at a time."
                    title="Mission log"
                  >
                    {canManage && <HeroAddButton label="New mission" onClick={() => openMission(null)} />}
                  </Hero>
                  {!member.simpleView && <MissionMetrics counts={counts} missions={availableMissions} />}
                </>
              )}
              <div className={systemScope ? undefined : "content-wrap"}>
                {!profileComplete && (
                  <section className="profile-required-banner">
                    <span>
                      <strong>{t("profile.complete_your_nms_profile")}</strong>
                      <small>
                        {t(
                          "profile.enter_your_in_game_name_friend_code_platforms_and_specialty_to_claim_or_be_assigned_missions",
                        )}
                      </small>
                    </span>
                    <button className="claim-button" onClick={() => setProfileOpen(true)} type="button">
                      {t("profile.complete_profile")}
                    </button>
                  </section>
                )}
                {renderMissionList(visibleMissions)}
              </div>
            </section>
          )}
        </DetailSection>
      )}
      {associatedFirst && beforeAssociated}
      {notice && (
        <output className="toast" aria-live="polite">
          <CheckIcon size={15} />
          {t(notice)}
          <button aria-label={t("common.close_notification")} onClick={() => setNotice("")} type="button">
            <CloseIcon size={14} />
          </button>
        </output>
      )}
      {dialogOpen && dialogMission && !canManage && (
        <MissionTextForm
          mission={dialogMission}
          onClose={() => setDialogOpen(false)}
          onSave={(input) => saveMissionTexts(dialogMission.id, input)}
        />
      )}
      {dialogOpen && (canManage || !dialogMission) && (
        <MissionForm
          allianceName={tooltipAllianceName}
          existingMissions={missions}
          hideAddress={Boolean(dialogInitialValues)}
          minimal={Boolean(dialogInitialValues)}
          initialValues={dialogInitialValues}
          simplified={Boolean(dialogInitialValues) && member.simpleView === true}
          simplifiedStatusRole="ranger"
          currentMemberId={member.publicId}
          lockAuthoredStatuses={editableSystemStatusRoles(member) !== null}
          members={members}
          mission={dialogMission}
          onClose={() => setDialogOpen(false)}
          onDelete={deleteMission}
          onSave={saveMission}
          onSystemStatusesSaved={(portal, galaxy, statuses, authors) => {
            setPlanetStatuses((current) => ({
              ...current,
              [planetSystemStatusKey(portal, galaxy)]: statuses,
            }));
            setPlanetStatusAuthors((current) => ({ ...current, [planetSystemStatusKey(portal, galaxy)]: authors }));
          }}
          stationOwners={(systemScope && allStationOwners) || stationOwners}
        />
      )}
      {planetMission && (
        <PlanetCard
          contextLabel={systemLabel(planetMission)}
          missionDescription={planetMission.description}
          galaxy={planetMission.galaxy}
          key={planetMission.id}
          onClose={() => setPlanetMission(null)}
          portal={planetMission.systemAddress}
          title={planetMission.title}
        />
      )}
      {adminOpen && <AdminPanel onClose={() => setAdminOpen(false)} onSaved={setAlliance} />}
      {profileOpen && (
        <MemberProfilePanel
          member={member}
          onClose={() => setProfileOpen(false)}
          onSaved={(profile) => setMember((current) => ({ ...current, ...profile }))}
        />
      )}
    </Container>
  );
}
