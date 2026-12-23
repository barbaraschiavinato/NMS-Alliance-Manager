import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Mission } from "@/lib/missions/missions";
import { signInAs } from "../../helpers/auth";
import { jsonRequest } from "../../helpers/http";
import { makeMember, seedMembers } from "../../helpers/members";
import {
  OTHER_PORTAL,
  PORTAL,
  SAME_SYSTEM_OTHER_PLANET,
  THIRD_PORTAL,
  corruptDataFile,
  missionInput,
  readStoredMissions,
  resetData,
  seedMissions,
  seedStations,
  storedMission,
} from "./fixtures";

vi.mock("@/auth", async () => (await import("../../helpers/auth")).authMock);

const { GET, POST } = await import("@/app/api/missions/route");

const post = (body: unknown) => POST(jsonRequest("/api/missions", "POST", body));

beforeEach(() => {
  resetData();
  signInAs(null);
});

describe("GET /api/missions", () => {
  const explorer = makeMember({ specialty: "explorer" });
  const builder = makeMember({ specialty: "builder" });
  const moderator = makeMember({ role: "moderator", specialty: "ranger" });
  const simpleAdmin = makeMember({ role: "admin", specialty: "ranger", simpleView: true });
  const missions = {
    forAll: storedMission({ title: "All", targetSpecialty: "all" }),
    forExplorer: storedMission({ title: "Explorer", targetSpecialty: "explorer", systemAddress: OTHER_PORTAL }),
    forBuilder: storedMission({ title: "Builder", targetSpecialty: "builder" }),
    assignedToExplorer: storedMission({
      title: "Mine",
      targetSpecialty: "explorer",
      systemAddress: THIRD_PORTAL,
      assignedMemberId: explorer.publicId,
    }),
    assignedToOther: storedMission({ title: "Taken", targetSpecialty: "explorer", assignedMemberId: builder.publicId }),
  };

  beforeEach(() => {
    seedMembers([explorer, builder, moderator, simpleAdmin]);
    seedMissions(Object.values(missions));
  });

  it("requires a session", async () => {
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it.each([
    ["pending", makeMember({ membershipStatus: "pending" })],
    ["blocked", makeMember({ membershipStatus: "blocked" })],
    ["offline", makeMember({ offline: true })],
  ])("rejects %s members", async (_label, member) => {
    seedMembers([member]);
    signInAs(member);
    expect((await GET()).status).toBe(401);
  });

  it("shows users only missions for their specialty that are free or assigned to them", async () => {
    signInAs(explorer);
    const res = await GET();
    expect(res.status).toBe(200);
    const titles = ((await res.json()) as Mission[]).map((mission) => mission.title).sort();
    expect(titles).toEqual(["All", "Explorer", "Mine"]);
  });

  it("resolves derived names from members", async () => {
    signInAs(explorer);
    const body = (await (await GET()).json()) as Mission[];
    expect(body.find((mission) => mission.title === "Mine")?.assignedTo).toBe(explorer.nmsName);
  });

  it("shows moderators every mission", async () => {
    signInAs(moderator);
    const body = (await (await GET()).json()) as Mission[];
    expect(body).toHaveLength(Object.keys(missions).length);
  });

  describe("orphaned missions", () => {
    const orphan = storedMission({
      title: "Orphan",
      targetSpecialty: "all",
      systemAddress: OTHER_PORTAL,
      stationOwnerMemberId: "removed-member",
    });
    const orphanAssigned = storedMission({
      title: "Orphan assigned",
      targetSpecialty: "explorer",
      systemAddress: THIRD_PORTAL,
      assignedMemberId: "removed-member",
    });
    const scopedGet = (query: string) => GET(new Request(`http://localhost/api/missions?${query}`));

    beforeEach(() => {
      seedMissions([...Object.values(missions), orphan, orphanAssigned]);
      seedStations([
        { portal: OTHER_PORTAL, galaxy: 0, ownerId: builder.publicId },
        { portal: THIRD_PORTAL, galaxy: 0, ownerId: builder.publicId },
      ]);
    });

    it("shows them to moderators only, marked as orphaned", async () => {
      signInAs(moderator);
      const body = (await (await GET()).json()) as Mission[];
      expect(body.filter((mission) => mission.orphaned).map((mission) => mission.title)).toEqual([
        "Orphan",
        "Orphan assigned",
      ]);
      for (const member of [explorer, builder, simpleAdmin]) {
        signInAs(member);
        const visible = (await (await GET()).json()) as Mission[];
        expect(visible.map((mission) => mission.title)).not.toContain("Orphan");
        expect(visible.map((mission) => mission.title)).not.toContain("Orphan assigned");
        expect(visible.some((mission) => "orphaned" in mission)).toBe(false);
      }
    });

    it("keeps an orphaned mission, marked as such, for the member it is assigned to", async () => {
      const mine = storedMission({
        title: "Orphan mine",
        targetSpecialty: "explorer",
        systemAddress: OTHER_PORTAL,
        assignedMemberId: explorer.publicId,
        stationOwnerMemberId: "removed-member",
      });
      seedMissions([...Object.values(missions), orphan, mine]);
      signInAs(explorer);
      const list = (await (await GET()).json()) as Mission[];
      expect(list.find((mission) => mission.title === "Orphan mine")).toMatchObject({ orphaned: true });
      expect(list.map((mission) => mission.title)).not.toContain("Orphan");
      const detail = await scopedGet(`detailMission=${encodeURIComponent(mine.id)}`);
      expect(detail.status).toBe(200);
      // Without the orphaned station, only the missions the member could see anyway come with it.
      expect(((await detail.json()) as Mission[]).map((mission) => mission.title).sort()).toEqual([
        "Explorer",
        "Orphan mine",
      ]);
      signInAs(builder);
      expect((await scopedGet(`detailMission=${encodeURIComponent(mine.id)}`)).status).toBe(404);
    });

    it("leaves them out of the associated missions of a station and of a mission detail for regular members", async () => {
      signInAs(explorer);
      const station = await scopedGet(`stationPortal=${OTHER_PORTAL}&galaxy=0`);
      expect(((await station.json()) as Mission[]).map((mission) => mission.title)).not.toContain("Orphan");
      expect((await scopedGet(`detailMission=${encodeURIComponent(orphan.id)}`)).status).toBe(404);
      signInAs(moderator);
      const managed = await scopedGet(`stationPortal=${OTHER_PORTAL}&galaxy=0`);
      expect(((await managed.json()) as Mission[]).map((mission) => mission.title)).toContain("Orphan");
      expect((await scopedGet(`detailMission=${encodeURIComponent(orphan.id)}`)).status).toBe(200);
    });
  });

  it("treats a simple-view admin as a user", async () => {
    signInAs(simpleAdmin);
    const titles = ((await (await GET()).json()) as Mission[]).map((mission) => mission.title);
    expect(titles).toEqual(["All"]);
  });

  it("returns 503 when missions cannot be read", async () => {
    corruptDataFile("missions.json");
    vi.spyOn(console, "error").mockImplementation(() => {});
    signInAs(moderator);
    const res = await GET();
    expect(res.status).toBe(503);
  });

  describe("station detail scope", () => {
    const scopedGet = (query: string) => GET(new Request(`http://localhost/api/missions?${query}`));

    beforeEach(() => {
      seedStations([{ portal: PORTAL, galaxy: 0, ownerId: builder.publicId }]);
      seedMissions([
        ...Object.values(missions),
        storedMission({ title: "Other planet", systemAddress: SAME_SYSTEM_OTHER_PLANET, targetSpecialty: "ranger" }),
        storedMission({ title: "Other galaxy", galaxy: 1 }),
      ]);
    });

    it.each([explorer, builder, moderator, simpleAdmin, makeMember({ specialty: "ranger" })])(
      "shows all specialties and assignees only in an accessible station's system for $role/$specialty",
      async (member) => {
        seedMembers([explorer, builder, moderator, simpleAdmin, member]);
        signInAs(member);
        const response = await scopedGet(`stationPortal=${PORTAL.toLowerCase()}&galaxy=0`);
        expect(response.status).toBe(200);
        const body = (await response.json()) as Mission[];
        expect(body.map((mission) => mission.title).sort()).toEqual(["All", "Builder", "Other planet", "Taken"]);
        expect(body.find((mission) => mission.title === "Taken")?.assignedTo).toBe(builder.nmsName);
      },
    );

    it.each([
      "stationPortal=invalid&galaxy=0",
      `stationPortal=${PORTAL}`,
      "galaxy=0",
      `stationPortal=${PORTAL}&galaxy=-1`,
      `stationPortal=${PORTAL}&galaxy=256`,
      `stationPortal=${PORTAL}&galaxy=1.5`,
    ])("rejects invalid scope: %s", async (query) => {
      signInAs(explorer);
      expect((await scopedGet(query)).status).toBe(400);
    });

    it.each([`stationPortal=${OTHER_PORTAL}&galaxy=0`, `stationPortal=${PORTAL}&galaxy=1`])(
      "rejects scope without a registered station: %s",
      async (query) => {
        signInAs(explorer);
        expect((await scopedGet(query)).status).toBe(404);
      },
    );

    it("requires an approved session even when requesting all associated missions", async () => {
      expect((await scopedGet(`stationPortal=${PORTAL}&galaxy=0`)).status).toBe(401);
      const pending = makeMember({ membershipStatus: "pending" });
      seedMembers([pending]);
      signInAs(pending);
      expect((await scopedGet(`stationPortal=${PORTAL}&galaxy=0`)).status).toBe(401);
    });

    it("restricts members without a specialty to their own stations", async () => {
      const plain = makeMember({ specialty: "" });
      seedMembers([plain, builder]);
      signInAs(plain);
      expect((await scopedGet(`stationPortal=${PORTAL}&galaxy=0`)).status).toBe(404);
      seedStations([{ portal: PORTAL, galaxy: 0, ownerId: plain.publicId }]);
      expect((await scopedGet(`stationPortal=${PORTAL}&galaxy=0`)).status).toBe(200);
    });

    it("reports station storage failures instead of returning an empty list", async () => {
      signInAs(explorer);
      corruptDataFile("stations-v2.json");
      vi.spyOn(console, "error").mockImplementation(() => {});
      expect((await scopedGet(`stationPortal=${PORTAL}&galaxy=0`)).status).toBe(503);
    });

    describe("mission detail scope", () => {
      beforeEach(() => {
        seedStations([]);
        seedMissions(Object.values(missions));
      });
      const detailGet = (id: string) =>
        GET(new Request(`http://localhost/api/missions?detailMission=${encodeURIComponent(id)}`));

      it("requires approval and rejects missing mission IDs", async () => {
        expect((await detailGet(missions.forAll.id)).status).toBe(401);
        signInAs(explorer);
        expect((await detailGet("missing")).status).toBe(404);
        expect((await detailGet("")).status).toBe(404);
      });

      it.each([explorer, builder, moderator, simpleAdmin])(
        "allows the same system visibility as station details for $role/$specialty",
        async (member) => {
          seedStations([{ portal: PORTAL, galaxy: 0, ownerId: builder.publicId }]);
          seedMissions([
            ...Object.values(missions),
            storedMission({
              title: "Other planet",
              systemAddress: SAME_SYSTEM_OTHER_PLANET,
              targetSpecialty: "ranger",
            }),
            storedMission({ title: "Other galaxy", galaxy: 1 }),
          ]);
          signInAs(member);
          const response = await detailGet(missions.forBuilder.id);
          expect(response.status).toBe(200);
          expect(((await response.json()) as Mission[]).map((mission) => mission.title).sort()).toEqual([
            "All",
            "Builder",
            "Other planet",
            "Taken",
          ]);
        },
      );

      it("falls back to default visibility without a linked station", async () => {
        signInAs(explorer);
        const response = await detailGet(missions.forAll.id);
        expect(response.status).toBe(200);
        expect(((await response.json()) as Mission[]).map((mission) => mission.title)).toEqual(["All"]);
        expect((await detailGet(missions.forBuilder.id)).status).toBe(404);
        expect((await detailGet(missions.assignedToOther.id)).status).toBe(404);
      });

      it("keeps management access without a linked station", async () => {
        signInAs(moderator);
        const response = await detailGet(missions.forBuilder.id);
        expect(response.status).toBe(200);
        expect(((await response.json()) as Mission[]).map((mission) => mission.title).sort()).toEqual([
          "All",
          "Builder",
          "Taken",
        ]);
      });

      it("restricts members without a specialty to their own stations", async () => {
        const plain = makeMember({ specialty: "" });
        seedMembers([plain, builder]);
        signInAs(plain);
        seedStations([{ portal: PORTAL, galaxy: 0, ownerId: builder.publicId }]);
        expect((await detailGet(missions.forBuilder.id)).status).toBe(404);
        seedStations([{ portal: PORTAL, galaxy: 0, ownerId: plain.publicId }]);
        expect((await detailGet(missions.forBuilder.id)).status).toBe(200);
      });
    });
  });
});

describe("POST /api/missions", () => {
  const moderator = makeMember({ role: "moderator", specialty: "" });
  const admin = makeMember({ role: "admin", specialty: "" });
  const simpleAdmin = makeMember({ role: "admin", specialty: "", simpleView: true });
  const explorer = makeMember({ specialty: "explorer" });
  const builder = makeMember({ specialty: "builder" });
  const ranger = makeMember({ specialty: "ranger" });
  const noSpecialty = makeMember({ specialty: "" });
  const stationOwner = makeMember({ specialty: "ranger" });
  const pendingMember = makeMember({ membershipStatus: "pending" });
  const offlineExplorer = makeMember({ specialty: "explorer", offline: true, nmsCode: "" });
  const nameless = makeMember({ specialty: "explorer", nmsName: "" });

  beforeEach(() => {
    seedMembers([
      moderator,
      admin,
      simpleAdmin,
      explorer,
      builder,
      ranger,
      noSpecialty,
      stationOwner,
      pendingMember,
      offlineExplorer,
      nameless,
    ]);
    seedMissions([]);
    seedStations([
      { portal: PORTAL, galaxy: 0, ownerId: stationOwner.publicId },
      { portal: OTHER_PORTAL, galaxy: 0, ownerId: ranger.publicId },
    ]);
  });

  it("requires a session", async () => {
    expect((await post(missionInput())).status).toBe(401);
  });

  it.each([
    ["pending", makeMember({ role: "moderator", membershipStatus: "pending" })],
    ["blocked", makeMember({ role: "moderator", membershipStatus: "blocked" })],
  ])("rejects %s members", async (_label, member) => {
    seedMembers([member]);
    signInAs(member);
    expect((await post(missionInput())).status).toBe(401);
    expect(readStoredMissions()).toEqual([]);
  });

  it.each([
    ["malformed JSON", "{"],
    ["missing title", { ...missionInput(), title: " " }],
    ["invalid address", missionInput({ systemAddress: "FFFFFFFFFFFF" })],
    ["out of range galaxy", missionInput({ galaxy: 256 })],
    ["unknown specialty", { ...missionInput(), targetSpecialty: "pilot" }],
  ])("rejects %s with 400", async (_label, body) => {
    signInAs(moderator);
    const res = await post(body);
    expect(res.status).toBe(400);
  });

  describe("moderators", () => {
    it.each([
      ["moderator", moderator],
      ["admin", admin],
    ])("%s creates a mission and it is persisted", async (_label, member) => {
      signInAs(member);
      const res = await post(missionInput({ targetSpecialty: "builder" }));
      expect(res.status).toBe(201);
      const [created] = (await res.json()) as Mission[];
      expect(created).toMatchObject({
        targetSpecialty: "builder",
        systemAddress: PORTAL,
        createdByMemberId: member.publicId,
        createdByName: member.nmsName,
        assignedTo: "",
      });
      const stored = readStoredMissions();
      expect(stored).toHaveLength(1);
      expect(stored[0]).toMatchObject({ id: created.id, systemAddress: PORTAL, createdByMemberId: member.publicId });
      expect(stored[0]).not.toHaveProperty("assignedTo");
      expect(stored[0]).not.toHaveProperty("createdByName");
    });

    it("may create a mission for an already covered specialty", async () => {
      seedMissions([storedMission({ targetSpecialty: "builder" })]);
      signInAs(moderator);
      expect((await post(missionInput({ targetSpecialty: "builder" }))).status).toBe(201);
      expect(readStoredMissions()).toHaveLength(2);
    });

    it("fans out an 'all' mission and assigns only the matching specialty", async () => {
      signInAs(moderator);
      const res = await post(missionInput({ targetSpecialty: "all", assignedMemberId: explorer.publicId }));
      expect(res.status).toBe(201);
      const created = (await res.json()) as Mission[];
      expect(created.map((mission) => mission.targetSpecialty)).toEqual(["builder", "ranger", "explorer"]);
      expect(created.find((mission) => mission.targetSpecialty === "explorer")?.assignedMemberId).toBe(
        explorer.publicId,
      );
      expect(created.filter((mission) => mission.assignedMemberId)).toHaveLength(1);
      const stored = readStoredMissions();
      expect(stored).toHaveLength(3);
      expect(new Set(stored.map((mission) => mission.id)).size).toBe(3);
    });

    it("fans out an 'explorer_builder' mission", async () => {
      signInAs(moderator);
      const res = await post(missionInput({ targetSpecialty: "explorer_builder", assignedMemberId: builder.publicId }));
      expect(res.status).toBe(201);
      const created = (await res.json()) as Mission[];
      expect(created.map((mission) => [mission.targetSpecialty, mission.assignedMemberId])).toEqual([
        ["builder", builder.publicId],
        ["explorer", undefined],
      ]);
    });

    it("assigns a registered member and resolves the station owner", async () => {
      signInAs(moderator);
      const res = await post(
        missionInput({
          targetSpecialty: "explorer",
          assignedMemberId: ` ${explorer.publicId} `,
          stationOwnerMemberId: stationOwner.publicId,
        }),
      );
      expect(res.status).toBe(201);
      const [created] = (await res.json()) as Mission[];
      expect(created).toMatchObject({
        assignedMemberId: explorer.publicId,
        assignedTo: explorer.nmsName,
        stationOwnerMemberId: stationOwner.publicId,
        stationOwnerName: stationOwner.nmsName,
      });
      expect(readStoredMissions()[0]).toMatchObject({
        assignedMemberId: explorer.publicId,
        stationOwnerMemberId: stationOwner.publicId,
      });
    });

    it("uses the account name for a creator and station owner without in-game name", async () => {
      const namelessModerator = makeMember({ role: "moderator", specialty: "", nmsName: "", name: "Mod Account" });
      const namelessOwner = makeMember({ specialty: "ranger", nmsName: "", name: "Owner Account" });
      seedMembers([moderator, namelessModerator, namelessOwner]);
      seedStations([{ portal: THIRD_PORTAL, galaxy: 0, ownerId: namelessOwner.publicId }]);
      signInAs(namelessModerator);
      const res = await post(
        missionInput({ systemAddress: THIRD_PORTAL, stationOwnerMemberId: namelessOwner.publicId }),
      );
      expect(res.status).toBe(201);
      const [created] = (await res.json()) as Mission[];
      expect(created).toMatchObject({
        createdByMemberId: namelessModerator.publicId,
        createdByName: "Mod Account",
        stationOwnerMemberId: namelessOwner.publicId,
        stationOwnerName: "Owner Account",
      });
    });

    it("accepts an offline member without friend code as assignee", async () => {
      signInAs(moderator);
      const res = await post(missionInput({ assignedMemberId: offlineExplorer.publicId }));
      expect(res.status).toBe(201);
      expect(readStoredMissions()[0].assignedMemberId).toBe(offlineExplorer.publicId);
    });

    it.each([
      ["unknown", "00000000-0000-4000-8000-000000000000"],
      ["pending", pendingMember.publicId],
      ["nameless", nameless.publicId],
    ])("rejects an %s assignee with 400", async (_label, assignedMemberId) => {
      signInAs(moderator);
      const res = await post(missionInput({ assignedMemberId }));
      expect(res.status).toBe(400);
      expect(readStoredMissions()).toEqual([]);
    });

    it.each([
      ["a member without that station", explorer.publicId],
      ["an unknown member", "00000000-0000-4000-8000-000000000000"],
      ["a pending member", pendingMember.publicId],
    ])("rejects %s as station owner with 400", async (_label, stationOwnerMemberId) => {
      signInAs(moderator);
      const res = await post(missionInput({ stationOwnerMemberId }));
      expect(res.status).toBe(400);
      expect(readStoredMissions()).toEqual([]);
    });

    it("rejects another planet of a system that already has a mission", async () => {
      seedMissions([storedMission({ systemAddress: PORTAL })]);
      signInAs(moderator);
      const res = await post(missionInput({ systemAddress: SAME_SYSTEM_OTHER_PLANET }));
      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({ error: "errors.another_planet_from_system_already_registered" });
      expect(readStoredMissions()).toHaveLength(1);
    });

    it("rejects another planet of a system that already has a station", async () => {
      signInAs(moderator);
      const res = await post(missionInput({ systemAddress: SAME_SYSTEM_OTHER_PLANET }));
      expect(res.status).toBe(409);
    });

    it("allows the same planet address in another galaxy", async () => {
      seedMissions([storedMission({ systemAddress: PORTAL })]);
      signInAs(moderator);
      expect((await post(missionInput({ systemAddress: SAME_SYSTEM_OTHER_PLANET, galaxy: 3 }))).status).toBe(201);
    });

    it("returns 503 when missions cannot be read", async () => {
      corruptDataFile("missions.json");
      vi.spyOn(console, "error").mockImplementation(() => {});
      signInAs(moderator);
      expect((await post(missionInput())).status).toBe(503);
    });
  });

  describe("simple-view admin", () => {
    it("is treated as a user without specialty", async () => {
      signInAs(simpleAdmin);
      const res = await post(missionInput({ targetSpecialty: "all" }));
      expect(res.status).toBe(403);
      expect(readStoredMissions()).toEqual([]);
    });
  });

  describe("users without explorer/builder/ranger specialty", () => {
    it("cannot create missions", async () => {
      signInAs(noSpecialty);
      expect((await post(missionInput())).status).toBe(403);
    });
  });

  describe("explorers and builders", () => {
    const ownMission = (member: typeof explorer) =>
      missionInput({
        targetSpecialty: member.specialty as "explorer" | "builder",
        assignedMemberId: member.publicId,
        stationOwnerMemberId: stationOwner.publicId,
      });

    it.each([
      ["explorer", explorer],
      ["builder", builder],
    ])("%s creates a self-assigned mission for their specialty", async (_label, member) => {
      signInAs(member);
      const res = await post(ownMission(member));
      expect(res.status).toBe(201);
      const [created] = (await res.json()) as Mission[];
      expect(created).toMatchObject({
        targetSpecialty: member.specialty,
        assignedMemberId: member.publicId,
        stationOwnerMemberId: stationOwner.publicId,
      });
      expect(readStoredMissions()).toHaveLength(1);
    });

    it.each([
      ["another specialty", { targetSpecialty: "builder" as const }],
      ["an assignment to someone else", { assignedMemberId: builder.publicId }],
      ["no assignment", { assignedMemberId: undefined }],
      ["no station owner", { stationOwnerMemberId: undefined }],
    ])("rejects %s with 403", async (_label, overrides) => {
      signInAs(explorer);
      const res = await post({ ...ownMission(explorer), ...overrides });
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ error: "missions.only_create_and_assign_your_specialty" });
    });

    it("rejects a station not owned by the selected owner", async () => {
      signInAs(explorer);
      const res = await post({ ...ownMission(explorer), stationOwnerMemberId: ranger.publicId });
      expect(res.status).toBe(400);
    });

    it.each([
      ["the same specialty", "explorer" as const],
      ["an 'all' mission", "all" as const],
    ])("rejects a system already covered by %s with 409", async (_label, targetSpecialty) => {
      seedMissions([storedMission({ targetSpecialty })]);
      signInAs(explorer);
      const res = await post(ownMission(explorer));
      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({ error: "missions.mission_already_exists_for_specialty" });
      expect(readStoredMissions()).toHaveLength(1);
    });

    it("may create a mission when only another specialty covers the system", async () => {
      seedMissions([storedMission({ targetSpecialty: "builder" })]);
      signInAs(explorer);
      expect((await post(ownMission(explorer))).status).toBe(201);
    });
  });

  describe("rangers", () => {
    const rangerMission = (overrides = {}) =>
      missionInput({
        systemAddress: OTHER_PORTAL,
        targetSpecialty: "explorer",
        stationOwnerMemberId: ranger.publicId,
        ...overrides,
      });

    it("creates an unassigned mission for their own station", async () => {
      signInAs(ranger);
      const res = await post(rangerMission());
      expect(res.status).toBe(201);
      expect(readStoredMissions()[0]).toMatchObject({
        targetSpecialty: "explorer",
        stationOwnerMemberId: ranger.publicId,
        systemAddress: OTHER_PORTAL,
      });
    });

    it("fans out an explorer_builder mission", async () => {
      signInAs(ranger);
      const res = await post(rangerMission({ targetSpecialty: "explorer_builder" }));
      expect(res.status).toBe(201);
      expect(readStoredMissions().map((mission) => mission.targetSpecialty)).toEqual(["builder", "explorer"]);
    });

    it.each([
      ["someone else's station", { stationOwnerMemberId: stationOwner.publicId, systemAddress: PORTAL }],
      ["an assignment", { assignedMemberId: explorer.publicId }],
      ["a ranger mission", { targetSpecialty: "ranger" as const }],
      ["an 'all' mission", { targetSpecialty: "all" as const }],
    ])("rejects %s with 403", async (_label, overrides) => {
      signInAs(ranger);
      const res = await post(rangerMission(overrides));
      expect(res.status).toBe(403);
      expect(readStoredMissions()).toEqual([]);
    });

    it("rejects claiming a station they do not own", async () => {
      signInAs(ranger);
      const res = await post(rangerMission({ systemAddress: PORTAL }));
      expect(res.status).toBe(400);
    });
  });

  describe("follow-up missions", () => {
    it("lets the assignee of a mission create an unassigned mission for another specialty in the same system", async () => {
      seedMissions([storedMission({ targetSpecialty: "builder", assignedMemberId: builder.publicId })]);
      signInAs(builder);
      const res = await post(missionInput({ targetSpecialty: "ranger", systemAddress: PORTAL.toLowerCase() }));
      expect(res.status).toBe(201);
      const stored = readStoredMissions();
      expect(stored).toHaveLength(2);
      expect(stored[0]).toMatchObject({ targetSpecialty: "ranger", createdByMemberId: builder.publicId });
      expect(stored[0].assignedMemberId).toBeUndefined();
    });

    it("lets a member without specialty create a follow-up", async () => {
      seedMissions([storedMission({ targetSpecialty: "builder", assignedMemberId: noSpecialty.publicId })]);
      signInAs(noSpecialty);
      expect((await post(missionInput({ targetSpecialty: "explorer" }))).status).toBe(201);
    });

    it("rejects a follow-up for a specialty already covered", async () => {
      seedMissions([
        storedMission({ targetSpecialty: "builder", assignedMemberId: noSpecialty.publicId }),
        storedMission({ targetSpecialty: "explorer" }),
      ]);
      signInAs(noSpecialty);
      expect((await post(missionInput({ targetSpecialty: "explorer" }))).status).toBe(409);
    });

    it.each([
      ["a different galaxy", { galaxy: 1 }],
      ["the same specialty", { targetSpecialty: "builder" as const }],
      ["a non follow-up specialty", { targetSpecialty: "all" as const }],
    ])("is not a follow-up for %s", async (_label, overrides) => {
      seedMissions([storedMission({ targetSpecialty: "builder", assignedMemberId: noSpecialty.publicId })]);
      signInAs(noSpecialty);
      expect((await post(missionInput(overrides))).status).toBe(403);
    });

    it("is not a follow-up for missions assigned to others", async () => {
      seedMissions([storedMission({ targetSpecialty: "builder", assignedMemberId: builder.publicId })]);
      signInAs(noSpecialty);
      expect((await post(missionInput())).status).toBe(403);
    });

    it("returns 503 when missions cannot be read", async () => {
      corruptDataFile("missions.json");
      vi.spyOn(console, "error").mockImplementation(() => {});
      signInAs(ranger);
      const res = await post(missionInput({ systemAddress: OTHER_PORTAL, stationOwnerMemberId: ranger.publicId }));
      expect(res.status).toBe(503);
    });
  });

  // Vedi il report: i Ranger saltano il controllo specialtyAlreadyCovered (src/app/api/missions/route.ts:64-69).
  it.todo("rejects a ranger mission for a specialty already covered in the system with 409");
});
