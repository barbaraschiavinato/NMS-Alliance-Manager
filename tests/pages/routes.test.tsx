import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HelpRequestsRoute from "@/app/help-requests/page";
import TaxiRoute from "@/app/taxi/page";
import RootLayout, { generateMetadata } from "@/app/layout";
import LeaderboardRoute from "@/app/leaderboard/page";
import MemberWeekRoute from "@/app/leaderboard/[memberId]/page";
import { MemberWeekPage } from "@/components/pages/member-week-page";
import FarmsRoute from "@/app/farms/page";
import FarmDetailRoute from "@/app/farms/[id]/page";
import PetsRoute from "@/app/pets/page";
import EventsRoute from "@/app/events/page";
import EventDetailRoute from "@/app/events/[id]/page";
import { EventsPage } from "@/components/pages/events-page";
import PetDetailRoute from "@/app/pets/[id]/page";
import StationMapRoute from "@/app/map/page";
import Loading from "@/app/loading";
import MemberGuideRoute from "@/app/member-guide/page";
import MessagesRoute from "@/app/messages/page";
import MessageDetailRoute from "@/app/messages/[id]/page";
import HelpRequestDetailRoute from "@/app/help-requests/[id]/page";
import TaxiRequestDetailRoute from "@/app/taxi/[id]/page";
import MissionsRoute from "@/app/missions/page";
import OfflinePlayersRoute from "@/app/offline-players/page";
import Home from "@/app/page";
import PlanetsRoute from "@/app/planets/page";
import StationsRoute from "@/app/stations/page";
import StationDetailRoute from "@/app/stations/[id]/page";
import MissionDetailRoute from "@/app/missions/[id]/page";
import { stationId } from "@/lib/navigation/detail-links";
import UsersPage from "@/app/users/page";
import { GuideAppPage } from "@/components/pages/guide-app-page";
import { HelpRequestsPage } from "@/components/pages/help-requests-page";
import { LeaderboardPage, type LeaderboardBoard } from "@/components/pages/leaderboard-page";
import { FarmsPage } from "@/components/pages/farms-page";
import { PetsPage } from "@/components/pages/pets-page";
import { StationMapPage } from "@/components/pages/station-map-page";
import { LoginScreen } from "@/components/pages/login-screen";
import { MembersPage } from "@/components/pages/members-page";
import { MessagesPage } from "@/components/pages/messages-page";
import { MissionDashboard } from "@/components/pages/mission-dashboard";
import { OfflinePlayersPage } from "@/components/pages/offline-players-page";
import { PendingApproval } from "@/components/pages/pending-approval";
import { PlanetsPage } from "@/components/pages/planets-page";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { StationsPage } from "@/components/pages/stations-page";
import type { AllianceMember } from "@/lib/members/member-types";
import { readMissions, writeMissions } from "@/lib/missions/store";
import { readAllStationPortals, readStationPortals, type OwnedStationPortal } from "@/lib/stations/stations-store";
import { lookupAlmanacPlanets } from "@/lib/almanac/almanac-lookup";
import { readPlanetSystemStatusAuthors, readPlanetSystemStatuses } from "@/lib/planets/planet-system-status-store";
import * as visitsStore from "@/lib/planets/planet-visits-store";
import * as farmsStore from "@/lib/farms/farms-store";
import * as petsStore from "@/lib/pets/pets-store";
import { readAlmanacCache, readAlmanacResponse, readAlmanacResponses } from "@/lib/almanac/almanac-store";
import { signInAs } from "../helpers/auth";
import { defaultAlliance, makeMember, seedMembers, writeDataFile } from "../helpers/members";
import { makeMission } from "./helpers";

vi.mock("@/auth", async () => (await import("../helpers/auth")).authMock);
vi.mock("next/navigation", async () => (await import("./helpers")).nextNavigationModule);
vi.mock("@/lib/nms-core/system.js", async () => (await import("./helpers")).nmsCoreModule);
vi.mock("@/lib/missions/store", () => ({
  readMissions: vi.fn(async () => []),
  writeMissions: vi.fn(async () => undefined),
}));
vi.mock("@/lib/stations/stations-store", () => ({
  readAllStationPortals: vi.fn(async () => []),
  readStationPortals: vi.fn(async () => []),
}));
vi.mock("@/lib/planets/planet-system-status-store", () => ({
  readPlanetSystemStatuses: vi.fn(async () => ({})),
  readPlanetSystemStatusAuthors: vi.fn(async () => ({})),
}));
vi.mock("@/lib/almanac/almanac-store", () => ({
  readAlmanacCache: vi.fn(async () => () => null),
  readAlmanacResponse: vi.fn(async () => null),
  readAlmanacResponses: vi.fn(async () => ({})),
}));
vi.mock("@/lib/almanac/almanac-lookup", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/almanac/almanac-lookup")>()),
  lookupAlmanacPlanets: vi.fn(async () => new Map()),
}));

type Props = Record<string, unknown>;
const props = (element: ReactElement) => element.props as Props;

const id = {
  admin: "00000000-0000-4000-8000-000000000001",
  mod: "00000000-0000-4000-8000-000000000002",
  user: "00000000-0000-4000-8000-000000000003",
  builder: "00000000-0000-4000-8000-000000000004",
  plain: "00000000-0000-4000-8000-000000000005",
  pending: "00000000-0000-4000-8000-000000000006",
  blocked: "00000000-0000-4000-8000-000000000007",
  offline: "00000000-0000-4000-8000-000000000008",
} as const;

const admin = makeMember({
  publicId: id.admin,
  email: "root-admin@example.com",
  name: "Root",
  role: "admin",
  simpleView: false,
});
const moderator = makeMember({
  publicId: id.mod,
  email: "mod@example.com",
  name: "Mod",
  role: "moderator",
  simpleView: false,
});
const user = makeMember({
  publicId: id.user,
  email: "user@example.com",
  name: "User",
  role: "user",
  specialty: "explorer",
});
const builder = makeMember({
  publicId: id.builder,
  email: "builder@example.com",
  name: "Builder",
  role: "user",
  specialty: "builder",
});
const plainUser = makeMember({
  publicId: id.plain,
  email: "plain@example.com",
  name: "Plain",
  role: "user",
  specialty: "",
});
const pending = makeMember({
  publicId: id.pending,
  email: "pending@example.com",
  name: "Pending",
  membershipStatus: "pending",
});
const blocked = makeMember({
  publicId: id.blocked,
  email: "blocked@example.com",
  name: "Blocked",
  membershipStatus: "blocked",
});
const offline = makeMember({ publicId: id.offline, email: "offline@example.com", name: "Offline", offline: true });

const stationList: OwnedStationPortal[] = [
  { portal: "1234567890AB", galaxy: 0, ownerId: id.user, name: "Home Base", createdAt: "2026-01-02T00:00:00.000Z" },
  { portal: "1234567890AC", galaxy: 0, ownerId: id.builder },
];

function signIn(member: Pick<AllianceMember, "email" | "name" | "image">) {
  signInAs({ email: member.email, name: member.name, image: member.image });
}

beforeEach(() => {
  seedMembers([admin, moderator, user, builder, plainUser, pending, blocked, offline]);
  vi.mocked(readMissions).mockResolvedValue([]);
  vi.mocked(readAllStationPortals).mockResolvedValue(stationList);
  vi.mocked(readStationPortals).mockResolvedValue([stationList[0]]);
});

const sectionRoutes: [string, () => Promise<ReactElement>, unknown][] = [
  ["missions", () => MissionsRoute({ searchParams: Promise.resolve({}) }), MissionDashboard],
  ["stations", () => StationsRoute({ searchParams: Promise.resolve({}) }), StationsPage],
  [
    "mission detail",
    () => {
      vi.mocked(readMissions).mockResolvedValue([makeMission()]);
      return MissionDetailRoute({ params: Promise.resolve({ id: "mission-1" }) });
    },
    StationsPage,
  ],
  [
    "station detail",
    () => StationDetailRoute({ params: Promise.resolve({ id: stationId(stationList[0]) }) }),
    StationsPage,
  ],
  ["messages", () => MessagesRoute(), MessagesPage],
  ...(
    [
      ["message detail", MessageDetailRoute, MessagesPage, "planet"],
      ["help request detail", HelpRequestDetailRoute, HelpRequestsPage, "help"],
      ["taxi request detail", TaxiRequestDetailRoute, HelpRequestsPage, "taxi"],
    ] as const
  ).map(([name, route, page, subjectType]): [string, () => Promise<ReactElement>, unknown] => [
    name,
    () => {
      writeDataFile("private-messages.json", [
        {
          id: "root",
          senderMemberId: id.mod,
          recipientMemberId: id.user,
          subjectType,
          body: "Selected thread",
          createdAt: "2026-01-01T00:00:00Z",
        },
      ]);
      return route({ params: Promise.resolve({ id: "root" }) });
    },
    page,
  ]),
  ["help requests", () => HelpRequestsRoute(), HelpRequestsPage],
  ["taxi", () => TaxiRoute(), HelpRequestsPage],
  ["planets", () => PlanetsRoute(), PlanetsPage],
  ["leaderboard", () => LeaderboardRoute(), LeaderboardPage],
  ["farms", () => FarmsRoute(), FarmsPage],
  ["pets", () => PetsRoute(), PetsPage],
  ["events", () => EventsRoute(), EventsPage],
  ["station map", () => StationMapRoute(), StationMapPage],
  ["users", () => UsersPage(), MembersPage],
  ["offline players", () => OfflinePlayersRoute(), OfflinePlayersPage],
  ["member guide", () => MemberGuideRoute(), GuideAppPage],
];

describe.each(sectionRoutes)("%s route", (_name, route, Page) => {
  it("shows the login screen with the missing configuration", async () => {
    const element = await route();
    expect(element.type).toBe(LoginScreen);
    expect(props(element)).toMatchObject({
      allianceName: "Test Alliance",
      missingConfiguration: ["AUTH_SECRET", "AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET", "ALLIANCE_ADMIN_EMAIL"],
    });
  });

  it("shows the login screen without a session", async () => {
    signInAs(null);
    const element = await route();
    expect(element.type).toBe(LoginScreen);
    expect(props(element).missingConfiguration).toBeUndefined();
  });

  it("shows the login screen to offline profiles", async () => {
    signIn(offline);
    expect((await route()).type).toBe(LoginScreen);
  });

  it.each([pending, blocked])("shows the pending screen to $membershipStatus members", async (member) => {
    signIn(member);
    const element = await route();
    expect(element.type).toBe(PendingApproval);
    expect((props(element).member as AllianceMember).publicId).toBe(member.publicId);
  });

  it("renders the page for an approved moderator", async () => {
    signIn(moderator);
    const element = await route();
    expect(element.type).toBe(Page);
    expect((props(element).currentMember as AllianceMember).publicId).toBe(id.mod);
  });

  it("renders the page after registering a first-time admin", async () => {
    seedMembers([]);
    signInAs({ email: "root-admin@example.com", name: "Root", image: "" });
    const element = await route();
    expect(element.type).toBe(Page);
    expect(props(element).currentMember).toMatchObject({ role: "admin", membershipStatus: "approved" });
  });
});

