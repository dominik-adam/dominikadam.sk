import { describe, expect, it } from "vitest";
import { renderSummary } from "../src/lib/markdown.ts";

const ref = { owner: "dominik-adam", repo: "race-control" };

describe("renderSummary", () => {
  it("escapes raw HTML", () => {
    const html = renderSummary("Hi <script>alert(1)</script>", ref, "docs/s.md");
    expect(html).not.toContain("<script>");
  });

  it("resolves relative images and links against the summary file", () => {
    const html = renderSummary("![arch](arch.png) [ADR](../decisions/0001.md)", ref, "docs/s.md");
    expect(html).toContain(
      'src="https://raw.githubusercontent.com/dominik-adam/race-control/HEAD/docs/arch.png"',
    );
    expect(html).toContain(
      'href="https://github.com/dominik-adam/race-control/blob/HEAD/decisions/0001.md"',
    );
  });

  it("keeps absolute links and neutralises javascript: links", () => {
    const html = renderSummary("[a](https://x.dev) [b](javascript:alert(1))", ref, "s.md");
    expect(html).toContain('href="https://x.dev"');
    expect(html).toContain('href="#"');
  });
});
