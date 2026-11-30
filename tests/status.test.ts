import { describe as suite, expect, it } from "vitest";
import { describe, paintStatusDots, parseStatuses } from "../src/lib/status.ts";

const ep = (name: string, results: unknown[]) => ({ name, key: `apps_${name}`, results });

suite("parseStatuses", () => {
  it("uses the most recent result", () => {
    const map = parseStatuses([
      ep("cookbook", [
        { success: true, timestamp: "2026-11-30T21:00:00Z" },
        { success: false, timestamp: "2026-11-30T21:05:00Z" },
      ]),
      ep("Gallery", [{ success: true }]),
    ]);
    expect(map.get("cookbook")?.health).toBe("down");
    expect(map.get("apps_cookbook")?.health).toBe("down");
    expect(map.get("gallery")?.health).toBe("up");
  });

  it("ignores garbage without throwing", () => {
    expect(parseStatuses(null).size).toBe(0);
    expect(parseStatuses({ error: "x" }).size).toBe(0);
    expect(parseStatuses([null, 1, { name: "x" }, ep("y", []), ep("z", [{}])]).size).toBe(0);
  });
});

suite("describe", () => {
  it("formats labels", () => {
    const now = Date.parse("2026-11-30T21:10:00Z");
    expect(describe(undefined)).toBe("Live status unavailable");
    expect(describe({ health: "up", checkedAt: "2026-11-30T21:05:00Z" }, now)).toBe(
      "Up · checked 5 min ago",
    );
    expect(describe({ health: "down" }, now)).toBe("Down");
  });
});

suite("paintStatusDots", () => {
  const makeDot = (key: string) => {
    const text = { textContent: "" };
    return {
      dataset: { statusKey: key } as Record<string, string>,
      title: "",
      querySelector: () => text,
      text,
    };
  };
  const rootWith = (dots: ReturnType<typeof makeDot>[]) =>
    ({ querySelectorAll: () => dots }) as unknown as ParentNode;

  it("leaves dots grey when the status page is offline", async () => {
    const dots = [makeDot("race-control")];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new TypeError("Failed to fetch");
    };
    try {
      await paintStatusDots("https://status.invalid/api", rootWith(dots));
    } finally {
      globalThis.fetch = realFetch;
    }
    expect(dots[0]?.dataset["health"]).toBe("unknown");
    expect(dots[0]?.text.textContent).toBe("Live status unavailable");
  });

  it("paints known endpoints and greys unknown ones", async () => {
    const dots = [makeDot("cookbook"), makeDot("nope")];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(JSON.stringify([{ name: "cookbook", results: [{ success: true }] }]));
    try {
      await paintStatusDots("https://status.test/api", rootWith(dots));
    } finally {
      globalThis.fetch = realFetch;
    }
    expect(dots.map((d) => d.dataset["health"])).toEqual(["up", "unknown"]);
  });
});
