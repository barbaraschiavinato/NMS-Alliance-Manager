import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import Loading from "@/app/loading";

const appDir = path.resolve(__dirname, "../../src/app");
const sections = readdirSync(appDir).filter((section) => existsSync(path.join(appDir, section, "[id]", "page.tsx")));

describe("detail routes", () => {
  it.each(sections)("show the loading spinner as soon as a %s detail link is clicked", async (section) => {
    const loading = await import(`../../src/app/${section}/[id]/loading.tsx`);
    expect(loading.default).toBe(Loading);
  });
});