describe("messaging detail routes", () => {
  it.each([HelpRequestDetailRoute, TaxiRequestDetailRoute])(
    "rejects broadcast replies whose root no longer exists",
    async (route) => {
      signIn(user);
      writeDataFile("private-messages.json", [
        {
          id: "orphan-help",
          replyToId: "removed",
          senderMemberId: id.user,
          subjectType: "help",
          body: "Reply",
          createdAt: "2026-01-01T00:00:00Z",
        },
        {
          id: "orphan-taxi",
          replyToId: "removed",
          senderMemberId: id.user,
          subjectType: "taxi",
          body: "Reply",
          createdAt: "2026-01-01T00:00:00Z",
        },
      ]);
      const idToOpen = route === HelpRequestDetailRoute ? "orphan-help" : "orphan-taxi";
      await expect(route({ params: Promise.resolve({ id: idToOpen }) })).rejects.toThrow("NEXT_NOT_FOUND");
    },
  );
  const entries = [
    { id: "private", senderMemberId: id.user, recipientMemberId: id.builder, subjectType: "mission" },
    { id: "help", senderMemberId: id.builder, subjectType: "help" },
    { id: "taxi", senderMemberId: id.builder, subjectType: "taxi", archived: true },
  ];
  beforeEach(() => {
    writeDataFile(
      "private-messages.json",
      entries.flatMap((entry) => [
        { ...entry, body: "Root", createdAt: "2026-01-01T00:00:00Z" },
        {
          ...entry,
          id: `${entry.id}-reply`,
          replyToId: entry.id,
          threadId: entry.id,
          body: "Reply",
          createdAt: "2026-01-02T00:00:00Z",
        },
      ]),
    );
  });

  it.each([
    [MessageDetailRoute, "private"],
    [HelpRequestDetailRoute, "help"],
    [TaxiRequestDetailRoute, "taxi"],
  ] as const)("resolves a reply to its root and rejects missing IDs", async (route, root) => {
    signIn(user);
    const element = await route({ params: Promise.resolve({ id: `${root}-reply` }) });
    expect(props(element).detailRootId).toBe(root);
    await expect(route({ params: Promise.resolve({ id: "missing" }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("enforces private-message participation and effective admin visibility", async () => {
    for (const member of [moderator, plainUser]) {
      signIn(member);
      await expect(MessageDetailRoute({ params: Promise.resolve({ id: "private" }) })).rejects.toThrow(
        "NEXT_NOT_FOUND",
      );
    }
    signIn(admin);
    expect(props(await MessageDetailRoute({ params: Promise.resolve({ id: "private" }) })).detailRootId).toBe(
      "private",
    );
  });

  it("keeps private messages and both broadcast kinds isolated", async () => {
    signIn(admin);
    await expect(MessageDetailRoute({ params: Promise.resolve({ id: "help" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(HelpRequestDetailRoute({ params: Promise.resolve({ id: "taxi" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(TaxiRequestDetailRoute({ params: Promise.resolve({ id: "private" }) })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });
});

describe("home route", () => {
  it("redirects to the stations, or to the missions search", async () => {
    await expect(Home({ searchParams: Promise.resolve({}) })).rejects.toThrow("NEXT_REDIRECT:/stations");
    await expect(Home({ searchParams: Promise.resolve({ search: "Alpha Base" }) })).rejects.toThrow(
      "NEXT_REDIRECT:/missions?search=Alpha%20Base",
    );
    await expect(Home({ searchParams: Promise.resolve({ search: ["a", "b"] }) })).rejects.toThrow(
      "NEXT_REDIRECT:/stations",
    );
  });
});

describe("layout and loading", () => {
  it("wraps pages in the providers with Italian as the server language", async () => {
    expect((await generateMetadata()).title).toBe("NMS Alliance Manager");
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>Content</p>
      </RootLayout>,
    );
    expect(html).toContain('<html lang="it">');
    expect(html).toContain("<p>Content</p>");
  });

  it("uses configured alliance favicon and Apple icon metadata", async () => {
    writeDataFile("access.json", {
      members: [],
      alliance: {
        ...defaultAlliance,
        faviconUrl: "/api/alliance/image?path=alliance-manager/branding/favicon.png",
        appleIconUrl: "/api/alliance/image?path=alliance-manager/branding/apple.png",
      },
    });

    expect(await generateMetadata()).toMatchObject({
      icons: {
        icon: [
          { url: "/api/alliance/app-icon?size=32", sizes: "32x32", type: "image/png" },
          { url: "/api/alliance/app-icon?size=192", sizes: "192x192", type: "image/png" },
        ],
        apple: "/api/alliance/app-icon?size=180",
      },
    });
  });

  it("shows a spinner while loading", () => {
    expect(
      renderToStaticMarkup(
        <LocaleProvider>
          <Loading />
        </LocaleProvider>,
      ),
    ).toContain("route-loading");
  });
});

describe("users and offline players routes", () => {
  it.each([
    ["users", UsersPage],
    ["offline players", OfflinePlayersRoute],
  ] as const)("redirect normal users away from %s", async (_name, route) => {
    signIn(user);
    await expect(route()).rejects.toThrow("NEXT_REDIRECT:/");
  });

  it("passes member activity and sidebar counts", async () => {
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ id: "m1", assignedMemberId: id.user, createdByMemberId: id.mod, stationOwnerMemberId: id.builder }),
      makeMission({ id: "m2" }),
    ]);
    signIn(admin);
    const element = await UsersPage();
    expect(props(element)).toMatchObject({
      missionCount: 2,
      sidebarStationCount: 2,
      sidebarOfflineCount: 1,
      sidebarUserCount: 7,
    });
    const activity = props(element).memberActivity as { missionOwnerIds: string[]; stationOwnerIds: string[] };
    expect(activity.missionOwnerIds.sort()).toEqual([id.builder, id.mod, id.user].sort());
    expect(activity.stationOwnerIds.sort()).toEqual([id.builder, id.user].sort());

    const offlineElement = await OfflinePlayersRoute();
    expect(props(offlineElement)).toMatchObject({ missionCount: 2, sidebarOfflineCount: 1 });
  });
});

describe("missions route", () => {
  it("trims the search and hides the moderator counters from users", async () => {
    signIn(user);
    const element = await MissionsRoute({ searchParams: Promise.resolve({ search: "x".repeat(100) }) });
    expect(props(element)).toMatchObject({
      initialSearch: "x".repeat(80),
      sidebarStationCount: 1,
      sidebarOfflineCount: undefined,
      sidebarUserCount: undefined,
    });
    expect(readStationPortals).toHaveBeenCalledWith(id.user);
  });

  it("gives moderators all stations and the member counters", async () => {
    signIn(moderator);
    const element = await MissionsRoute({ searchParams: Promise.resolve({ search: ["a"] }) });
    expect(props(element)).toMatchObject({
      initialSearch: "",
      sidebarStationCount: 2,
      sidebarOfflineCount: 1,
      sidebarUserCount: 7,
    });
  });
});

describe("stations route", () => {
  const query = (params: Record<string, string>) => ({ searchParams: Promise.resolve(params) });

  it("opens the create dialog for moderators with a valid portal", async () => {
    signIn(moderator);
    const element = await StationsRoute(
      query({ createStation: "1", portal: "1234567890ab", galaxy: "3", ownerId: id.user, search: "s" }),
    );
    expect(props(element)).toMatchObject({
      initialSearch: "s",
      initialCreateStation: { portal: "1234567890AB", galaxy: 3, ownerId: id.user },
      initialStation: null,
    });
  });

  it("falls back to the moderator as owner when the requested owner is not approved", async () => {
    signIn(moderator);
    const element = await StationsRoute(
      query({ createStation: "1", portal: "1234567890AB", galaxy: "0", ownerId: id.pending }),
    );
    expect(props(element).initialCreateStation).toEqual({ portal: "1234567890AB", galaxy: 0, ownerId: id.mod });
  });

  it("ignores the create request from users and focuses the station instead", async () => {
    signIn(user);
    const element = await StationsRoute(
      query({ createStation: "1", portal: "1234567890AB", galaxy: "0", ownerId: id.builder }),
    );
    expect(props(element)).toMatchObject({
      initialCreateStation: null,
      initialStation: { portal: "1234567890AB", galaxy: 0, ownerId: id.builder },
      sidebarStationCount: 2,
    });
  });

  it("ignores invalid portal parameters and limits members without specialty to their own stations", async () => {
    signIn(plainUser);
    const element = await StationsRoute(query({ portal: "XYZ", galaxy: "999", ownerId: id.builder }));
    expect(props(element)).toMatchObject({ initialCreateStation: null, initialStation: null, sidebarStationCount: 1 });
    expect(readStationPortals).toHaveBeenCalledWith(id.plain);
  });
});

describe("mission detail route", () => {
  it.each([
    ["station-card", true],
    [undefined, false],
    ["unknown", false],
    [["station-card"], false],
  ] as const)(
    "uses associated-first layout only for the explicit station-card source %s",
    async (source, associatedFirst) => {
      signIn(user);
      vi.mocked(readMissions).mockResolvedValue([makeMission()]);
      const element = await MissionDetailRoute({
        params: Promise.resolve({ id: "mission-1" }),
        searchParams: Promise.resolve({
          from: "stations",
          source: typeof source === "string" || source === undefined ? source : [...source],
        }),
      });
      expect(props(element)).toMatchObject({ detail: { origin: "stations", associatedFirst } });
    },
  );
  it("loads the linked station and scopes planets while defaulting the back link to missions", async () => {
    signIn(user);
    const mission = makeMission({ targetSpecialty: "builder", assignedMemberId: id.builder });
    vi.mocked(readMissions).mockResolvedValue([mission]);
    const element = await MissionDetailRoute({ params: Promise.resolve({ id: mission.id }) });
    expect(element.type).toBe(StationsPage);
    expect(props(element)).toMatchObject({
      initialStation: stationList[0],
      detail: { station: stationList[0], missionId: mission.id, origin: "missions" },
    });
  });

  it("preserves a validated source section", async () => {
    signIn(moderator);
    vi.mocked(readMissions).mockResolvedValue([makeMission()]);
    const element = await MissionDetailRoute({
      params: Promise.resolve({ id: "mission-1" }),
      searchParams: Promise.resolve({ from: "messages" }),
    });
    expect(props(element)).toMatchObject({ detail: { origin: "messages" } });
  });

  it("keeps a visible mission available without its station and does not include unrelated private missions", async () => {
    signIn(user);
    vi.mocked(readAllStationPortals).mockResolvedValue([]);
    vi.mocked(readMissions).mockResolvedValue([
      makeMission(),
      makeMission({ id: "private", targetSpecialty: "builder", assignedMemberId: id.builder }),
    ]);
    const element = await MissionDetailRoute({ params: Promise.resolve({ id: "mission-1" }) });
    expect(props(element)).toMatchObject({
      detail: {
        station: null,
        system: { portal: "1234567890AB", galaxy: 0 },
        missionId: "mission-1",
        origin: "missions",
      },
    });
  });

  it("rejects missing missions and missions hidden without an accessible station", async () => {
    signIn(user);
    await expect(MissionDetailRoute({ params: Promise.resolve({ id: "missing" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    vi.mocked(readAllStationPortals).mockResolvedValue([]);
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ targetSpecialty: "builder", assignedMemberId: id.builder }),
    ]);
    await expect(MissionDetailRoute({ params: Promise.resolve({ id: "mission-1" }) })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("does not grant members without a specialty access through another member's station", async () => {
    signIn(plainUser);
    vi.mocked(readStationPortals).mockResolvedValue([]);
    vi.mocked(readMissions).mockResolvedValue([makeMission({ targetSpecialty: "builder" })]);
    await expect(MissionDetailRoute({ params: Promise.resolve({ id: "mission-1" }) })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });
});

describe("station detail route", () => {
  it.each([
    ["planets", "planets"],
    ["missions", "missions"],
    ["messages", "messages"],
    ["taxi", "taxi"],
    ["https://example.com", "stations"],
    [["planets", "taxi"], "stations"],
  ])("validates the return origin %j", async (from, expected) => {
    signIn(moderator);
    const element = await StationDetailRoute({
      params: Promise.resolve({ id: stationId(stationList[0]) }),
      searchParams: Promise.resolve({ from }),
    });
    expect(props(element)).toMatchObject({ detail: { origin: expected } });
  });
  it("resolves URL-encoded composite IDs received from dynamic route params", async () => {
    signIn(moderator);
    const element = await StationDetailRoute({
      params: Promise.resolve({ id: encodeURIComponent(stationId(stationList[0])) }),
    });
    expect(element.type).toBe(StationsPage);
    const { ownerId, portal, galaxy } = stationList[0];
    const identity = { ownerId, portal, galaxy };
    expect(props(element)).toMatchObject({
      initialStation: identity,
      detail: { station: identity },
    });
  });

  it.each(["invalid", `${id.user}:1234567890AB:256`, `${id.user}:1234567890AC:0`])(
    "returns not found for invalid or missing stations: %s",
    async (station) => {
      signIn(moderator);
      await expect(StationDetailRoute({ params: Promise.resolve({ id: station }) })).rejects.toThrow("NEXT_NOT_FOUND");
    },
  );

  it("does not expose another member's station to members restricted to their own archive", async () => {
    signIn(plainUser);
    vi.mocked(readStationPortals).mockResolvedValue([]);
    await expect(StationDetailRoute({ params: Promise.resolve({ id: stationId(stationList[0]) }) })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("scopes Almanac requests by system and galaxy and preserves global sidebar counts", async () => {
    signIn(moderator);
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ systemAddress: "1234567890AB", galaxy: 0 }),
      makeMission({ id: "foreign-galaxy", systemAddress: "1234567890AB", galaxy: 2 }),
      makeMission({ id: "foreign-system", systemAddress: "1234567890AC", galaxy: 0 }),
    ]);
    const element = await StationDetailRoute({ params: Promise.resolve({ id: stationId(stationList[0]) }) });
    expect(element.type).toBe(StationsPage);
    expect(props(element)).toMatchObject({
      initialStation: { portal: stationList[0].portal, galaxy: 0, ownerId: id.user },
      missionCount: 3,
      sidebarStationCount: 2,
      detail: { station: { portal: "1234567890AB", galaxy: 0, ownerId: id.user }, planets: [] },
    });
    expect(vi.mocked(lookupAlmanacPlanets)).toHaveBeenLastCalledWith(
      [
        { portal: "1234567890AB", galaxy: 0 },
        { portal: "2234567890AB", galaxy: 0 },
      ],
      { cacheOnly: false },
    );
  });
});

describe("messages and help requests routes", () => {
  it.each([
    ["messages", MessagesRoute],
    ["help requests", HelpRequestsRoute],
    ["taxi", TaxiRoute],
  ] as const)("passes the %s counters by role", async (_name, route) => {
    vi.mocked(readMissions).mockResolvedValue([makeMission()]);
    signIn(user);
    expect(props(await route())).toMatchObject({
      missionCount: 1,
      stationCount: 1,
      offlineCount: undefined,
      userCount: undefined,
    });

    signIn(moderator);
    expect(props(await route())).toMatchObject({ missionCount: 1, stationCount: 2, offlineCount: 1, userCount: 7 });
  });
});

describe("pets route", () => {
  it("passes the sidebar counters by role", async () => {
    vi.mocked(readMissions).mockResolvedValue([makeMission()]);
    signIn(user);
    expect(props(await PetsRoute())).toMatchObject({
      missionCount: 1,
      stationCount: 1,
      offlineCount: undefined,
      userCount: undefined,
    });
    signIn(moderator);
    expect(props(await PetsRoute())).toMatchObject({
      missionCount: 1,
      stationCount: 2,
      offlineCount: 1,
      userCount: 7,
    });
  });
});

describe("farms route", () => {
  it("passes the sidebar counters by role", async () => {
    vi.mocked(readMissions).mockResolvedValue([makeMission()]);
    signIn(user);
    expect(props(await FarmsRoute())).toMatchObject({
      missionCount: 1,
      stationCount: 1,
      offlineCount: undefined,
      userCount: undefined,
    });
    signIn(moderator);
    expect(props(await FarmsRoute())).toMatchObject({
      missionCount: 1,
      stationCount: 2,
      offlineCount: 1,
      userCount: 7,
    });
  });

  it("passes only visible station names and preserves the user's own station counter", async () => {
    vi.mocked(readAllStationPortals).mockResolvedValue([
      { ...stationList[0], note: "not exposed" },
      { ...stationList[1], name: "Builder base", note: "private" },
    ]);
    signIn(user);
    const explorerProps = props(await FarmsRoute());
    expect(explorerProps.stationCount).toBe(1);
    expect(explorerProps.stationNames).toEqual([
      { portal: stationList[0].portal, galaxy: 0, name: "Home Base" },
      { portal: stationList[1].portal, galaxy: 0, name: "Builder base" },
    ]);

    vi.mocked(readStationPortals).mockResolvedValue([{ portal: "1234567890AB", galaxy: 0, name: "Own base" }]);
    vi.mocked(readAllStationPortals).mockClear();
    signIn(plainUser);
    expect(props(await FarmsRoute())).toMatchObject({
      stationCount: 1,
      stationNames: [{ portal: "1234567890AB", galaxy: 0, name: "Own base" }],
    });
    expect(readAllStationPortals).not.toHaveBeenCalled();
  });

  it("applies ordinary station visibility to staff in simple view", async () => {
    const simpleAdmin = makeMember({
      publicId: "simple-farm-admin",
      email: "simple-farm-admin@example.com",
      role: "admin",
      simpleView: true,
      specialty: "",
    });
    seedMembers([admin, moderator, user, builder, plainUser, simpleAdmin]);
    vi.mocked(readStationPortals).mockResolvedValue([{ portal: "1234567890AB", galaxy: 0, name: "Own base" }]);
    vi.mocked(readAllStationPortals).mockClear();
    signIn(simpleAdmin);
    expect(props(await FarmsRoute()).stationNames).toEqual([{ portal: "1234567890AB", galaxy: 0, name: "Own base" }]);
    expect(readAllStationPortals).not.toHaveBeenCalled();
  });
});

describe("farm detail route", () => {
  const farmRecord = (overrides: Record<string, unknown> = {}) => ({
    id: "farm-1",
    name: "Copper farm",
    portal: "2234567890AB",
    galaxy: 0,
    systemName: "Farmland",
    planetName: "Fields",
    resources: ["Copper"],
    ownerId: id.user,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  });
  const cachedPlanet = { lines: { headline: { word: "Cached" }, band: { type: { word: "Lush" } } }, carries: [] };
  const open = (farmId = "farm-1", from?: string) =>
    FarmDetailRoute({
      params: Promise.resolve({ id: farmId }),
      ...(from ? { searchParams: Promise.resolve({ from }) } : {}),
    });

  beforeEach(() => {
    vi.mocked(readAlmanacResponse).mockReset().mockResolvedValue(null);
    vi.mocked(lookupAlmanacPlanets).mockReset().mockResolvedValue(new Map());
  });
  afterEach(() => {
    writeDataFile("farms.json", []);
    writeDataFile("planet-visits.json", {});
  });

  it("returns 404 for an unknown farm and gates pending members", async () => {
    writeDataFile("farms.json", [farmRecord()]);
    signIn(user);
    await expect(open("missing")).rejects.toThrow("NEXT_NOT_FOUND");
    signIn(pending);
    expect((await open()).type).toBe(PendingApproval);
  });

  it("embeds the linked station with a placeholder planet when the planet is not cached", async () => {
    writeDataFile("farms.json", [farmRecord()]);
    writeDataFile("planet-visits.json", { [id.user]: ["0:2234567890AB"] });
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ id: "same", systemAddress: "1234567890AB" }),
      makeMission({ id: "other", systemAddress: "1234567890AD" }),
    ]);
    signIn(user);
    const element = await open("farm-1", "planets");
    expect(element.type).toBe(FarmsPage);
    const detail = props(element).detail as Record<string, unknown> & {
      stationDetail: Record<string, unknown> & { featuredPlanet: Record<string, unknown> };
    };
    expect(detail).toMatchObject({ id: "farm-1", origin: "planets", planetDataUnavailable: true });
    expect(detail.stationDetail).toMatchObject({
      station: { portal: "1234567890AB", galaxy: 0, ownerId: id.user },
      system: { portal: "1234567890AB", galaxy: 0 },
      origin: "farms",
    });
    expect(detail.stationDetail.featuredPlanet).toMatchObject({
      planetPortal: "2234567890AB",
      planetNumber: 2,
      portal: "1234567890AB",
      system: "Farmland",
      almanacName: "Fields",
      canMarkVisited: true,
      visited: true,
      station: { portal: "1234567890AB", name: "Home Base" },
    });
    expect(readAlmanacResponse).toHaveBeenCalledWith("2234567890AB", 0, true);
    expect(vi.mocked(lookupAlmanacPlanets).mock.calls[0][1]).toEqual({ cacheOnly: true });
  });

  it("uses cached details and the station name for a farm without a system name", async () => {
    writeDataFile("farms.json", [farmRecord({ systemName: "", ownerId: null })]);
    vi.mocked(readAlmanacResponse).mockResolvedValue(cachedPlanet as never);
    signIn(builder);
    const detail = props(await open()).detail as {
      origin: string;
      planetDataUnavailable: boolean;
      stationDetail: { featuredPlanet: Record<string, unknown> };
    };
    expect(detail.origin).toBe("farms");
    expect(detail.planetDataUnavailable).toBe(false);
    expect(detail.stationDetail.featuredPlanet).toMatchObject({ system: "Home Base", almanacName: "Cached" });
    expect(detail.stationDetail.featuredPlanet.canMarkVisited).toBeUndefined();
  });

  it("reuses the planet loaded for the station system", async () => {
    writeDataFile("farms.json", [farmRecord()]);
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(targets.map(({ portal, galaxy }) => [`${portal}:${galaxy}`, { planet: cachedPlanet, failed: false }])),
    );
    signIn(user);
    const detail = props(await open()).detail as {
      planetDataUnavailable: boolean;
      stationDetail: { featuredPlanet: Record<string, unknown> };
    };
    expect(detail.planetDataUnavailable).toBe(false);
    expect(detail.stationDetail.featuredPlanet).toMatchObject({ planetPortal: "2234567890AB", almanacName: "Cached" });
    expect(readAlmanacResponse).not.toHaveBeenCalled();
  });

  it("adds the farm planet to the system when the generated planet list does not include it", async () => {
    writeDataFile("farms.json", [farmRecord({ portal: "6234567890AB" })]);
    signIn(user);
    const detail = props(await open()).detail as { stationDetail: { featuredPlanet: Record<string, unknown> } };
    expect(detail.stationDetail.featuredPlanet).toMatchObject({ planetPortal: "6234567890AB" });
  });

  it("shows only the farm card when there is no station and no cached planet", async () => {
    writeDataFile("farms.json", [farmRecord({ portal: "2999999999AB" })]);
    signIn(user);
    const detail = props(await open()).detail as Record<string, unknown>;
    expect(detail).toEqual({ id: "farm-1", origin: "farms" });
    expect(lookupAlmanacPlanets).not.toHaveBeenCalled();
  });

  it("shows the cached planet card when there is no station", async () => {
    writeDataFile("farms.json", [farmRecord({ portal: "2999999999AB" })]);
    vi.mocked(readAlmanacResponse).mockResolvedValue(cachedPlanet as never);
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ systemAddress: "1999999999AB", assignedMemberId: id.user, status: "in_progress" }),
    ]);
    signIn(user);
    expect((props(await open()).detail as { planet: Record<string, unknown> }).planet).toMatchObject({
      planetPortal: "2999999999AB",
      almanacName: "Cached",
      canMarkVisited: true,
      visited: false,
    });
    signIn(plainUser);
    expect((props(await open()).detail as { planet: Record<string, unknown> }).planet.canMarkVisited).toBeUndefined();
  });
});

describe("pet detail route", () => {
  const petRecord = (overrides: Record<string, unknown> = {}) => ({
    id: "pet-1",
    name: "Fluffy",
    petType: "frost",
    activity: "unknown",
    habitat: "unknown",
    rarity: "unknown",
    eggTradeAvailable: false,
    classes: { combat: "S", agility: "A", health: "B" },
    portal: "2234567890AB",
    galaxy: 0,
    planetName: "Fields",
    ownerId: id.user,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  });
  const cachedPlanet = { lines: { headline: { word: "Cached" }, band: { type: { word: "Lush" } } }, carries: [] };
  const open = (petId = "pet-1", from?: string) =>
    PetDetailRoute({
      params: Promise.resolve({ id: petId }),
      ...(from ? { searchParams: Promise.resolve({ from }) } : {}),
    });

  beforeEach(() => {
    vi.mocked(readAlmanacResponse).mockReset().mockResolvedValue(null);
    vi.mocked(lookupAlmanacPlanets).mockReset().mockResolvedValue(new Map());
  });
  afterEach(() => {
    writeDataFile("pets.json", []);
    writeDataFile("planet-visits.json", {});
  });

  it("returns 404 for an unknown pet and gates pending members", async () => {
    writeDataFile("pets.json", [petRecord()]);
    signIn(user);
    await expect(open("missing")).rejects.toThrow("NEXT_NOT_FOUND");
    signIn(pending);
    expect((await open()).type).toBe(PendingApproval);
  });

  it("embeds the linked station with a placeholder planet named after the station system", async () => {
    writeDataFile("pets.json", [petRecord()]);
    writeDataFile("planet-visits.json", { [id.user]: ["0:2234567890AB"] });
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ id: "same", systemAddress: "1234567890AB" }),
      makeMission({ id: "other", systemAddress: "1234567890AD" }),
    ]);
    signIn(user);
    const element = await open("pet-1", "planets");
    expect(element.type).toBe(PetsPage);
    const detail = props(element).detail as Record<string, unknown> & {
      stationDetail: Record<string, unknown> & { featuredPlanet: Record<string, unknown> };
    };
    expect(detail).toMatchObject({ id: "pet-1", origin: "planets", planetDataUnavailable: true });
    expect(detail.stationDetail).toMatchObject({
      station: { portal: "1234567890AB", galaxy: 0, ownerId: id.user },
      system: { portal: "1234567890AB", galaxy: 0 },
      origin: "pets",
    });
    expect(detail.stationDetail.featuredPlanet).toMatchObject({
      planetPortal: "2234567890AB",
      portal: "1234567890AB",
      system: "Home Base",
      almanacName: "Fields",
      canMarkVisited: true,
      visited: true,
    });
    expect(readAlmanacResponse).toHaveBeenCalledWith("2234567890AB", 0, true);
    expect(vi.mocked(lookupAlmanacPlanets).mock.calls[0][1]).toEqual({ cacheOnly: true });
  });

  it("uses cached details and defaults the origin to pets", async () => {
    writeDataFile("pets.json", [petRecord({ ownerId: null })]);
    vi.mocked(readAlmanacResponse).mockResolvedValue(cachedPlanet as never);
    signIn(builder);
    const detail = props(await open()).detail as {
      origin: string;
      planetDataUnavailable: boolean;
      stationDetail: { featuredPlanet: Record<string, unknown> };
    };
    expect(detail.origin).toBe("pets");
    expect(detail.planetDataUnavailable).toBe(false);
    expect(detail.stationDetail.featuredPlanet).toMatchObject({ almanacName: "Cached" });
  });

  it("shows only the pet card when there is no station and no cached planet", async () => {
    writeDataFile("pets.json", [petRecord({ portal: "2999999999AB" })]);
    signIn(user);
    expect(props(await open()).detail).toEqual({ id: "pet-1", origin: "pets" });
    expect(lookupAlmanacPlanets).not.toHaveBeenCalled();
  });

  it("shows the cached planet card when there is no station", async () => {
    writeDataFile("pets.json", [petRecord({ portal: "2999999999AB" })]);
    vi.mocked(readAlmanacResponse).mockResolvedValue(cachedPlanet as never);
    signIn(user);
    expect((props(await open()).detail as { planet: Record<string, unknown> }).planet).toMatchObject({
      planetPortal: "2999999999AB",
      almanacName: "Cached",
    });
  });
});

describe("taxi route", () => {
  it("provides meeting options from every owner's stations without exposing owner records", async () => {
    signIn(user);
    const element = props(await TaxiRoute());
    expect(element.kind).toBe("taxi");
    expect(element.taxiStations).toEqual(
      stationList.map((station) => ({
        id: `${station.ownerId}:${station.portal}:${station.galaxy}`,
        portal: station.portal,
        galaxy: station.galaxy,
        ...(station.name ? { name: station.name } : {}),
      })),
    );
    expect(readAllStationPortals).toHaveBeenCalled();
  });
});

describe("member guide route", () => {
  it("counts all stations and shows the member counters only to moderators", async () => {
    vi.mocked(readMissions).mockResolvedValue([makeMission(), makeMission({ id: "mission-2" })]);
    signIn(user);
    expect(props(await MemberGuideRoute())).toMatchObject({
      missionCount: 2,
      stationCount: 2,
      offlineCount: undefined,
      userCount: undefined,
    });
    signIn(admin);
    expect(props(await MemberGuideRoute())).toMatchObject({
      missionCount: 2,
      stationCount: 2,
      offlineCount: 1,
      userCount: 7,
    });
  });
});

describe("planets route", () => {
  const verdant = {
    lines: {
      headline: { word: "Verdant" },
      band: {
        type: { word: "Lush" },
        flora: { note: "19 plants" },
        fauna: { note: "0 species" },
        minerals: { word: "23" },
        size: { word: "Large" },
        star: { word: "Yellow" },
        economy: {
          word: "Trading",
          stars: 2.7,
          black_market: true,
          marks: [{}, { word: "Promising" }, { word: "Ignored" }],
        },
        conflict: { word: "Low" },
        race: { word: "Gek" },
        sentinels: { word: "Corrupted", ink: "exotic" },
      },
    },
    pictures: { disc: "/planets/verdant.png" },
    carries: [
      { name: "Copper", kind: "mineral" },
      { name: "Star Bulb", kind: "plant" },
      { name: "Gold", kind: "tradeable" },
      { name: "Copper", kind: "mineral" },
    ],
    paradise: true,
  };

  it("builds planet destinations from missions, stations and the almanac", async () => {
    const mission = makeMission({
      id: "m1",
      title: "Alpha",
      systemAddress: "1234567890AB",
      system: "",
      createdAt: "2026-01-05T00:00:00.000Z",
    });
    const hidden = makeMission({
      id: "m2",
      title: "Builders only",
      systemAddress: "3234567890AD",
      targetSpecialty: "builder",
    });
    vi.mocked(readMissions).mockResolvedValue([mission, hidden]);
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(
          targets.map(({ portal, galaxy }) => [
            `${portal}:${galaxy}`,
            portal === "1234567890AB" ? { planet: verdant, failed: false } : { planet: null, failed: false },
          ]),
        ),
    );
    signIn(user);

    const element = await PlanetsRoute();
    const { planets, almanacLookupFailed, offlineCount } = props(element) as {
      planets: Record<string, unknown>[];
      almanacLookupFailed: boolean;
      offlineCount?: number;
    };
    expect(almanacLookupFailed).toBe(false);
    expect(offlineCount).toBeUndefined();
    expect(planets).toHaveLength(1);
    expect(planets[0]).toMatchObject({
      id: "1234567890AB:0",
      title: "Alpha",
      planetPortal: "1234567890AB",
      planetNumber: 1,
      almanacName: "Verdant",
      imageUrl: "https://nmsalmanac.com/api/planets/verdant.png",
      planetType: "Lush",
      discoveryCounts: { flora: 19, fauna: 0, minerals: 23 },
      economyStars: 2,
      wealth: "Promising",
      plants: ["Star Bulb"],
      minerals: ["Copper"],
      valuables: ["Gold"],
      dissonant: true,
      paradise: true,
      blackMarket: true,
      createdAt: "2026-01-02T00:00:00.000Z",
      station: { portal: "1234567890AB", name: "Home Base", hasMissions: true, canCreateMission: false },
    });
    expect(planets[0].almanacSearchIndex).toContain("Verdant");
    expect(planets[0].almanacSearchIndex).not.toContain("Yellow");
    // La missione dei costruttori non è visibile all'esploratore: il pianeta resta senza titolo.
    expect(vi.mocked(lookupAlmanacPlanets).mock.calls[0][0]).toEqual(
      expect.arrayContaining([{ portal: "3234567890AD", galaxy: 0 }]),
    );
    // L'etichetta di sistema vuota viene completata con i dati dell'almanacco.
    expect(writeMissions).toHaveBeenCalledWith([
      expect.objectContaining({ id: "m1", system: "Yellow · Trading · Low · Gek", systemLabelFromAlmanac: true }),
      expect.objectContaining({ id: "m2", system: "" }),
    ]);
  });

  it("links each planet to its newest farm and survives unreadable farms", async () => {
    const farmRecord = (farmId: string, portal: string, createdAt: string) => ({
      id: farmId,
      name: farmId,
      portal,
      galaxy: 0,
      planetName: "Planet",
      resources: ["Copper"],
      ownerId: id.user,
      createdAt,
    });
    writeDataFile("farms.json", [
      farmRecord("older", "1234567890AB", "2026-01-01T00:00:00.000Z"),
      farmRecord("newest", "1234567890ab", "2026-03-01T00:00:00.000Z"),
      farmRecord("middle", "1234567890AB", "2026-02-01T00:00:00.000Z"),
    ]);
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(targets.map(({ portal, galaxy }) => [`${portal}:${galaxy}`, { planet: verdant, failed: false }])),
    );
    signIn(user);
    const planetsOf = async () =>
      (props(await PlanetsRoute()).planets as { planetPortal: string; farmId?: string }[]).map(
        ({ planetPortal, farmId }) => [planetPortal, farmId],
      );
    expect(await planetsOf()).toEqual([
      ["1234567890AB", "newest"],
      ["2234567890AB", undefined],
      ["1234567890AC", undefined],
      ["2234567890AC", undefined],
    ]);

    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(farmsStore, "readFarms").mockRejectedValueOnce(new Error("farms offline"));
    expect((await planetsOf()).every(([, farmId]) => farmId === undefined)).toBe(true);
    expect(error).toHaveBeenCalledWith("Unable to read farms", "farms offline");
    vi.spyOn(farmsStore, "readFarms").mockRejectedValueOnce("offline");
    expect((await planetsOf()).every(([, farmId]) => farmId === undefined)).toBe(true);
    expect(error).toHaveBeenLastCalledWith("Unable to read farms", "Unknown error");
    error.mockRestore();
    writeDataFile("farms.json", []);
  });

  it("links each planet to its newest pet and survives unreadable pets", async () => {
    const petRecord = (petId: string, portal: string, createdAt: string) => ({
      id: petId,
      name: petId,
      petType: "frost",
      classes: { combat: "S", agility: "A", health: "B" },
      portal,
      galaxy: 0,
      planetName: "Planet",
      ownerId: id.user,
      createdAt,
    });
    writeDataFile("pets.json", [
      petRecord("older", "1234567890AB", "2026-01-01T00:00:00.000Z"),
      petRecord("newest", "1234567890ab", "2026-03-01T00:00:00.000Z"),
      petRecord("middle", "1234567890AB", "2026-02-01T00:00:00.000Z"),
    ]);
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(targets.map(({ portal, galaxy }) => [`${portal}:${galaxy}`, { planet: verdant, failed: false }])),
    );
    signIn(user);
    const planetsOf = async () =>
      (props(await PlanetsRoute()).planets as { planetPortal: string; petId?: string }[]).map(
        ({ planetPortal, petId }) => [planetPortal, petId],
      );
    expect((await planetsOf())[0]).toEqual(["1234567890AB", "newest"]);
    expect((await planetsOf()).slice(1).every(([, petId]) => petId === undefined)).toBe(true);

    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(petsStore, "readPets").mockRejectedValueOnce(new Error("pets offline"));
    expect((await planetsOf()).every(([, petId]) => petId === undefined)).toBe(true);
    expect(error).toHaveBeenCalledWith("Unable to read pets", "pets offline");
    vi.spyOn(petsStore, "readPets").mockRejectedValueOnce("offline");
    expect((await planetsOf()).every(([, petId]) => petId === undefined)).toBe(true);
    expect(error).toHaveBeenLastCalledWith("Unable to read pets", "Unknown error");
    error.mockRestore();
    writeDataFile("pets.json", []);
  });

  it("marks station links according to whether the member can create a mission from the station", async () => {
    const hiddenMission = makeMission({
      id: "hidden-builder-mission",
      systemAddress: "1234567890AB",
      targetSpecialty: "builder",
    });
    vi.mocked(readMissions).mockResolvedValue([hiddenMission]);
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(
          targets.map(({ portal, galaxy }) => [
            `${portal}:${galaxy}`,
            portal === "1234567890AB" ? { planet: verdant, failed: false } : { planet: null, failed: false },
          ]),
        ),
    );
    signIn(user);

    const element = await PlanetsRoute();
    const { planets } = props(element) as { planets: Record<string, unknown>[] };
    expect(planets[0]).toMatchObject({
      station: { portal: "1234567890AB", hasMissions: true, canCreateMission: true },
    });
  });

  it("flags black hole, Atlas and gas giant systems on their planets", async () => {
    const addresses = ["007902304626", "007A02304626", "03EA02304626", "007802304626"];
    vi.mocked(readMissions).mockResolvedValue(
      addresses.map((systemAddress, index) => makeMission({ id: `feature-${index}`, systemAddress, system: "" })),
    );
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(targets.map(({ portal, galaxy }) => [`${portal}:${galaxy}`, { planet: verdant, failed: false }])),
    );
    signIn(moderator);

    const { planets } = props(await PlanetsRoute()) as { planets: { portal: string; systemFeature?: string }[] };
    const featureOf = (address: string) => [
      ...new Set(planets.filter((planet) => planet.portal === address).map((planet) => planet.systemFeature)),
    ];
    expect(featureOf("007902304626")).toEqual(["black-hole"]);
    expect(featureOf("007A02304626")).toEqual(["atlas"]);
    expect(featureOf("03EA02304626")).toEqual(["gas-giant"]);
    expect(featureOf("007802304626")).toEqual([undefined]);
  });

  describe("visited marks", () => {
    beforeEach(() => writeDataFile("planet-visits.json", {}));
    afterEach(() => writeDataFile("planet-visits.json", {}));
    const withMissions = (assignedMemberId: string | undefined) => {
      vi.mocked(readMissions).mockResolvedValue([
        makeMission({ id: "mine", systemAddress: "1234567890AB", assignedMemberId }),
        makeMission({ id: "other", systemAddress: "3234567890AD", assignedMemberId: id.builder }),
      ]);
      vi.mocked(lookupAlmanacPlanets).mockImplementation(
        async (targets) =>
          new Map(targets.map(({ portal, galaxy }) => [`${portal}:${galaxy}`, { planet: verdant, failed: false }])),
      );
    };
    const planetsOf = async () =>
      (props(await PlanetsRoute()) as { planets: { portal: string; planetPortal: string }[] }).planets as {
        portal: string;
        planetPortal: string;
        canMarkVisited?: boolean;
        visited?: boolean;
      }[];

    it("offers the checkbox on the planets of the explorer's own missions, with the stored state", async () => {
      withMissions(id.user);
      writeDataFile("planet-visits.json", { [id.user]: ["0:2234567890AB"], [id.builder]: ["0:1234567890AB"] });
      signIn(user);
      const planets = await planetsOf();
      const mine = planets.filter((planet) => planet.portal === "1234567890AB");
      expect(mine.map((planet) => [planet.planetPortal, planet.canMarkVisited, planet.visited])).toEqual([
        ["1234567890AB", true, false],
        ["2234567890AB", true, true],
      ]);
      expect(planets.filter((planet) => planet.portal === "3234567890AD").every((p) => !("canMarkVisited" in p))).toBe(
        true,
      );
    });

    it("offers it to builders but never to other specialties or unassigned missions", async () => {
      withMissions(id.builder);
      signIn(builder);
      expect((await planetsOf()).some((planet) => planet.canMarkVisited)).toBe(true);
      withMissions(id.plain);
      vi.mocked(readStationPortals).mockResolvedValue([]);
      signIn(plainUser);
      expect((await planetsOf()).some((planet) => "canMarkVisited" in planet)).toBe(false);
      withMissions(undefined);
      vi.mocked(readAllStationPortals).mockResolvedValue([]);
      signIn(user);
      expect((await planetsOf()).some((planet) => "canMarkVisited" in planet)).toBe(false);
    });

    it("offers it to the discoverer of a station whatever their specialty, only for that station's system", async () => {
      withMissions(id.builder);
      vi.mocked(readStationPortals).mockResolvedValue([{ portal: "1234567890AB", galaxy: 0 }]);
      signIn(plainUser);
      const planets = await planetsOf();
      expect(planets.filter((planet) => planet.canMarkVisited).map((planet) => planet.portal)).toEqual([
        "1234567890AB",
        "1234567890AB",
      ]);
    });

    it("logs a non-Error failure to read the stored marks and keeps the planets", async () => {
      withMissions(id.user);
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.spyOn(visitsStore, "readPlanetVisits").mockRejectedValue("unexpected");
      signIn(user);
      expect((await planetsOf()).some((planet) => planet.canMarkVisited)).toBe(true);
      expect(log).toHaveBeenCalledWith("Unable to read planet visits", "Unknown error");
    });

    it("keeps the planets and the checkbox when the stored marks cannot be read", async () => {
      withMissions(id.user);
      writeDataFile("planet-visits.json", "corrupted");
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      signIn(user);
      const planets = await planetsOf();
      expect(planets.some((planet) => planet.canMarkVisited && planet.visited === false)).toBe(true);
      expect(log).toHaveBeenCalledWith("Unable to read planet visits", "Invalid planet visit storage.");
    });
  });

  it("keeps the planets of a system whose special feature cannot be calculated", async () => {
    vi.mocked(readMissions).mockResolvedValue([makeMission({ systemAddress: "03EB02304626", system: "" })]);
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(targets.map(({ portal, galaxy }) => [`${portal}:${galaxy}`, { planet: verdant, failed: false }])),
    );
    signIn(moderator);

    const { planets } = props(await PlanetsRoute()) as { planets: { portal: string; systemFeature?: string }[] };
    expect(planets.filter((planet) => planet.portal === "03EB02304626")).not.toHaveLength(0);
    expect(planets.every((planet) => planet.systemFeature === undefined)).toBe(true);
  });

  it("flags failed almanac lookups and keeps the other planets", async () => {
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(
          targets.map(({ portal, galaxy }) => [
            `${portal}:${galaxy}`,
            portal.startsWith("1") ? { planet: verdant, failed: false } : { planet: null, failed: true },
          ]),
        ),
    );
    signIn(moderator);

    const element = await PlanetsRoute();
    const { planets, almanacLookupFailed, offlineCount, stationCount } = props(element) as {
      planets: unknown[];
      almanacLookupFailed: boolean;
      offlineCount?: number;
      stationCount: number;
    };
    expect(almanacLookupFailed).toBe(true);
    expect(planets).toHaveLength(2);
    expect(offlineCount).toBe(1);
    expect(stationCount).toBe(2);
    expect(writeMissions).not.toHaveBeenCalled();
  });

  it("tolerates sparse or unreadable almanac entries and a failed label update", async () => {
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ id: "m1", systemAddress: "1234567890AB", system: "", createdAt: "2026-01-01T00:00:00.000Z" }),
      makeMission({ id: "m2", systemAddress: "1234567890AC", system: "Named", createdAt: "2026-03-01T00:00:00.000Z" }),
    ]);
    const sparse = {
      lines: { band: { economy: { stars: "many" } } },
      pictures: { disc: "https://example.com/disc.png" },
      carries: "none",
      extra: null,
    };
    const unreadable = {
      get lines(): unknown {
        throw new Error("broken entry");
      },
    };
    const almanac: Record<string, Record<string, unknown>> = {
      "1234567890AB": verdant,
      "2234567890AB": sparse,
      "2234567890AC": unreadable,
    };
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(
          targets.map(({ portal, galaxy }) => [
            `${portal}:${galaxy}`,
            { planet: almanac[portal] ?? null, failed: false },
          ]),
        ),
    );
    vi.mocked(writeMissions).mockRejectedValueOnce(new Error("disk full"));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    signIn(user);

    const element = await PlanetsRoute();
    const { planets, almanacLookupFailed } = props(element) as {
      planets: Record<string, unknown>[];
      almanacLookupFailed: boolean;
    };
    // Solo la missione senza etichetta viene completata; il salvataggio fallito non blocca la pagina.
    expect(writeMissions).toHaveBeenCalledWith([
      expect.objectContaining({ id: "m1", system: "Yellow · Trading · Low · Gek" }),
      expect.objectContaining({ id: "m2", system: "Named" }),
    ]);
    expect(consoleError).toHaveBeenCalledWith("Unable to reconcile mission system labels", expect.any(Error));
    // La voce illeggibile conta come lookup fallito.
    expect(almanacLookupFailed).toBe(true);
    expect(planets.map((planet) => planet.planetPortal)).toEqual(["1234567890AB", "2234567890AB"]);
    // La stazione creata dopo la missione non sposta la data di scoperta.
    expect(planets[0].createdAt).toBe("2026-01-01T00:00:00.000Z");
    const sparsePlanet = planets[1];
    expect(sparsePlanet).toMatchObject({ plants: [], minerals: [], valuables: [], almanacFacts: [], systemFacts: [] });
    for (const key of ["imageUrl", "almanacName", "planetType", "economyStars"])
      expect(sparsePlanet).not.toHaveProperty(key);
    expect(sparsePlanet.almanacSearchIndex).toBe(
      "lines band pictures disc https://example.com/disc.png carries none extra",
    );
  });

  it("limits members without specialty to their own stations", async () => {
    signIn(plainUser);
    await PlanetsRoute();
    expect(readStationPortals).toHaveBeenCalledWith(id.plain);
    expect(readAllStationPortals).not.toHaveBeenCalled();
  });
});

