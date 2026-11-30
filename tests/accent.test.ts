import { describe, expect, it } from "vitest";
import { accentFor, accents, glyphFor } from "../src/lib/accent.ts";
import { tiltFor } from "../src/lib/tilt.ts";

// WCAG relative luminance and contrast ratio.
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
};
const mix = (fg: string, bg: string, alpha: number) =>
  "#" +
  [1, 3, 5]
    .map((i) => {
      const f = parseInt(fg.slice(i, i + 2), 16);
      const g = parseInt(bg.slice(i, i + 2), 16);
      return Math.round(f * alpha + g * (1 - alpha))
        .toString(16)
        .padStart(2, "0");
    })
    .join("");

// Worst case behind the glass: the most saturated mesh blob at full mesh opacity.
const blobs = ["#4f7cff", "#a855f7", "#ff5fa2", "#ff9f43"];
const lightGlass = blobs.map((b) => mix("#ffffff", mix(b, "#eef0f7", 0.85), 0.62));
const darkGlass = blobs.map((b) => mix("#1c1c22", mix(b, "#07070c", 0.6), 0.6));

describe("accent contrast (WCAG AA, 4.5:1)", () => {
  it.each(Object.entries(accents))("%s ink is readable on light and dark glass", (_n, a) => {
    for (const bg of lightGlass) {
      // Chips sit on a 12% tint of the accent over the glass.
      expect(contrast(a.ink, mix(a.to, bg, 0.12))).toBeGreaterThanOrEqual(4.5);
    }
    for (const bg of darkGlass) {
      expect(contrast(a.inkDark, mix(a.to, bg, 0.12))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("body and muted text are readable on the glass", () => {
    for (const bg of lightGlass) expect(contrast("#3c3c43", bg)).toBeGreaterThanOrEqual(4.5);
    for (const bg of darkGlass) expect(contrast("#d1d1d6", bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("accentFor / glyphFor", () => {
  it("uses the configured accent or a stable fallback", () => {
    expect(accentFor("x", "teal")).toBe(accents.teal);
    expect(accentFor("some-repo")).toBe(accentFor("some-repo"));
  });

  it("derives glyphs", () => {
    expect(glyphFor("race-control")).toBe("RC");
    expect(glyphFor("infra")).toBe("IN");
    expect(glyphFor("x", "?!")).toBe("?!");
  });
});

describe("tiltFor", () => {
  it("is zero in the centre and bounded at the edges", () => {
    const rect = { width: 200, height: 100 };
    expect(tiltFor(100, 50, rect)).toEqual({ rx: 0, ry: 0 });
    expect(tiltFor(200, 0, rect)).toEqual({ rx: 5, ry: 5 });
    expect(tiltFor(-50, 500, rect)).toEqual({ rx: -5, ry: -5 });
  });
});
