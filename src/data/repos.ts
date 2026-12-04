/**
 * Repos whose `portfolio.json` feeds the gallery. Order on the page comes from each file's `order`
 * field; this list only decides which repos are included, plus each card's look (accent colour and
 * icon glyph), which is presentation and therefore lives here rather than in the project repos.
 */
import type { AccentName } from "../lib/accent.ts";

export interface RepoRef {
  owner: string;
  repo: string;
  accent?: AccentName;
  glyph?: string;
}

export const OWNER = "dominik-adam";

const entries: Omit<RepoRef, "owner">[] = [
  { repo: "mock-market", accent: "green", glyph: "$" },
  { repo: "race-control", accent: "orange", glyph: "RC" },
  { repo: "pit-wall", accent: "red", glyph: "PW" },
  { repo: "interrogation", accent: "violet", glyph: "?!" },
  { repo: "suspect-lm", accent: "pink", glyph: "SL" },
  { repo: "scrutineer", accent: "green", glyph: "✓" },
  { repo: "model-gateway", accent: "blue", glyph: "GW" },
  { repo: "llm-poh", accent: "teal", glyph: "PO" },
  { repo: "infra", accent: "indigo", glyph: "IF" },
];

export const repos: readonly RepoRef[] = entries.map((r) => ({ owner: OWNER, ...r }));