describe("station map route parameters", () => {
  const highlightFor = async (params: { galaxy?: string; portal?: string }) => {
    signIn(user);
    return props(await StationMapRoute({ searchParams: Promise.resolve(params) })).highlight;
  };

  it("passes a valid galaxy and portal to the page, with the portal in uppercase", async () => {
    expect(await highlightFor({ galaxy: "255", portal: "1234567890ab" })).toEqual({
      portal: "1234567890AB",
      galaxy: 255,
    });
  });

  it.each([
    [{ galaxy: "256", portal: "1234567890AB" }],
    [{ galaxy: "-1", portal: "1234567890AB" }],
    [{ galaxy: "abc", portal: "1234567890AB" }],
    [{ galaxy: "2", portal: "not-a-portal" }],
    [{ galaxy: "2" }],
    [{ portal: "1234567890AB" }],
    [{}],
  ])("ignores incomplete or invalid parameters: %j", async (params) => {
    expect(await highlightFor(params)).toBeUndefined();
  });
});

describe("station map route", () => {
  it("lists every station for members with a specialty, with owner names", async () => {
    signIn(user);
    const element = await StationMapRoute();
    expect(element.type).toBe(StationMapPage);
    expect(props(element).stations).toEqual([
      {
        portal: "1234567890AB",
        galaxy: 0,
        name: "Home Base",
        ownerId: id.user,
        ownerName: user.nmsName || user.name,
        missionAvailable: true,
      },
      {
        portal: "1234567890AC",
        galaxy: 0,
        name: "",
        ownerId: id.builder,
        ownerName: builder.nmsName || builder.name,
        missionAvailable: true,
      },
    ]);
    expect(props(element).stationCount).toBe(2);
  });

  it("lists only their own stations for members without a specialty", async () => {
    signIn(plainUser);
    const element = await StationMapRoute();
    expect(props(element).stations).toEqual([
      expect.objectContaining({ portal: "1234567890AB", ownerId: plainUser.publicId }),
    ]);
  });

  it("gives managers the counters of the other sections and an empty owner name for unknown owners", async () => {
    signIn(moderator);
    vi.mocked(readAllStationPortals).mockResolvedValue([{ ...stationList[0], ownerId: "ghost" }]);
    const element = await StationMapRoute();
    expect(props(element).stations).toEqual([expect.objectContaining({ ownerId: "ghost", ownerName: "" })]);
    expect(props(element).userCount).toBe(7);
    expect(props(element).offlineCount).toBe(1);
  });
});

