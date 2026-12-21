import { describe, expect, it } from "vitest";
import { weeklyMissions, weeklyStations } from "@/lib/missions/weekly-work";
import { makeMission } from "../pages/helpers";

const week = new Date("2026-12-13T00:00:00.000Z");
const inWeek = "2026-12-15T09:00:00.000Z";
const before = "2026-12-12T23:59:59.000Z";

describe("weeklyMissions", () => {
  it("splits the completions of the week from the missions in progress today", () => {
    const work = weeklyMissions(
      [
        makeMission({ id: "done", status: "completed", assignedMemberId: "u", completedAt: inWeek }),
        makeMission({ id: "old", status: "completed", assignedMemberId: "u", completedAt: before }),
        makeMission({ id: "undated", status: "completed", assignedMemberId: "u" }),
        makeMission({ id: "nobody", status: "completed", completedAt: inWeek }),
        makeMission({ id: "open", status: "in_progress", assignedMemberId: "u" }),
        makeMission({ id: "waiting", status: "pending", assignedMemberId: "u" }),
      ],
      week,
    );
    expect(work.completed.map((mission) => mission.id)).toEqual(["done"]);
    expect(work.open.map((mission) => mission.id)).toEqual(["open"]);
  });
});

describe("weeklyStations", () => {
  it("splits the week's stations by whether their Ranger tasks are all checked", () => {
    const station = (portal: string, createdAt?: string) => ({ portal, galaxy: 0, createdAt });
    const work = weeklyStations(
      [
        station("1234567890A1", inWeek),
        station("1234567890A2", inWeek),
        station("1234567890A3", before),
        station("1234567890A4"),
      ],
      { "0:1234567890A1": ["station_claimed", "mapped", "renamed"] },
      week,
    );
    expect(work.completed.map((item) => item.portal)).toEqual(["1234567890A1"]);
    expect(work.open.map((item) => item.portal)).toEqual(["1234567890A2"]);
  });
});
