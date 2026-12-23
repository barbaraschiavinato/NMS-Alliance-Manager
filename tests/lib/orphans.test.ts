import { describe, expect, it } from "vitest";
import { formerMemberName, localizedMemberName } from "@/lib/members/former-member";
import { isOrphanedMission, isOrphanedStation } from "@/lib/members/orphans";
import type { Mission } from "@/lib/missions/missions";
import { makeMember } from "../helpers/members";

const approved = makeMember({ publicId: "approved", membershipStatus: "approved" });
const pending = makeMember({ publicId: "pending", membershipStatus: "pending" });
const blocked = makeMember({ publicId: "blocked", membershipStatus: "blocked" });
const members = [approved, pending, blocked];

function mission(overrides: Partial<Mission> = {}): Mission {
  return {
    id: "m1",
    title: "Mission",
    description: "",
    system: "Sol",
    systemAddress: "0123456789AB",
    galaxy: 0,
    assignedTo: "",
    targetSpecialty: "all",
    dueDate: "",
    status: "pending",
    priority: "normal",
    progress: 0,
    ...overrides,
  };
}

describe("isOrphanedStation", () => {
  it("is true for owners that are gone, pending or blocked", () => {
    expect(isOrphanedStation({ ownerId: "approved" }, members)).toBe(false);
    for (const ownerId of ["gone", "pending", "blocked"]) expect(isOrphanedStation({ ownerId }, members)).toBe(true);
  });
});

describe("isOrphanedMission", () => {
  it("is false for unassigned missions and approved members", () => {
    expect(isOrphanedMission(mission(), members)).toBe(false);
    expect(
      isOrphanedMission(mission({ assignedMemberId: "approved", stationOwnerMemberId: "approved" }), members),
    ).toBe(false);
  });

  it("is true when the assignee or the station owner is gone or no longer approved", () => {
    expect(isOrphanedMission(mission({ assignedMemberId: "gone" }), members)).toBe(true);
    expect(isOrphanedMission(mission({ assignedMemberId: "pending" }), members)).toBe(true);
    expect(isOrphanedMission(mission({ stationOwnerMemberId: "blocked" }), members)).toBe(true);
    expect(isOrphanedMission(mission({ assignedMemberId: "approved", stationOwnerMemberId: "gone" }), members)).toBe(
      true,
    );
  });

  it("does not count the creator", () => {
    expect(isOrphanedMission(mission({ createdByMemberId: "gone" }), members)).toBe(false);
  });

  it("recognises the placeholder name when there is no id", () => {
    expect(isOrphanedMission(mission({ assignedTo: formerMemberName }), members)).toBe(true);
    expect(isOrphanedMission(mission({ stationOwnerName: formerMemberName }), members)).toBe(true);
    expect(isOrphanedMission(mission({ assignedTo: "Someone" }), members)).toBe(false);
  });
});

describe("localizedMemberName", () => {
  it("translates only the former member placeholder", () => {
    const translate = (key: string) => `t:${key}`;
    expect(localizedMemberName(formerMemberName, translate)).toBe("t:members.former_member");
    expect(localizedMemberName("Pilot", translate)).toBe("Pilot");
  });
});
