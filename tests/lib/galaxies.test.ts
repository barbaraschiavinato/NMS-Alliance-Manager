import { describe, expect, it } from "vitest";
import { galaxyLabel, galaxyNames, numberedGalaxyLabel } from "@/lib/planets/galaxies";

describe("galaxies", () => {
  it("has 256 unique names", () => {
    expect(galaxyNames).toHaveLength(256);
    expect(new Set(galaxyNames).size).toBe(256);
  });

  it("labels known galaxies by name", () => {
    expect(galaxyLabel(0)).toBe("Euclide");
    expect(galaxyLabel(1)).toBe("Hilbert Dimension");
    expect(galaxyLabel(255)).toBe("Odyalutai");
  });

  it("adds the in-game number outside Euclid, counting Euclid as 1", () => {
    expect(numberedGalaxyLabel(0, "Galaxy")).toBe("Euclide");
    expect(numberedGalaxyLabel(1, "Galaxy")).toBe("Hilbert Dimension (galaxy 2)");
    expect(numberedGalaxyLabel(255, "Galaxy")).toBe("Odyalutai (galaxy 256)");
  });

  it("falls back to a numbered label outside the list", () => {
    expect(galaxyLabel(256)).toBe("Galassia 256");
    expect(galaxyLabel(-1)).toBe("Galassia -1");
  });
});
