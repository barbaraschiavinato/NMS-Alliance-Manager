import { describe, expect, it, vi } from "vitest";
import type { Mission } from "@/lib/missions/missions";
import { newestSystems } from "@/lib/planets/planet-destinations";
import type { OwnedStationPortal } from "@/lib/stations/stations-store";

vi.mock("@/auth", async () => (await import("../helpers/auth")).authMock);

const station = (portal: string, createdAt: string): OwnedStationPortal =>
  ({ portal, galaxy: 0, ownerId: "me", createdAt }) as OwnedStationPortal;
const mission = (systemAddress: string) => ({ systemAddress, galaxy: 0 }) as Mission;

describe("newestSystems", () => {
  it("keeps the stations and missions of the systems with the newest stations", () => {
    const stations = [station("1111567890AB", "2026-01-01"), station("1222567890AB", "2026-03-01")];
    const missions = [mission("1111567890AB"), mission("2222567890AB")];

    expect(newestSystems(missions, stations, 1)).toEqual({
      stations: [stations[1]],
      // Any planet of the same system.
      missions: [missions[1]],
    });
  });
});
