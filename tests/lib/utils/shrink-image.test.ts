// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shrinkImage } from "@/lib/utils/shrink-image";

const original = new File([new Uint8Array(1000)], "logo.png", { type: "image/png" });
const close = vi.fn();
let canvasSize: number[];
let requestedType: string | undefined;

function stubCanvas(blob: Blob | null) {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: vi.fn() } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (this: HTMLCanvasElement, done, type) {
    canvasSize = [this.width, this.height];
    requestedType = type;
    done(blob);
  });
}

beforeEach(() => {
  close.mockClear();
  vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width: 2000, height: 1000, close }));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("shrinkImage", () => {
  it("scales to the longest side and renames after the encoded type", async () => {
    stubCanvas(new Blob([new Uint8Array(100)], { type: "image/webp" }));

    const result = await shrinkImage(original, 500);

    expect(canvasSize).toEqual([500, 250]);
    expect([result.name, result.type, result.size]).toEqual(["logo.webp", "image/webp", 100]);
    expect(close).toHaveBeenCalled();
  });

  it("keeps photos as JPEG and never enlarges them", async () => {
    stubCanvas(new Blob([new Uint8Array(100)], { type: "image/jpeg" }));

    const result = await shrinkImage(new File([new Uint8Array(1000)], "pet.jpeg", { type: "image/jpeg" }), 4000);

    expect(canvasSize).toEqual([2000, 1000]);
    expect(requestedType).toBe("image/jpeg");
    expect(result.name).toBe("pet.jpg");
  });

  it.each([
    ["the result is not smaller", () => stubCanvas(new Blob([new Uint8Array(1000)], { type: "image/webp" }))],
    ["encoding fails", () => stubCanvas(null)],
    ["there is no canvas context", () => vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)],
    ["the picture cannot be decoded", () => vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValue(new Error()))],
  ])("returns the original file when %s", async (_label, arrange) => {
    arrange();
    expect(await shrinkImage(original, 500)).toBe(original);
  });
});
