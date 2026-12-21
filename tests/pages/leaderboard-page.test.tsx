// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { entryLimit, LeaderboardPage, type LeaderboardBoard } from "@/components/pages/leaderboard-page";
import { defaultAlliance, makeMember } from "../helpers/members";
import { mockFetch, renderPage, t } from "./helpers";

vi.mock("next/navigation", async () => (await import("./helpers")).nextNavigationModule);
vi.mock("next/image", async () => (await import("./helpers")).nextImageModule);
vi.mock("next/link", async () => (await import("./helpers")).nextLinkModule);
vi.mock("next-auth/react", async () => (await import("./helpers")).nextAuthReactModule);

const me = makeMember({ publicId: "me", nmsName: "Me" });

function entry(index: number, specialty = "explorer") {
  return {
    publicId: index === 0 ? "me" : `p${index}`,
    name: `Pilot ${index}`,
    image: index === 1 ? "/avatar.png" : "",
    specialty,
    count: 20 - index,
  };
}

const boards: LeaderboardBoard[] = [
  {
    id: "alliance_stats",
    title: "leaderboard.board_alliance",
    empty: "",
    entries: [],
    stats: [{ label: "leaderboard.stat_stations", value: 7 }],
  },
  {
    id: "stations",
    title: "leaderboard.board_stations",
    empty: "leaderboard.empty_stations",
    entries: Array.from({ length: 12 }, (_, index) => entry(index)),
  },
  { id: "missions", title: "leaderboard.board_missions", empty: "leaderboard.empty_missions", entries: [] },
  {
    id: "ranger_tasks",
    title: "common.ranger",
    empty: "leaderboard.empty_task",
    role: "ranger",
    entries: [],
    sections: [
      {
        id: "station_claimed",
        title: "system.station_claimed",
        entries: [entry(1, "ranger"), entry(2, "builder"), entry(3, ""), entry(4, "ranger")],
      },
      { id: "renamed", title: "system.renamed", entries: [] },
    ],
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LeaderboardPage", () => {
  it("shows the farm board with its accent and honours disabled pulse effects", () => {
    mockFetch({});
    const { container } = renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={[
          {
            id: "farms",
            title: "leaderboard.board_farms",
            empty: "leaderboard.empty_farms",
            accent: "farms",
            entries: [entry(0)],
          },
        ]}
        currentMember={{ ...me, pulseEffectsEnabled: false }}
        missionCount={0}
        stationCount={0}
      />,
    );
    expect(container.querySelector(".app-shell")).toHaveClass("pulse-effects-disabled");
    const board = screen.getByRole("heading", { name: t("leaderboard.board_farms") }).closest("section")!;
    expect(board).toHaveClass("leaderboard-widget-farms");
    expect(board.querySelector("h3 svg")).not.toBeNull();
  });

  it("shows the pet board with its accent and icon", () => {
    mockFetch({});
    renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={[
          {
            id: "pets",
            title: "leaderboard.board_pets",
            empty: "leaderboard.empty_pets",
            accent: "pets",
            entries: [],
          },
        ]}
        currentMember={me}
        missionCount={0}
        stationCount={0}
      />,
    );
    const board = screen.getByRole("heading", { name: t("leaderboard.board_pets") }).closest("section")!;
    expect(board).toHaveClass("leaderboard-widget-pets");
    expect(board.querySelector("h3 svg")).toHaveClass("lucide-paw-print");
    expect(within(board).getByText(t("leaderboard.empty_pets"))).toBeInTheDocument();
  });

  it("renders stats, top ten lists, role widgets and empty boards", () => {
    mockFetch({});
    renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={boards}
        currentMember={me}
        missionCount={0}
        stationCount={0}
      />,
    );

    const stats = screen.getByRole("heading", { name: t("leaderboard.board_alliance") }).closest("section")!;
    expect(within(stats).getByText(t("leaderboard.stat_stations")).nextSibling).toHaveTextContent("7");

    const stations = screen.getByRole("heading", { name: t("leaderboard.board_stations") }).closest("section")!;
    const rows = within(stations).getAllByRole("listitem");
    expect(rows).toHaveLength(10);
    expect(rows[0]).toHaveClass("leaderboard-row-me");
    expect(within(rows[1]).getByText("Pilot 1")).toBeInTheDocument();

    const missions = screen.getByRole("heading", { name: t("leaderboard.board_missions") }).closest("section")!;
    expect(within(missions).getByText(t("leaderboard.empty_missions"))).toBeInTheDocument();

    const ranger = screen.getByRole("heading", { name: t("common.ranger"), level: 3 }).closest("section")!;
    expect(within(ranger).getAllByRole("listitem")).toHaveLength(4);
    expect(within(ranger).getByRole("heading", { name: t("system.station_claimed") })).toBeInTheDocument();
    expect(within(ranger).getByText(t("leaderboard.empty_task"))).toBeInTheDocument();
    expect(within(ranger).getAllByRole("img", { name: t("common.ranger") }).length).toBeGreaterThan(0);
  });

  it("shows every entry of a board that lists everyone", () => {
    mockFetch({});
    const board: LeaderboardBoard = {
      id: "missions_week",
      title: "leaderboard.board_missions_week",
      empty: "leaderboard.empty_missions",
      accent: "missions",
      showAll: true,
      entries: Array.from({ length: 15 }, (_, index) => entry(index)),
    };
    expect(entryLimit(board)).toBe(Infinity);
    renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={[board]}
        currentMember={me}
        missionCount={0}
        stationCount={0}
      />,
    );
    const section = screen.getByRole("heading", { name: t(board.title), level: 3 }).closest("section")!;
    expect(within(section).getAllByRole("listitem")).toHaveLength(15);
  });

  describe("weekly carousel", () => {
    const sections = (count: number) => [
      {
        id: "ranger",
        title: "common.ranger",
        caption: "leaderboard.count_stations_complete",
        role: "ranger",
        entries: [],
      },
      {
        id: "builder",
        title: "common.builder",
        role: "builder",
        entries: Array.from({ length: count }, (_, index) => entry(index, "builder")),
      },
      { id: "explorer", title: "common.explorer", role: "explorer", entries: [entry(30, "explorer")] },
    ];
    const weekBoard = (weekCount = 3): LeaderboardBoard => ({
      id: "missions_week",
      title: "leaderboard.board_missions_week",
      empty: "leaderboard.empty_week_role",
      accent: "missions",
      showAll: true,
      wide: true,
      entries: [],
      weeks: Array.from({ length: weekCount }, (_, index) => ({
        id: `week-${index}`,
        // 2026-12-14 is a Monday; each earlier week starts seven days before.
        start: new Date(Date.UTC(2026, 11, 14 - index * 7)).toISOString(),
        sections: sections(index + 1),
      })),
    });
    const renderWeeks = (board: LeaderboardBoard) =>
      renderPage(
        <LeaderboardPage
          alliance={defaultAlliance}
          boards={[board]}
          currentMember={me}
          missionCount={0}
          stationCount={0}
        />,
      );
    const widget = () =>
      screen.getByRole("heading", { name: t("leaderboard.board_missions_week"), level: 3 }).closest("section")!;

    it("shows the current week with the sections side by side and no repeated specialty badge", () => {
      mockFetch({});
      renderWeeks(weekBoard());
      expect(widget()).toHaveClass("leaderboard-widget-wide");
      expect(widget().querySelector(".leaderboard-sections")).not.toBeNull();
      const box = (role: string) =>
        within(widget())
          .getByRole("heading", { name: t(`common.${role}`) })
          .closest("div")!;
      expect(box("ranger")).toHaveClass("leaderboard-widget-ranger");
      expect(within(box("ranger")).getByText(t("leaderboard.empty_week_role"))).toBeInTheDocument();
      expect(within(box("builder")).getAllByRole("listitem")).toHaveLength(1);
      expect(within(box("explorer")).getAllByRole("listitem")).toHaveLength(1);
      expect(widget().querySelector(".leaderboard-badge")).toBeNull();
      expect(within(box("ranger")).getByText(t("leaderboard.count_stations_complete"))).toBeInTheDocument();
      expect(within(widget()).getByText("Dec 14 – Dec 20, 2026")).toBeInTheDocument();
      expect(within(widget()).getByText(t("leaderboard.current_week"))).toBeInTheDocument();
    });

    it("walks back to the previous weeks and forward again, disabling the arrows at the ends", async () => {
      mockFetch({});
      const { user } = renderWeeks(weekBoard());
      const older = () => within(widget()).getByRole("button", { name: t("leaderboard.previous_week") });
      const newer = () => within(widget()).getByRole("button", { name: t("leaderboard.next_week") });
      const builders = () =>
        within(
          within(widget())
            .getByRole("heading", { name: t("common.builder") })
            .closest("div")!,
        ).getAllByRole("listitem");
      expect(newer()).toBeDisabled();
      expect(builders()).toHaveLength(1);

      await user.click(older());
      expect(within(widget()).getByText("Dec 7 – Dec 13, 2026")).toBeInTheDocument();
      expect(within(widget()).queryByText(t("leaderboard.current_week"))).toBeNull();
      expect(builders()).toHaveLength(2);

      await user.click(older());
      expect(within(widget()).getByText("Nov 30 – Dec 6, 2026")).toBeInTheDocument();
      expect(builders()).toHaveLength(3);
      expect(older()).toBeDisabled();

      await user.click(newer());
      await user.click(newer());
      expect(within(widget()).getByText(t("leaderboard.current_week"))).toBeInTheDocument();
      expect(newer()).toBeDisabled();
    });

    it("writes the week range and the labels in Italian", () => {
      mockFetch({});
      renderPage(
        <LeaderboardPage
          alliance={defaultAlliance}
          boards={[weekBoard()]}
          currentMember={me}
          missionCount={0}
          stationCount={0}
        />,
        { locale: "it" },
      );
      expect(screen.getByText("14 dic – 20 dic 2026")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: t("leaderboard.previous_week", undefined, "it") })).toBeInTheDocument();
    });

    it("has no arrows when there is a single week", () => {
      mockFetch({});
      renderWeeks(weekBoard(1));
      for (const name of [t("leaderboard.previous_week"), t("leaderboard.next_week")])
        expect(within(widget()).queryByRole("button", { name })).toBeNull();
      expect(within(widget()).getByText("Dec 14 – Dec 20, 2026")).toBeInTheDocument();
    });
  });

  it.each([
    ["stations", "leaderboard.board_stations", "leaderboard.empty_stations"],
    ["missions", "leaderboard.board_missions", "leaderboard.empty_missions"],
  ] as const)("shows the %s accent with its section icon", (accent, title, empty) => {
    mockFetch({});
    renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={[{ id: accent, title, empty, accent, entries: [] }]}
        currentMember={me}
        missionCount={0}
        stationCount={0}
      />,
    );
    const section = screen.getByRole("heading", { name: t(title), level: 3 }).closest("section")!;
    expect(section).toHaveClass(`leaderboard-widget-${accent}`);
    expect(section.querySelector("h3 svg")).not.toBeNull();
  });

  it("shows the planets visited board with the planets icon and accent", () => {
    mockFetch({});
    renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={[
          {
            id: "planets_visited",
            title: "leaderboard.board_planets_visited",
            empty: "leaderboard.empty_planets_visited",
            accent: "planets",
            entries: [entry(0), entry(1)],
          },
          {
            id: "empty_planets",
            title: "leaderboard.board_planets_visited",
            empty: "leaderboard.empty_planets_visited",
            accent: "planets",
            entries: [],
          },
        ]}
        currentMember={me}
        missionCount={0}
        stationCount={0}
      />,
    );
    const [board, empty] = screen
      .getAllByRole("heading", { name: t("leaderboard.board_planets_visited"), level: 3 })
      .map((heading) => heading.closest("section")!);
    expect(board).toHaveClass("leaderboard-widget-planets");
    expect(board.querySelector("h3 svg")).not.toBeNull();
    expect(within(board).getAllByRole("listitem")).toHaveLength(2);
    expect(within(board).getAllByLabelText(t("leaderboard.board_planets_visited"))[0]).toHaveTextContent("20");
    expect(within(empty).getByText(t("leaderboard.empty_planets_visited"))).toBeInTheDocument();
  });

  it("opens the read-only profile of a ranked member", async () => {
    mockFetch({
      "GET /api/members": {
        publicId: "p1",
        name: "Pilot account",
        image: "",
        nmsName: "Pilot 1",
        platforms: [],
        specialty: "explorer",
      },
    });
    const { user } = renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={boards}
        currentMember={me}
        missionCount={0}
        stationCount={0}
      />,
    );
    const stations = screen.getByRole("heading", { name: t("leaderboard.board_stations") }).closest("section")!;
    await user.click(within(stations).getByRole("button", { name: "Pilot 1" }));
    const dialog = screen.getByRole("dialog", { name: t("profile.nms_profile") });
    expect(await within(dialog).findByText("Pilot account")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: t("profile.leave_a_message") })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: t("common.close") }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the open work in brackets, hiding zero", () => {
    mockFetch({});
    renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={[
          {
            ...boards[1],
            entries: [
              { ...entry(0), open: 2 },
              { ...entry(1), open: 0 },
            ],
          },
        ]}
        currentMember={me}
        missionCount={0}
        stationCount={0}
      />,
    );
    const [first, second] = screen.getAllByLabelText(t("leaderboard.board_stations"));
    expect(first).toHaveTextContent("20 (2)");
    expect(second).toHaveTextContent(/^19$/);
  });

  it("links each weekly score with work to the member's week, opening on the requested one", () => {
    mockFetch({});
    renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={[
          {
            id: "missions_week",
            title: "leaderboard.board_missions_week",
            empty: "leaderboard.empty_week_role",
            wide: true,
            entries: [],
            weeks: ["2026-12-20", "2026-12-13"].map((day) => ({
              id: day,
              start: `${day}T00:00:00.000Z`,
              sections: [{ id: "builder", title: "common.builder", entries: [entry(1), { ...entry(2), count: 0 }] }],
            })),
          },
        ]}
        currentMember={me}
        initialWeek="2026-12-13"
        missionCount={0}
        stationCount={0}
      />,
    );
    expect(screen.getByRole("link", { name: t("leaderboard.open_member_work", { name: "Pilot 1" }) })).toHaveAttribute(
      "href",
      "/leaderboard/p1?week=2026-12-13",
    );
    expect(screen.queryByRole("link", { name: t("leaderboard.open_member_work", { name: "Pilot 2" }) })).toBeNull();
  });

  it("opens the own profile panel", async () => {
    mockFetch({});
    const { user } = renderPage(
      <LeaderboardPage alliance={defaultAlliance} boards={[]} currentMember={me} missionCount={0} stationCount={0} />,
    );

    await user.click(screen.getByRole("button", { name: t("profile.my_profile") }));
    const dialog = screen.getByRole("dialog", { name: t("profile.my_nms_profile") });
    await user.click(within(dialog).getAllByRole("button", { name: t("common.close") })[0]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    [4, 3],
    [3, 4],
    [2, 6],
  ])("shows 12 entries in total on a specialty board with %i tasks (%i each)", (taskCount, perTask) => {
    mockFetch({});
    const sections = Array.from({ length: taskCount }, (_, task) => ({
      id: `task_${task}`,
      title: `Task ${task}`,
      entries: Array.from({ length: 12 }, (_, index) => entry(index + 1)),
    }));
    const board: LeaderboardBoard = {
      id: "ranger_tasks",
      title: "common.ranger",
      empty: "leaderboard.empty_task",
      role: "ranger",
      entries: [],
      sections,
    };
    expect(entryLimit(board)).toBe(perTask);
    renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={[board]}
        currentMember={me}
        missionCount={0}
        stationCount={0}
      />,
    );
    const section = screen.getByRole("heading", { name: t("common.ranger"), level: 3 }).closest("section")!;
    expect(within(section).getAllByRole("listitem")).toHaveLength(12);
  });

  it("shows an icon for builder and explorer task boards", () => {
    mockFetch({});
    renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={[
          {
            id: "builder_tasks",
            title: "common.builder",
            empty: "leaderboard.empty_task",
            role: "builder",
            entries: [],
          },
          {
            id: "explorer_tasks",
            title: "common.explorer",
            empty: "leaderboard.empty_task",
            role: "explorer",
            entries: [],
          },
        ]}
        currentMember={me}
        missionCount={0}
        stationCount={0}
      />,
    );

    for (const name of [t("common.builder"), t("common.explorer")]) {
      const heading = screen.getByRole("heading", { name, level: 3 });
      expect(heading.querySelector("svg")).not.toBeNull();
      expect(within(heading.closest("section")!).getByText(t("leaderboard.empty_task"))).toBeInTheDocument();
    }
  });

  it("lets an admin save the alliance settings and the own profile", async () => {
    const admin = makeMember({ publicId: "admin", nmsName: "Chief", role: "admin" });
    mockFetch({
      "GET /api/alliance": defaultAlliance,
      "PATCH /api/alliance": { ...defaultAlliance, name: "Renamed Alliance" },
      "PATCH /api/profile": { ...admin, nmsName: "Captain" },
    });
    const { user } = renderPage(
      <LeaderboardPage
        alliance={defaultAlliance}
        boards={[]}
        currentMember={admin}
        missionCount={0}
        stationCount={0}
      />,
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

    await user.click(screen.getByRole("button", { name: t("profile.my_profile") }));
    const profile = screen.getByRole("dialog", { name: t("profile.my_nms_profile") });
    await user.click(within(profile).getByRole("button", { name: t("profile.save_profile") }));
    await waitFor(() =>
      expect(screen.getByRole("img", { name: `Captain · ${t("admin.administrator")}` })).toBeInTheDocument(),
    );
  });
});
