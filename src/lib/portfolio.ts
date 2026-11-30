import { portfolioSchema, type PortfolioEntry } from "./schema.ts";
import type { RepoRef } from "../data/repos.ts";

export interface Project extends PortfolioEntry {
  /** Where the data came from. A fallback card is shown when `source` is "fallback". */
  source: "portfolio.json" | "fallback";
  /** Why the fallback was used (only for logs and tests; never shown to visitors). */
  problem?: string;
  /** Markdown of the longer summary, if the repo has one. */
  summary?: string;
  repo: RepoRef;
}

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export interface LoadOptions {
  fetcher?: Fetcher;
  token?: string | undefined;
  warn?: (message: string) => void;
  timeoutMs?: number;
}

const rawUrl = (ref: RepoRef, path: string) =>
  `https://raw.githubusercontent.com/${ref.owner}/${ref.repo}/HEAD/${path}`;

async function getText(url: string, opts: Required<Omit<LoadOptions, "token">> & LoadOptions) {
  const headers: Record<string, string> = { "User-Agent": "dominikadam.sk-build" };
  if (opts.token) headers["Authorization"] = `Bearer ${opts.token}`;
  const res = await opts.fetcher(url, { headers, signal: AbortSignal.timeout(opts.timeoutMs) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/** A card for a repo whose portfolio.json is missing or invalid. */
export function fallbackProject(ref: RepoRef, problem: string): Project {
  return {
    slug: ref.repo.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title: ref.repo,
    tagline: "Details are on GitHub.",
    status: "planned",
    stack: [],
    demo_url: null,
    repo_url: `https://github.com/${ref.owner}/${ref.repo}`,
    status_key: null,
    headline_metric: null,
    order: 1000,
    source: "fallback",
    problem,
    repo: ref,
  };
}

/** Load one repo's entry. Never throws: any problem becomes a fallback card plus a warning. */
export async function loadProject(ref: RepoRef, options: LoadOptions = {}): Promise<Project> {
  const opts = {
    fetcher: options.fetcher ?? fetch,
    warn: options.warn ?? ((m: string) => console.warn(`[portfolio] ${m}`)),
    timeoutMs: options.timeoutMs ?? 10_000,
    token: options.token,
  };
  const name = `${ref.owner}/${ref.repo}`;

  let text: string;
  try {
    text = await getText(rawUrl(ref, "portfolio.json"), opts);
  } catch (e) {
    const problem = `portfolio.json missing or unreachable (${(e as Error).message})`;
    opts.warn(`${name}: ${problem}; using a fallback card`);
    return fallbackProject(ref, problem);
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    const problem = "portfolio.json is not valid JSON";
    opts.warn(`${name}: ${problem}; using a fallback card`);
    return fallbackProject(ref, problem);
  }

  const parsed = portfolioSchema.safeParse(json);
  if (!parsed.success) {
    const problem = parsed.error.issues
      .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("; ");
    opts.warn(`${name}: invalid portfolio.json (${problem}); using a fallback card`);
    return fallbackProject(ref, `invalid portfolio.json: ${problem}`);
  }

  const project: Project = { ...parsed.data, source: "portfolio.json", repo: ref };
  if (parsed.data.summary_md) {
    try {
      project.summary = await getText(rawUrl(ref, parsed.data.summary_md), opts);
    } catch (e) {
      opts.warn(`${name}: summary ${parsed.data.summary_md} unreachable (${(e as Error).message})`);
    }
  }
  return project;
}

/** Load every repo in parallel, drop duplicate slugs, and sort by `order` then title. */
export async function loadPortfolio(
  refs: readonly RepoRef[],
  options: LoadOptions = {},
): Promise<Project[]> {
  const warn = options.warn ?? ((m: string) => console.warn(`[portfolio] ${m}`));
  const all = await Promise.all(refs.map((r) => loadProject(r, { ...options, warn })));
  const seen = new Set<string>();
  const unique = all.filter((p) => {
    if (seen.has(p.slug)) {
      warn(`${p.repo.owner}/${p.repo.repo}: duplicate slug "${p.slug}"; skipped`);
      return false;
    }
    seen.add(p.slug);
    return true;
  });
  return unique.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

let cached: Promise<Project[]> | undefined;

/** Build-time entry point: fetched once per build and shared by every page. */
export function getProjects(refs: readonly RepoRef[]): Promise<Project[]> {
  cached ??= loadPortfolio(refs, { token: process.env["GITHUB_TOKEN"] || undefined });
  return cached;
}
