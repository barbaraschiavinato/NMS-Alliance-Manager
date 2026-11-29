import { describe, expect, it } from "vitest";
import { eagerImageCount, imageLoading } from "@/lib/utils/image-loading";

describe("imageLoading", () => {
  it("loads only the first pictures at once", () => {
    expect(eagerImageCount).toBe(3);
    expect(imageLoading(true)).toEqual({ loading: "eager", fetchPriority: "high" });
    expect(imageLoading(false)).toEqual({ loading: "lazy" });
  });
});