describe("leaderboard route", () => {
  it("credits stations, completed missions and tasks to approved members", async () => {
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({
        id: "m1",
        status: "completed",
        assignedMemberId: id.user,
        targetSpecialty: "explorer",
        systemAddress: "1234567890AB",
      }),
      makeMission({
        id: "m2",
        status: "completed",
        assignedMemberId: id.user,
        targetSpecialty: "builder",
        systemAddress: "1234567890AC",
      }),
      makeMission({ id: "m3", status: "in_progress", assignedMemberId: "ghost", systemAddress: "1234567890AD" }),
    ]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({
      "0:1234567890AB": ["mapped", "station_claimed", "data_error"],
      "0:1234567890AC": ["buildings_built"],
    });
    vi.mocked(readAlmanacCache).mockResolvedValue((portal) => (portal === "1234567890AB" ? {} : null));
    signIn(user);

    const element = await LeaderboardRoute();
    const boards = props(element).boards as LeaderboardBoard[];
    const board = (id: string) => boards.find((item) => item.id === id)!;
    expect(board("alliance_stats").stats).toEqual([
      { label: "leaderboard.stat_stations", value: 2 },
      { label: "leaderboard.stat_missions", value: 3 },
      { label: "leaderboard.stat_missions_completed", value: 2 },
      { label: "leaderboard.stat_tasks", value: 3 },
      { label: "leaderboard.stat_planets", value: 1 },
      { label: "leaderboard.stat_farms", value: 0 },
      { label: "leaderboard.stat_pets", value: 0 },
      { label: "leaderboard.stat_members", value: 5 },
    ]);
    expect(
      board("stations")
        .entries.map((entry) => [entry.publicId, entry.count])
        .sort(),
    ).toEqual(
      [
        [id.builder, 1],
        [id.user, 1],
      ].sort(),
    );
    expect(board("missions").entries.map((entry) => [entry.publicId, entry.count])).toEqual([[id.user, 2]]);
    expect([board("stations").accent, board("missions").accent, board("planets_visited").accent]).toEqual([
      "stations",
      "missions",
      "planets",
    ]);
    const section = (role: string, task: string) => board(`${role}_tasks`).sections!.find((item) => item.id === task)!;
    expect(section("explorer", "mapped").entries.map((entry) => entry.publicId)).toEqual([id.user]);
    expect(section("explorer", "mapped").title).toBe("leaderboard.task_mapped");
    // Nessuna missione ranger copre la stazione riscattata: il merito va al proprietario della stazione.
    expect(section("ranger", "station_claimed").entries.map((entry) => entry.publicId)).toEqual([id.user]);
    // La missione costruttori su 1234567890AC dà il merito all'assegnatario, non al proprietario della stazione.
    expect(section("builder", "buildings_built").entries.map((entry) => entry.publicId)).toEqual([id.user]);
    expect(props(element)).toMatchObject({ stationCount: 1, offlineCount: undefined });
  });

  it("splits the weekly board by specialty and keeps the previous weeks, newest first", async () => {
    const now = new Date();
    const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ id: "w1", status: "completed", assignedMemberId: id.user, completedAt: now.toISOString() }),
      makeMission({ id: "w2", status: "completed", assignedMemberId: id.user, completedAt: now.toISOString() }),
      makeMission({ id: "w3", status: "completed", assignedMemberId: id.builder, completedAt: lastWeek.toISOString() }),
      makeMission({ id: "w4", status: "completed", assignedMemberId: id.builder }),
      makeMission({
        id: "w5",
        status: "completed",
        assignedMemberId: "00000000-0000-4000-8000-000000000009",
        completedAt: now.toISOString(),
      }),
      makeMission({ id: "w6", status: "in_progress", assignedMemberId: id.builder }),
      // Claimed but not started: it is not in progress.
      makeMission({ id: "w7", status: "pending", assignedMemberId: id.builder }),
    ]);
    const rangerDone = ["station_claimed", "system_scanned", "renamed", "system_data_uploaded"] as const;
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({
      "0:1234567890A1": [...rangerDone],
      // The Explorer's scan covers the two Ranger scan tasks.
      "0:1234567890A2": ["station_claimed", "mapped", "renamed"],
      "0:1234567890A3": [...rangerDone],
      "0:1234567890A4": [...rangerDone],
      "0:1234567890A5": [...rangerDone],
      // Discovered this week but not finished: it does not count yet.
      "0:1234567890A6": ["station_claimed", "system_scanned", "renamed"],
    });
    vi.mocked(readAlmanacCache).mockResolvedValue(() => null);
    // Rangers are ranked by the stations they discovered and finished in the week, never by missions.
    const ranger = makeMember({
      publicId: "00000000-0000-4000-8000-000000000009",
      email: "ranger@example.com",
      name: "Ranger",
      specialty: "ranger",
    });
    seedMembers([admin, moderator, user, builder, plainUser, pending, blocked, offline, ranger]);
    const station = (portal: string, ownerId: string, createdAt?: string): OwnedStationPortal => ({
      portal,
      galaxy: 0,
      ownerId,
      ...(createdAt ? { createdAt } : {}),
    });
    vi.mocked(readAllStationPortals).mockResolvedValue([
      station("1234567890A1", ranger.publicId, now.toISOString()),
      station("1234567890A2", ranger.publicId, now.toISOString()),
      station("1234567890A3", ranger.publicId, lastWeek.toISOString()),
      station("1234567890A4", ranger.publicId),
      station("1234567890A5", id.builder, now.toISOString()),
      station("1234567890A6", ranger.publicId, now.toISOString()),
      station("1234567890A7", ranger.publicId, now.toISOString()),
      // Unfinished but registered last week or undated: not part of this week's open work.
      station("1234567890A8", ranger.publicId, lastWeek.toISOString()),
      station("1234567890A9", ranger.publicId),
    ]);
    signIn(user);
    const boards = props(await LeaderboardRoute()).boards as LeaderboardBoard[];
    // The weekly board comes first, before the alliance statistics.
    expect(boards[0].id).toBe("missions_week");
    const board = boards[0];
    expect(board).toMatchObject({
      title: "leaderboard.board_missions_week",
      accent: "missions",
      showAll: true,
      wide: true,
    });
    expect(board.weeks).toHaveLength(2);
    const [current, previous] = board.weeks!;
    expect(Date.parse(current.start)).toBeGreaterThan(Date.parse(previous.start));
    expect(current.sections.map((section) => [section.id, section.role])).toEqual([
      ["ranger", "ranger"],
      ["builder", "builder"],
      ["explorer", "explorer"],
    ]);
    const section = (week: typeof current, role: string) => week.sections.find((item) => item.id === role)!;
    expect(section(current, "ranger").entries.map((entry) => [entry.publicId, entry.count])).toEqual([
      [ranger.publicId, 2],
    ]);
    expect(section(previous, "ranger").entries.map((entry) => [entry.publicId, entry.count])).toEqual([
      [ranger.publicId, 1],
    ]);
    expect(section(current, "ranger")).toMatchObject({ caption: "leaderboard.count_stations_complete_current" });
    expect(section(current, "builder")).toMatchObject({ caption: "leaderboard.count_missions_current" });
    expect(section(previous, "builder")).toMatchObject({ caption: "leaderboard.count_missions" });
    // Open work is today's: only the current week carries it.
    expect(section(current, "ranger").entries[0].open).toBe(2);
    expect(section(current, "builder").entries[0].open).toBe(1);
    expect(section(previous, "ranger").entries[0].open).toBe(0);
    expect(section(previous, "builder").entries[0].open).toBe(0);
    expect(section(current, "builder").entries.map((entry) => [entry.publicId, entry.count])).toEqual([
      [id.builder, 0],
    ]);
    expect(section(previous, "builder").entries.map((entry) => [entry.publicId, entry.count])).toEqual([
      [id.builder, 1],
    ]);
    // Approved members only, offline profiles included, each in the box of their specialty.
    const explorers = section(current, "explorer").entries;
    expect(explorers[0]).toMatchObject({ publicId: id.user, count: 2 });
    expect(explorers.slice(1).every((entry) => entry.count === 0)).toBe(true);
    const listed = current.sections.flatMap((item) => item.entries.map((entry) => entry.publicId));
    expect(listed).toContain(id.offline);
    expect(listed).not.toContain(id.plain);
    expect(listed).not.toContain(id.pending);
    expect(listed).not.toContain(id.blocked);
  });

  it("lists a member's week, with detail links only where the viewer may open them", async () => {
    const now = new Date().toISOString();
    const ranger = makeMember({
      publicId: "00000000-0000-4000-8000-000000000009",
      email: "ranger@example.com",
      name: "Ranger",
      specialty: "ranger",
    });
    seedMembers([admin, moderator, user, builder, plainUser, pending, blocked, offline, ranger]);
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ id: "done", status: "completed", assignedMemberId: id.builder, completedAt: now, notes: "secret" }),
      makeMission({ id: "open", status: "in_progress", assignedMemberId: id.builder }),
      makeMission({ id: "other", status: "in_progress", assignedMemberId: id.user }),
    ]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({});
    vi.mocked(readPlanetSystemStatusAuthors).mockResolvedValue({});
    vi.mocked(readAllStationPortals).mockResolvedValue([
      { portal: "1234567890A1", galaxy: 0, ownerId: ranger.publicId, createdAt: now },
    ]);
    const open = async (memberId: string, week?: string) =>
      props(
        await MemberWeekRoute({ params: Promise.resolve({ memberId }), searchParams: Promise.resolve({ week }) }),
      ) as unknown as Parameters<typeof MemberWeekPage>[0];

    signIn(plainUser);
    const builderWeek = await open(id.builder, "not-a-week");
    expect(builderWeek.week.current).toBe(true);
    expect(builderWeek.completedMissions?.map((item) => item.mission.id)).toEqual(["done"]);
    expect(builderWeek.openMissions?.map((item) => item.mission.id)).toEqual(["open"]);
    expect(builderWeek.completedMissions?.[0].mission.notes).toBe("secret");
    expect(builderWeek.completedMissions?.[0].canOpenDetail).toBe(false);
    expect(builderWeek.completedStations).toBeUndefined();

    const rangerWeek = await open(ranger.publicId);
    expect(rangerWeek.openStations?.map((item) => [item.station.portal, item.canOpenDetail])).toEqual([
      ["1234567890A1", false],
    ]);
    expect(rangerWeek.completedStations).toEqual([]);

    signIn(user);
    expect((await open(ranger.publicId)).openStations?.[0].canOpenDetail).toBe(true);

    // Staff get the alliance totals; a station with a planet on file shows its data.
    signIn(moderator);
    vi.mocked(readAlmanacResponses).mockResolvedValue({
      "1234567890A1": [{ galaxy: 0, response: { lines: {}, pictures: { disc: "disc.png" }, extra: true } }],
    });
    const staffView = await open(ranger.publicId);
    expect(staffView).toMatchObject({ stationCount: 1, subject: { isViewer: false } });
    expect(staffView.userCount).toBeGreaterThan(0);
    expect(staffView.openStations?.[0].station.planet?.response).toEqual({ lines: {}, pictures: { disc: "disc.png" } });

    // Missing names and references fall back instead of breaking the cards.
    const nameless = makeMember({
      publicId: "00000000-0000-4000-8000-000000000010",
      email: "nameless@example.com",
      name: "nameless@example.com",
      nmsName: "",
      specialty: "ranger",
    });
    seedMembers([admin, moderator, user, builder, plainUser, pending, blocked, offline, ranger, nameless]);
    vi.mocked(readAllStationPortals).mockResolvedValue([
      { portal: "1234567890A1", galaxy: 0, ownerId: nameless.publicId, createdAt: now },
    ]);
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ id: "here", systemAddress: "1234567890A1", assignedMemberId: undefined }),
    ]);
    signIn(plainUser);
    const namelessWeek = await open(nameless.publicId);
    expect(namelessWeek.subject.name).toBe("");
    expect(namelessWeek.openStations?.[0].station).toMatchObject({ ownerName: "Former member", hasMissions: true });

    for (const missing of ["nobody", id.plain, id.pending]) await expect(open(missing)).rejects.toThrow();
  });

  it("gates a member's week like every other page", async () => {
    seedMembers([admin, moderator, user, builder, plainUser, pending, blocked, offline]);
    const open = () => MemberWeekRoute({ params: Promise.resolve({ memberId: id.builder }) });

    signInAs(null);
    expect((await open()).type).toBe(LoginScreen);
    signIn(offline);
    expect((await open()).type).toBe(LoginScreen);
    signIn(pending);
    expect((await open()).type).toBe(PendingApproval);
    vi.stubEnv("AUTH_SECRET", "");
    expect(props(await open()).missingConfiguration).toContain("AUTH_SECRET");
  });

  it("opens the leaderboard on the requested week and skips stations without an owner", async () => {
    vi.mocked(readMissions).mockResolvedValue([]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({});
    vi.mocked(readAlmanacCache).mockResolvedValue(() => null);
    vi.mocked(readAllStationPortals).mockResolvedValue([
      { portal: "1234567890A1", galaxy: 0, ownerId: "", createdAt: new Date().toISOString() },
    ]);
    signIn(user);
    const element = await LeaderboardRoute({ searchParams: Promise.resolve({ week: "2026-12-13" }) });
    expect(props(element).initialWeek).toBe("2026-12-13");
  });

  it("ranks members by the planets they visited, counting only approved members", async () => {
    vi.mocked(readMissions).mockResolvedValue([]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({});
    vi.mocked(readAlmanacCache).mockResolvedValue(() => null);
    writeDataFile("planet-visits.json", {
      [id.user]: ["0:1234567890AB", "0:2234567890AB", "0:3234567890AB"],
      [id.builder]: ["0:1234567890AB"],
      [id.pending]: ["0:1234567890AB", "0:2234567890AB"],
      ghost: ["0:1234567890AB"],
    });
    signIn(user);
    const board = (props(await LeaderboardRoute()).boards as LeaderboardBoard[]).find(
      (item) => item.id === "planets_visited",
    )!;
    expect(board).toMatchObject({ title: "leaderboard.board_planets_visited", accent: "planets" });
    expect(board.entries.map((entry) => [entry.publicId, entry.count])).toEqual([
      [id.user, 3],
      [id.builder, 1],
    ]);
    writeDataFile("planet-visits.json", {});
  });

  it("ranks approved farm owners and counts unassigned farms only in the alliance total", async () => {
    vi.mocked(readMissions).mockResolvedValue([]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({});
    vi.mocked(readAlmanacCache).mockResolvedValue(() => null);
    const farm = (farmId: string, ownerId: string | null) => ({
      id: farmId,
      name: farmId,
      portal: "1234567890AB",
      galaxy: 0,
      planetName: "Planet",
      resources: ["Copper"],
      ownerId,
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    writeDataFile("farms.json", [
      farm("f1", id.user),
      farm("f2", id.user),
      farm("f3", id.builder),
      farm("f4", id.pending),
      farm("f5", null),
    ]);
    signIn(user);
    const boards = props(await LeaderboardRoute()).boards as LeaderboardBoard[];
    const board = boards.find((item) => item.id === "farms")!;
    expect(board).toMatchObject({ title: "leaderboard.board_farms", accent: "farms" });
    expect(board.entries.map((entry) => [entry.publicId, entry.count])).toEqual([
      [id.user, 2],
      [id.builder, 1],
    ]);
    expect(boards.find((item) => item.id === "alliance_stats")!.stats).toContainEqual({
      label: "leaderboard.stat_farms",
      value: 5,
    });
    writeDataFile("farms.json", []);
  });

  it("ranks approved members by the pets they discovered and counts every pet in the alliance total", async () => {
    vi.mocked(readMissions).mockResolvedValue([]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({});
    vi.mocked(readAlmanacCache).mockResolvedValue(() => null);
    const pet = (petId: string, ownerId: string | null) => ({
      id: petId,
      name: petId,
      petType: "frost",
      classes: { combat: "S", agility: "A", health: "B" },
      portal: "1234567890AB",
      galaxy: 0,
      planetName: "Planet",
      ownerId,
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    writeDataFile("pets.json", [
      pet("p1", id.user),
      pet("p2", id.user),
      pet("p3", id.builder),
      pet("p4", id.pending),
      pet("p5", null),
    ]);
    signIn(user);
    const boards = props(await LeaderboardRoute()).boards as LeaderboardBoard[];
    const board = boards.find((item) => item.id === "pets")!;
    expect(board).toMatchObject({ title: "leaderboard.board_pets", accent: "pets" });
    expect(boards.map((item) => item.id).slice(boards.findIndex((item) => item.id === "farms"))).toEqual([
      "farms",
      "pets",
      "ranger_tasks",
      "explorer_tasks",
      "builder_tasks",
    ]);
    expect(board.entries.map((entry) => [entry.publicId, entry.count])).toEqual([
      [id.user, 2],
      [id.builder, 1],
    ]);
    expect(boards.find((item) => item.id === "alliance_stats")!.stats).toContainEqual({
      label: "leaderboard.stat_pets",
      value: 5,
    });
    writeDataFile("pets.json", []);
  });

  it("keeps the leaderboard when the stored pets cannot be read", async () => {
    vi.mocked(readMissions).mockResolvedValue([]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({});
    vi.mocked(readAlmanacCache).mockResolvedValue(() => null);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(petsStore, "readPets").mockRejectedValueOnce("unexpected").mockRejectedValueOnce(new Error("disk"));
    signIn(user);
    for (const message of ["Unknown error", "disk"]) {
      const boards = props(await LeaderboardRoute()).boards as LeaderboardBoard[];
      expect(boards.find((item) => item.id === "pets")!.entries).toEqual([]);
      expect(boards.find((item) => item.id === "alliance_stats")!.stats).toContainEqual({
        label: "leaderboard.stat_pets",
        value: 0,
      });
      expect(log).toHaveBeenLastCalledWith("Unable to read pets", message);
    }
  });

  it("keeps the leaderboard when the stored farms cannot be read", async () => {
    vi.mocked(readMissions).mockResolvedValue([]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({});
    vi.mocked(readAlmanacCache).mockResolvedValue(() => null);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(farmsStore, "readFarms").mockRejectedValueOnce("unexpected").mockRejectedValueOnce(new Error("disk"));
    signIn(user);
    for (const message of ["Unknown error", "disk"]) {
      const boards = props(await LeaderboardRoute()).boards as LeaderboardBoard[];
      expect(boards.find((item) => item.id === "farms")!.entries).toEqual([]);
      expect(boards.find((item) => item.id === "alliance_stats")!.stats).toContainEqual({
        label: "leaderboard.stat_farms",
        value: 0,
      });
      expect(log).toHaveBeenLastCalledWith("Unable to read farms", message);
    }
  });

  it("keeps the leaderboard when the stored visits cannot be read", async () => {
    vi.mocked(readMissions).mockResolvedValue([]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({});
    vi.mocked(readAlmanacCache).mockResolvedValue(() => null);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(visitsStore, "readPlanetVisitCounts")
      .mockRejectedValueOnce("unexpected")
      .mockRejectedValueOnce(new Error("disk"));
    signIn(user);
    for (const message of ["Unknown error", "disk"]) {
      const board = (props(await LeaderboardRoute()).boards as LeaderboardBoard[]).find(
        (item) => item.id === "planets_visited",
      )!;
      expect(board.entries).toEqual([]);
      expect(log).toHaveBeenLastCalledWith("Unable to read planet visits", message);
    }
  });

  it("credits a task once, names members without NMS name and skips invalid systems", async () => {
    const unnamed = makeMember({ publicId: "00000000-0000-4000-8000-000000000009", nmsName: "", name: "Zed" });
    seedMembers([admin, moderator, user, unnamed]);
    vi.mocked(readAllStationPortals).mockResolvedValue([]);
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ id: "m1", status: "completed", assignedMemberId: unnamed.publicId, systemAddress: "1234567890AB" }),
      makeMission({ id: "m2", status: "completed", assignedMemberId: id.user, systemAddress: "1234567890AB" }),
      makeMission({ id: "m3", assignedMemberId: id.user, systemAddress: "1234567890AB", galaxy: 1 }),
      makeMission({ id: "m4", systemAddress: "XYZ" }),
    ]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({ "0:1234567890AB": ["mapped"] });
    vi.mocked(readAlmanacCache).mockResolvedValue((_portal, galaxy) => (galaxy === 0 ? {} : null));
    signIn(moderator);

    const boards = props(await LeaderboardRoute()).boards as LeaderboardBoard[];
    const board = (boardId: string) => boards.find((item) => item.id === boardId)!;
    const mapped = board("explorer_tasks").sections!.find((item) => item.id === "mapped")!;
    expect(mapped.entries.map((entry) => [entry.publicId, entry.name, entry.count])).toEqual([
      [unnamed.publicId, "Zed", 1],
    ]);
    expect(board("missions").entries.map((entry) => [entry.name, entry.count])).toEqual([
      [user.nmsName, 1],
      ["Zed", 1],
    ]);
    // L'indirizzo non valido non blocca il conteggio: restano i due pianeti in cache del sistema in Euclid.
    expect(board("alliance_stats").stats).toContainEqual({ label: "leaderboard.stat_planets", value: 2 });
  });

  it("credits Ranger tasks to whoever checked them first", async () => {
    vi.mocked(readAllStationPortals).mockResolvedValue([
      { ...stationList[0], portal: "1234567890AB", galaxy: 0, ownerId: id.builder },
      { ...stationList[0], portal: "1234567890AC", galaxy: 0, ownerId: id.builder },
    ]);
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ id: "m1", assignedMemberId: id.user, targetSpecialty: "ranger", systemAddress: "1234567890AB" }),
    ]);
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({
      "0:1234567890AB": ["station_claimed", "renamed"],
      "0:1234567890AC": ["mapped", "system_scanned"],
    });
    vi.mocked(readPlanetSystemStatusAuthors).mockResolvedValue({
      "0:1234567890AB": { renamed: { memberId: id.builder, as: "discoverer" } },
      // An author on a task covered by the Explorer earns nothing.
      "0:1234567890AC": { system_scanned: { memberId: id.user, as: "ranger" } },
    });
    signIn(moderator);

    const boards = props(await LeaderboardRoute()).boards as LeaderboardBoard[];
    const section = (task: string) =>
      boards.find((item) => item.id === "ranger_tasks")!.sections!.find((item) => item.id === task)!;
    expect(section("renamed").entries.map((entry) => entry.publicId)).toEqual([id.builder]);
    expect(section("station_claimed").entries.map((entry) => entry.publicId)).toEqual([id.user]);
    expect(section("system_scanned").entries).toEqual([]);
    vi.mocked(readPlanetSystemStatusAuthors).mockResolvedValue({});
  });
});

describe("events routes", () => {
  const storedEvent = {
    id: "e1",
    type: "market",
    title: "Market",
    description: "Eggs",
    startsAt: "2026-12-05T20:00:00.000Z",
    location: { kind: "portal", portal: "1234567890AB", galaxy: 0 },
    creatorId: id.user,
    createdAt: "2026-11-01T00:00:00.000Z",
  };

  it("passes the visible stations and the sidebar counters by role", async () => {
    signIn(user);
    expect(props(await EventsRoute())).toMatchObject({
      detail: undefined,
      stationCount: 1,
      userCount: undefined,
      offlineCount: undefined,
      stations: [
        { id: stationId(stationList[0]), portal: "1234567890AB", galaxy: 0, name: "Home Base" },
        { id: stationId(stationList[1]), portal: "1234567890AC", galaxy: 0 },
      ],
    });
    signIn(moderator);
    expect(props(await EventsRoute())).toMatchObject({ stationCount: 2, userCount: 7, offlineCount: 1 });
  });

  it("opens an existing event with its origin and returns 404 otherwise", async () => {
    writeDataFile("events.json", [storedEvent]);
    signIn(user);
    const element = await EventDetailRoute({
      params: Promise.resolve({ id: "e1" }),
      searchParams: Promise.resolve({ from: "stations" }),
    });
    expect(props(element).detail).toEqual({ id: "e1", origin: "stations" });
    const direct = await EventDetailRoute({ params: Promise.resolve({ id: "e1" }) });
    expect(props(direct).detail).toEqual({ id: "e1", origin: "events" });
    await expect(EventDetailRoute({ params: Promise.resolve({ id: "missing" }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("planets route with many stations", () => {
  // More than a page of systems: station 0 is the oldest one.
  const many: OwnedStationPortal[] = Array.from({ length: 25 }, (_, index) => ({
    portal: `1${(index + 1).toString(16).padStart(3, "0")}567890AB`.toUpperCase(),
    galaxy: 0,
    ownerId: id.user,
    createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
  }));

  beforeEach(() => {
    signIn(moderator);
    vi.mocked(readAllStationPortals).mockResolvedValue(many);
    vi.mocked(lookupAlmanacPlanets).mockClear();
  });

  it("renders the newest systems from the cache and promises all of them", async () => {
    const element = await PlanetsRoute();

    const { allDestinations } = props(element) as { allDestinations: Promise<unknown> };
    await expect(allDestinations).resolves.toEqual({ planets: [], almanacLookupFailed: false });
    const [first, all] = vi.mocked(lookupAlmanacPlanets).mock.calls;
    expect(first[1]).toEqual({ cacheOnly: true });
    expect(first[0].length).toBeLessThan(all[0].length);
    expect(first[0].map((planet) => planet.portal.slice(1))).not.toContain(many[0].portal.slice(1));
  });

  it("promises null when all of them cannot be loaded", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(lookupAlmanacPlanets).mockResolvedValueOnce(new Map()).mockRejectedValueOnce(new Error("offline"));

    const element = await PlanetsRoute();

    await expect((props(element) as { allDestinations: Promise<unknown> }).allDestinations).resolves.toBeNull();
    expect(logError).toHaveBeenCalledWith("Unable to load all planets", expect.any(Error));
  });
});

describe("orphaned stations and missions", () => {
  // Their owner is not an approved member: only moderators and admins see them.
  const orphanStation: OwnedStationPortal = { portal: "1234567890AD", galaxy: 0, ownerId: "gone-owner" };
  const orphanMission = () =>
    makeMission({ id: "orphan-mission", systemAddress: "1234567890AD", stationOwnerMemberId: "gone-owner" });

  beforeEach(() => {
    vi.mocked(readAllStationPortals).mockResolvedValue([...stationList, orphanStation]);
    vi.mocked(readMissions).mockResolvedValue([orphanMission()]);
  });

  it("does not open the station details of an orphaned station for members", async () => {
    const open = () => StationDetailRoute({ params: Promise.resolve({ id: stationId(orphanStation) }) });
    signIn(user);
    await expect(open()).rejects.toThrow("NEXT_NOT_FOUND");
    signIn(moderator);
    expect((await open()).type).toBe(StationsPage);
  });

  it("counts the orphaned stations of the Stations page for moderators only", async () => {
    signIn(user);
    expect(props(await StationsRoute({ searchParams: Promise.resolve({}) })).sidebarStationCount).toBe(2);
    signIn(moderator);
    expect(props(await StationsRoute({ searchParams: Promise.resolve({}) })).sidebarStationCount).toBe(3);
  });

  it("does not open the details of an orphaned mission for members", async () => {
    const open = () => MissionDetailRoute({ params: Promise.resolve({ id: "orphan-mission" }) });
    signIn(user);
    await expect(open()).rejects.toThrow("NEXT_NOT_FOUND");
    signIn(moderator);
    expect(props(await open())).toMatchObject({ detail: { missionId: "orphan-mission" } });
  });

  it("leaves orphaned stations out of the planets and the map for members", async () => {
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(
          targets.map(({ portal, galaxy }) => [
            `${portal}:${galaxy}`,
            { planet: { lines: { headline: { word: "Verdant" } }, pictures: { disc: "/p.png" } }, failed: false },
          ]),
        ),
    );
    const planetIds = async () =>
      (props(await PlanetsRoute()).planets as { id: string }[]).map((planet) => planet.id.split(":")[0]);
    signIn(user);
    expect(await planetIds()).not.toContain("1234567890AD");
    expect((props(await StationMapRoute()).stations as { portal: string }[]).map((s) => s.portal)).not.toContain(
      "1234567890AD",
    );
    signIn(moderator);
    expect(await planetIds()).toContain("1234567890AD");
    expect((props(await StationMapRoute()).stations as { portal: string }[]).map((s) => s.portal)).toContain(
      "1234567890AD",
    );
  });

  it("lets the assignee open an orphaned mission, without the orphaned station", async () => {
    vi.mocked(readMissions).mockResolvedValue([{ ...orphanMission(), assignedMemberId: id.user }]);
    signIn(user);
    const element = await MissionDetailRoute({ params: Promise.resolve({ id: "orphan-mission" }) });
    expect(props(element)).toMatchObject({
      detail: { station: null, system: { portal: "1234567890AD", galaxy: 0 }, missionId: "orphan-mission" },
    });
    signIn(builder);
    await expect(MissionDetailRoute({ params: Promise.resolve({ id: "orphan-mission" }) })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("keeps the system of an orphaned mission in the planets of its assignee", async () => {
    vi.mocked(readMissions).mockResolvedValue([{ ...orphanMission(), assignedMemberId: id.user }]);
    vi.mocked(lookupAlmanacPlanets).mockImplementation(
      async (targets) =>
        new Map(
          targets.map(({ portal, galaxy }) => [
            `${portal}:${galaxy}`,
            { planet: { lines: { headline: { word: "Verdant" } }, pictures: { disc: "/p.png" } }, failed: false },
          ]),
        ),
    );
    const planetPortals = async () =>
      (props(await PlanetsRoute()).planets as { id: string }[]).map((planet) => planet.id.split(":")[0]);
    signIn(user);
    expect(await planetPortals()).toContain("1234567890AD");
    signIn(builder);
    expect(await planetPortals()).not.toContain("1234567890AD");
  });

  it("hides the missions of an orphaned station owner from the member week, but not from the assignee", async () => {
    vi.mocked(readPlanetSystemStatuses).mockResolvedValue({});
    vi.mocked(readPlanetSystemStatusAuthors).mockResolvedValue({});
    vi.mocked(readMissions).mockResolvedValue([
      makeMission({ id: "fine", status: "in_progress", assignedMemberId: id.builder }),
      { ...orphanMission(), status: "in_progress", assignedMemberId: id.builder },
    ]);
    const openIds = async () =>
      (
        props(
          await MemberWeekRoute({
            params: Promise.resolve({ memberId: id.builder }),
            searchParams: Promise.resolve({}),
          }),
        ) as unknown as Parameters<typeof MemberWeekPage>[0]
      ).openMissions?.map((item) => item.mission.id);
    signIn(user);
    expect(await openIds()).toEqual(["fine"]);
    signIn(builder);
    expect(await openIds()).toEqual(["fine", "orphan-mission"]);
    signIn(moderator);
    expect(await openIds()).toEqual(["fine", "orphan-mission"]);
  });
});
