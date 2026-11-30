import { describe, expect, it, vi } from "vitest";
import { loadPortfolio, loadProject, type Fetcher } from "../src/lib/portfolio.ts";
import { metricValue } from "../src/lib/display.ts";

const valid = (slug: string, order = 10, extra: Record<string, unknown> = {}) => ({
  slug,
  title: slug,
  tagline: `Tagline of ${slug}`,
  status: "planned",
  stack: ["Python"],
  demo_url: `https://${slug}.dominikadam.sk`,
  repo_url: `https://github.com/dominik-adam/${slug}`,
  status_key: slug,
  headline_metric: { label: "Accuracy", value: "TBD", detail: "vs baseline" },
  order,
  ...extra,
});

/** A fake fetch serving `files` keyed by "<repo>/<path>". Strings are served as-is. */
function fakeFetch(files: Record<string, unknown>): Fetcher {
  return async (url) => {
    const m = /raw\.githubusercontent\.com\/[^/]+\/([^/]+)\/HEAD\/(.+)$/.exec(url);
    const key = m ? `${m[1]}/${m[2]}` : url;
    if (key.startsWith("offline/")) throw new TypeError("fetch failed");
    if (!(key in files)) return new Response("404: Not Found", { status: 404 });
    const body = files[key];
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status: 200 });
  };
}

const ref = (repo: string) => ({ owner: "dominik-adam", repo });
const quiet = () => {};

describe("loadProject", () => {
  it("parses a valid file", async () => {
    const p = await loadProject(ref("race-control"), {
      fetcher: fakeFetch({ "race-control/portfolio.json": valid("race-control") }),
      warn: quiet,
    });
    expect(p.source).toBe("portfolio.json");
    expect(p.tagline).toBe("Tagline of race-control");
    expect(p.headline_metric?.label).toBe("Accuracy");
  });

  it("accepts a minimal file and applies defaults", async () => {
    const minimal = {
      slug: "x",
      title: "x",
      tagline: "t",
      status: "live",
      repo_url: "https://github.com/dominik-adam/x",
      headline_metric: null,
    };
    const p = await loadProject(ref("x"), {
      fetcher: fakeFetch({ "x/portfolio.json": minimal }),
      warn: quiet,
    });
    expect(p.source).toBe("portfolio.json");
    expect(p.stack).toEqual([]);
    expect(p.order).toBe(100);
  });

  it("falls back and warns when the file is missing", async () => {
    const warn = vi.fn();
    const p = await loadProject(ref("pit-wall"), { fetcher: fakeFetch({}), warn });
    expect(p.source).toBe("fallback");
    expect(p.repo_url).toBe("https://github.com/dominik-adam/pit-wall");
    expect(p.problem).toMatch(/HTTP 404/);
    expect(warn).toHaveBeenCalledOnce();
  });

  it("falls back on a network error", async () => {
    const p = await loadProject(ref("offline"), { fetcher: fakeFetch({}), warn: quiet });
    expect(p.source).toBe("fallback");
    expect(p.problem).toMatch(/fetch failed/);
  });

  it("falls back on malformed JSON", async () => {
    const p = await loadProject(ref("x"), {
      fetcher: fakeFetch({ "x/portfolio.json": "{ not json" }),
      warn: quiet,
    });
    expect(p.source).toBe("fallback");
    expect(p.problem).toMatch(/not valid JSON/);
  });

  it.each([
    ["bad status", { status: "done" }, /status/],
    ["non-GitHub repo", { repo_url: "https://gitlab.com/x/y" }, /repo_url/],
    ["http demo", { demo_url: "http://x.dominikadam.sk" }, /demo_url/],
    ["bad slug", { slug: "Race Control" }, /slug/],
    ["escaping summary path", { summary_md: "../secrets.md" }, /summary_md/],
  ])("falls back on schema violation: %s", async (_name, patch, pattern) => {
    const warn = vi.fn();
    const p = await loadProject(ref("x"), {
      fetcher: fakeFetch({ "x/portfolio.json": valid("x", 1, patch) }),
      warn,
    });
    expect(p.source).toBe("fallback");
    expect(p.problem).toMatch(pattern);
    expect(warn.mock.calls[0]?.[0]).toMatch(pattern);
  });

  it("loads the summary markdown, and survives when it is missing", async () => {
    const files = {
      "a/portfolio.json": valid("a", 1, { summary_md: "docs/portfolio-summary.md" }),
      "a/docs/portfolio-summary.md": "# Hello",
      "b/portfolio.json": valid("b", 1, { summary_md: "docs/missing.md" }),
    };
    const warn = vi.fn();
    const a = await loadProject(ref("a"), { fetcher: fakeFetch(files), warn });
    const b = await loadProject(ref("b"), { fetcher: fakeFetch(files), warn });
    expect(a.summary).toBe("# Hello");
    expect(b.source).toBe("portfolio.json");
    expect(b.summary).toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
  });

  it("sends the token when given", async () => {
    const fetcher = vi.fn<Fetcher>(async () => new Response("{}", { status: 200 }));
    await loadProject(ref("x"), { fetcher, token: "t0k", warn: quiet });
    const init = fetcher.mock.calls[0]?.[1];
    expect((init?.headers as Record<string, string>)["Authorization"]).toBe("Bearer t0k");
  });
});

describe("loadPortfolio", () => {
  it("handles a mix of valid, invalid and missing files without throwing", async () => {
    const warn = vi.fn();
    const projects = await loadPortfolio(
      [ref("b"), ref("a"), ref("invalid"), ref("missing"), ref("offline")],
      {
        fetcher: fakeFetch({
          "a/portfolio.json": valid("a", 10),
          "b/portfolio.json": valid("b", 5),
          "invalid/portfolio.json": { slug: "invalid" },
        }),
        warn,
      },
    );
    expect(projects.map((p) => [p.slug, p.source])).toEqual([
      ["b", "portfolio.json"],
      ["a", "portfolio.json"],
      ["invalid", "fallback"],
      ["missing", "fallback"],
      ["offline", "fallback"],
    ]);
    expect(warn).toHaveBeenCalledTimes(3);
  });

  it("skips duplicate slugs", async () => {
    const warn = vi.fn();
    const projects = await loadPortfolio([ref("a"), ref("a2")], {
      fetcher: fakeFetch({ "a/portfolio.json": valid("a"), "a2/portfolio.json": valid("a") }),
      warn,
    });
    expect(projects).toHaveLength(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(/duplicate slug/);
  });
});

describe("metricValue", () => {
  it("hides unmeasured values", () => {
    expect(metricValue(null)).toBeNull();
    expect(metricValue({ label: "x", value: "TBD" })).toBeNull();
    expect(metricValue({ label: "x", value: " tbd " })).toBeNull();
    expect(metricValue({ label: "x", value: "71%" })).toBe("71%");
  });
});
