// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemberWeekPage } from "@/components/pages/member-week-page";
import type { Mission } from "@/lib/missions/missions";
import { defaultAlliance, makeMember } from "../helpers/members";
import { makeMission, mockFetch, renderPage, router, t } from "./helpers";

vi.mock("next/navigation", async () => (await import("./helpers")).nextNavigationModule);
vi.mock("next/image", async () => (await import("./helpers")).nextImageModule);
vi.mock("next/link", async () => (await import("./helpers")).nextLinkModule);
vi.mock("next-auth/react", async () => (await import("./helpers")).nextAuthReactModule);

afterEach(() => vi.unstubAllGlobals());

const me = makeMember({ publicId: "me", specialty: "builder" });
const shared = {
  alliance: defaultAlliance,
  currentMember: me,
  week: { start: "2026-12-20T00:00:00.000Z", current: true },
  planetStatuses: {},
  planetStatusAuthors: {},
  renderedAt: 0,
  missionCount: 0,
  stationCount: 0,
};
const card = (mission: Mission, canOpenDetail: boolean) => ({ mission, planet: null, canOpenDetail });

describe("MemberWeekPage", () => {
  it.each([false, true])("shows read-only mission cards (simple view %s)", (simpleView) => {
    const { fetchMock } = mockFetch({});
    const own = { assignedMemberId: "me", assignedTo: "Me", notes: "" };
    renderPage(
      <MemberWeekPage
        {...shared}
        completedMissions={[card(makeMission({ id: "a", title: "Done one", status: "completed", ...own }), true)]}
        currentMember={{ ...me, simpleView }}
        openMissions={[card(makeMission({ id: "b", title: "Running one", status: "in_progress", ...own }), false)]}
        subject={{ name: "Pilot", specialty: "builder" }}
      />,
    );
    const done = screen.getByRole("region", { name: t("leaderboard.completed_missions") });
    expect(within(done).getByRole("link", { name: "Done one" })).toHaveAttribute(
      "href",
      expect.stringContaining("from=leaderboard"),
    );
    const running = screen.getByRole("region", { name: t("leaderboard.open_missions") });
    expect(within(running).getByText("Running one")).toBeInTheDocument();
    expect(within(running).queryByRole("link")).toBeNull();
    // No claim, completion, task or progress controls, even on the viewer's own missions.
    expect(within(running).queryByRole("checkbox")).toBeNull();
    expect(within(running).queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("button", { name: t("missions.complete_mission") })).toBeNull();
    expect(screen.queryByRole("button", { name: t("missions.reopen_mission") })).toBeNull();
    // Cards are prepared by the server: no mission, planet or Almanac request leaves the page.
    expect(fetchMock.mock.calls.filter(([url]) => String(url).includes("/api/missions"))).toEqual([]);
    expect(screen.getByRole("link", { name: t("details.back_to_leaderboard") })).toHaveAttribute(
      "href",
      "/leaderboard?week=2026-12-20",
    );
  });

  it.each([false, true])("shows read-only station cards (simple view %s)", (simpleView) => {
    mockFetch({});
    renderPage(
      <MemberWeekPage
        {...shared}
        completedStations={[]}
        currentMember={{ ...me, simpleView }}
        openStations={[
          {
            canOpenDetail: false,
            station: {
              portal: "1234567890A1",
              galaxy: 0,
              ownerId: "me",
              ownerName: "Me",
              name: "Home base",
              planet: null,
              hasMissions: false,
              canOpenOwnSpecialtyMission: false,
              hasAssignedMission: false,
              missionStatus: "none",
              availableSpecialties: [],
            },
          },
        ]}
        subject={{ name: "Pilot", specialty: "ranger" }}
      />,
    );
    expect(screen.getByText(t("leaderboard.no_completed_stations"))).toBeInTheDocument();
    const running = screen.getByRole("region", { name: t("leaderboard.open_stations") });
    expect(within(running).getAllByText("Home base").length).toBeGreaterThan(0);
    expect(within(running).queryByRole("link")).toBeNull();
    expect(within(running).queryByRole("checkbox")).toBeNull();
    // Only the owner's profile stays clickable: no edit, delete, mission or map actions.
    expect(within(running).getAllByRole("button")).toHaveLength(1);
  });

  it("gives moderators the mission actions, on this week's missions only", async () => {
    const mine = { assignedMemberId: "me", assignedTo: "Me" };
    const done = makeMission({ id: "a", title: "Done one", status: "completed", ...mine });
    mockFetch({
      "/api/missions": [done, makeMission({ id: "z", title: "Unrelated" })],
      "/api/planet-status": { planets: {}, authors: {} },
      "/api/members": [],
      "/api/stations": { stations: [] },
    });
    renderPage(
      <MemberWeekPage
        {...shared}
        completedMissions={[card(done, true)]}
        currentMember={{ ...me, role: "moderator", simpleView: false }}
        openMissions={[]}
        subject={{ name: "Pilot", specialty: "builder" }}
      />,
    );
    expect(await screen.findByRole("button", { name: `${t("common.delete")} Done one` })).toBeInTheDocument();
    expect(screen.queryByText("Unrelated")).toBeNull();
    expect(screen.getByText(t("leaderboard.no_open_missions"))).toBeInTheDocument();
  });

  it("gives moderators the station actions", async () => {
    const station = { portal: "1234567890A1", galaxy: 0, ownerId: "me", ownerName: "Me", name: "Home base" };
    mockFetch({
      "/api/stations": { stations: [station, { ...station, portal: "1234567890B2", name: "Elsewhere" }] },
      "/api/planet-status": { planets: {}, authors: {} },
      "/api/members": [],
    });
    renderPage(
      <MemberWeekPage
        {...shared}
        completedStations={[]}
        currentMember={{ ...me, role: "admin", simpleView: false }}
        openStations={[
          {
            canOpenDetail: true,
            station: {
              ...station,
              planet: null,
              hasMissions: false,
              canOpenOwnSpecialtyMission: false,
              hasAssignedMission: false,
              missionStatus: "none",
              availableSpecialties: [],
            },
          },
        ]}
        subject={{ name: "Pilot", specialty: "ranger" }}
      />,
    );
    expect(
      await screen.findByRole("button", { name: t("stations.edit_station_portal", { portal: station.portal }) }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Elsewhere")).toBeNull();
  });

  it("keeps the actions on the viewer's own week, leaving unlisted missions read-only", async () => {
    const mine = { assignedMemberId: "me", assignedTo: "Me" };
    const running = makeMission({
      id: "a",
      title: "Running one",
      status: "in_progress",
      targetSpecialty: "builder",
      ...mine,
    });
    const other = makeMission({ id: "b", title: "Odd job", status: "in_progress", targetSpecialty: "other", ...mine });
    mockFetch({ "/api/missions": [running], "/api/planet-status": { planets: {}, authors: {} } });
    renderPage(
      <MemberWeekPage
        {...shared}
        completedMissions={[]}
        openMissions={[card(running, true), card(other, true)]}
        subject={{ name: "Me", specialty: "builder", isViewer: true }}
      />,
    );
    expect(await screen.findByRole("button", { name: t("missions.complete_mission") })).toBeInTheDocument();
    expect(screen.getByText("Odd job")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: t("missions.complete_mission") })).toHaveLength(1);
  });

  it("opens profiles, alliance settings and the own profile", async () => {
    const admin = makeMember({ publicId: "admin", role: "admin", simpleView: false });
    mockFetch({
      "/api/alliance": defaultAlliance,
      "PATCH /api/alliance": { ...defaultAlliance, name: "Renamed Alliance" },
      "PATCH /api/profile": { ...admin, nmsName: "Captain" },
    });
    const { user } = renderPage(
      <MemberWeekPage {...shared} currentMember={admin} subject={{ name: "Pilot", specialty: "builder" }} />,
    );
    await user.click(screen.getByRole("button", { name: t("admin.alliance_settings") }));
    const settings = screen.getByRole("dialog", { name: t("admin.alliance") });
    await waitFor(() =>
      expect(within(settings).getByRole("textbox", { name: t("admin.alliance_name") })).toHaveValue("Test Alliance"),
    );
    await user.click(within(settings).getByRole("button", { name: t("admin.save_settings") }));
    await waitFor(() => expect(screen.getAllByText("Renamed Alliance").length).toBeGreaterThan(0));
    await user.click(within(settings).getByRole("button", { name: t("common.close") }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const openProfile = async () => {
      await user.click(screen.getByRole("button", { name: t("profile.my_profile") }));
      return screen.getByRole("dialog", { name: t("profile.my_nms_profile") });
    };
    await user.click(within(await openProfile()).getAllByRole("button", { name: t("common.close") })[0]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(within(await openProfile()).getByRole("button", { name: t("profile.save_profile") }));
    await waitFor(() =>
      expect(screen.getByRole("img", { name: `Captain · ${t("admin.administrator")}` })).toBeInTheDocument(),
    );
  });

  it("opens a member's profile from the read-only cards", async () => {
    mockFetch({});
    const mine = { assignedMemberId: "p1", assignedTo: "Assignee" };
    const { user } = renderPage(
      <MemberWeekPage
        {...shared}
        completedMissions={[card(makeMission({ id: "a", status: "completed", ...mine }), true)]}
        completedStations={[
          {
            canOpenDetail: true,
            station: {
              portal: "1234567890A1",
              galaxy: 0,
              ownerId: "p2",
              ownerName: "Owner",
              planet: null,
              hasMissions: false,
              canOpenOwnSpecialtyMission: false,
              hasAssignedMission: false,
              missionStatus: "none",
              availableSpecialties: [],
            },
          },
        ]}
        subject={{ name: "Pilot", specialty: "builder" }}
      />,
    );
    for (const name of ["Assignee", "Owner"]) {
      await user.click(screen.getByRole("button", { name }));
      const dialog = screen.getByRole("dialog", { name: t("profile.nms_profile") });
      await user.click(within(dialog).getByRole("button", { name: t("common.close") }));
    }
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks the server for the blocks again after an action", async () => {
    const mine = { assignedMemberId: "me", assignedTo: "Me" };
    const done = makeMission({
      id: "a",
      title: "Done one",
      status: "completed",
      targetSpecialty: "builder",
      ...mine,
    });
    mockFetch({
      "/api/missions": [done],
      "/api/planet-status": { planets: {}, authors: {} },
      "PATCH /api/missions/a": { ...done, status: "in_progress" },
    });
    const { user } = renderPage(
      <MemberWeekPage
        {...shared}
        completedMissions={[card(done, true)]}
        subject={{ name: "Me", specialty: "builder", isViewer: true }}
      />,
    );
    await user.click(await screen.findByRole("button", { name: t("missions.reopen_mission") }));
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
  });

  it.each([false, true])("links read-only stations the viewer may open (simple view %s)", (simpleView) => {
    mockFetch({});
    const { container } = renderPage(
      <MemberWeekPage
        {...shared}
        completedMissions={[]}
        completedStations={[
          {
            canOpenDetail: true,
            station: {
              portal: "1234567890A1",
              galaxy: 0,
              ownerId: "p2",
              planet: { galaxy: 0, response: { lines: { headline: { word: "Verdant" } } } },
              hasMissions: true,
              specialtyMissionId: "a",
              canOpenOwnSpecialtyMission: true,
              hasAssignedMission: false,
              missionStatus: "none",
              availableSpecialties: [],
            },
          },
        ]}
        currentMember={{ ...me, simpleView, pulseEffectsEnabled: false }}
        openMissions={[card(makeMission({ id: "b", title: "Unclaimed" }), false)]}
        subject={{ name: "Pilot", specialty: "builder" }}
      />,
    );
    expect(container.querySelector(".app-shell")).toHaveClass("pulse-effects-disabled");
    expect(screen.getByText(t("leaderboard.no_completed_missions"))).toBeInTheDocument();
    const done = screen.getByRole("region", { name: t("leaderboard.completed_stations") });
    expect(within(done).getByRole("link")).toHaveAttribute("href", expect.stringContaining("from=leaderboard"));
    // The planet name is plain text: the planet dialog belongs to the Stations page.
    expect(within(done).queryByRole("button", { name: new RegExp(t("common.open_details_for")) })).toBeNull();
  });

  it("moves a station to the other block once its last task is checked", async () => {
    // It has a mission this Ranger cannot open: the card offers no link to it.
    const station = {
      portal: "1234567890A1",
      galaxy: 0,
      ownerId: "me",
      ownerName: "Me",
      note: "Dock here",
      hasMissions: true,
      specialtyMissionId: "x",
    };
    mockFetch({
      "/api/stations": { stations: [station] },
      "GET /api/planet-status": { planets: {}, authors: {} },
      "PATCH /api/planet-status": { systemStatuses: ["station_claimed"], systemStatusAuthors: {} },
    });
    const { user } = renderPage(
      <MemberWeekPage
        {...shared}
        currentMember={{ ...me, specialty: "ranger" }}
        openStations={[
          {
            canOpenDetail: true,
            station: {
              ...station,
              planet: null,
              hasMissions: true,
              canOpenOwnSpecialtyMission: false,
              hasAssignedMission: false,
              missionStatus: "none",
              availableSpecialties: [],
            },
          },
        ]}
        subject={{ name: "Me", specialty: "ranger", isViewer: true }}
      />,
    );
    expect(await screen.findByRole("button", { name: /note/i })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: t("planet.open_missions_for_planet_portal", { portal: station.portal }) }),
    ).toBeNull();
    await user.click(await screen.findByRole("button", { name: /note/i }));
    expect(screen.getByText("Dock here")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: t("common.close") }));
    router.refresh.mockClear();
    await user.click((await screen.findAllByRole("checkbox"))[0]);
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
  });

  it.each([false, true])("lets everyone read mission and station notes (simple view %s)", async (simpleView) => {
    mockFetch({});
    const { user } = renderPage(
      <MemberWeekPage
        {...shared}
        completedMissions={[card(makeMission({ id: "a", status: "completed", notes: "Mind the sentinels" }), false)]}
        completedStations={[
          {
            canOpenDetail: false,
            station: {
              portal: "1234567890A1",
              galaxy: 0,
              ownerId: "p2",
              note: "Dock on the left",
              planet: null,
              hasMissions: false,
              canOpenOwnSpecialtyMission: false,
              hasAssignedMission: false,
              missionStatus: "none",
              availableSpecialties: [],
            },
          },
        ]}
        currentMember={{ ...me, simpleView }}
        subject={{ name: "Pilot", specialty: "builder" }}
      />,
    );
    for (const [block, title, text] of [
      ["completed_missions", "missions.mission_notes", "Mind the sentinels"],
      ["completed_stations", "stations.station_notes", "Dock on the left"],
    ]) {
      const region = screen.getByRole("region", { name: t(`leaderboard.${block}`) });
      await user.click(within(region).getByRole("button", { name: /note/i }));
      const dialog = screen.getByRole("dialog", { name: t(title) });
      expect(within(dialog).getByText(text)).toBeInTheDocument();
      await user.click(within(dialog).getByRole("button", { name: t("common.close") }));
    }
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
