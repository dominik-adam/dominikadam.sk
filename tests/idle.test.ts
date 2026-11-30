import { describe, expect, it } from "vitest";
import { isIdle } from "../src/lib/idle.ts";

describe("isIdle", () => {
  it("is idle when the tab is hidden or the window has no focus", () => {
    expect(isIdle({ hidden: false, hasFocus: () => true })).toBe(false);
    expect(isIdle({ hidden: false, hasFocus: () => false })).toBe(true);
    expect(isIdle({ hidden: true, hasFocus: () => true })).toBe(true);
  });
});
