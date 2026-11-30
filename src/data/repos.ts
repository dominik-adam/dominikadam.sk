/**
 * Repos whose `portfolio.json` feeds the gallery. Order on the page comes from each file's `order`
 * field; this list only decides which repos are included.
 */
export interface RepoRef {
  owner: string;
  repo: string;
}

export const OWNER = "dominik-adam";

export const repos: readonly RepoRef[] = [
  "race-control",
  "pit-wall",
  "interrogation",
  "suspect-lm",
  "scrutineer",
  "model-gateway",
  "llm-poh",
  "infra",
].map((repo) => ({ owner: OWNER, repo }));
