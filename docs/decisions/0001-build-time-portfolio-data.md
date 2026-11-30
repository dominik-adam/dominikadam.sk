# 0001: Cards come from each repo's portfolio.json at build time

Date: 2026-11-30 · Status: accepted

## Context

The gallery must show the latest state of 8+ repos without anyone copying numbers by hand, and a
broken or missing file in one repo must never break the homepage.

## Decision

- `src/data/repos.ts` lists the repos. At build time `src/lib/portfolio.ts` fetches
  `https://raw.githubusercontent.com/<owner>/<repo>/HEAD/portfolio.json` (`HEAD` = default branch)
  for all of them in parallel, with a 10 s timeout each.
- Every file is validated with Zod (`src/lib/schema.ts`, the source of truth for the schema). A
  missing file, network error, malformed JSON or schema violation becomes a **fallback card**
  (title, "Details are on GitHub", Code button) plus a `[portfolio]` build warning. The loader never
  throws, so the build never fails because of one repo.
- Optional `summary_md` is a relative `.md` path inside the repo (no `..`, no leading `/`). It is
  fetched the same way and rendered with `marked`; raw HTML is escaped and relative links/images are
  resolved to GitHub.
- The fetch happens once per build and is shared by the home page, detail pages and OG images.
- Rebuilds: on push, nightly (03:17 UTC), and on `repository_dispatch` (`portfolio-updated`).

## External service check (2026-11-30)

- `raw.githubusercontent.com` serves public files without authentication; all 8 repos returned 200
  today. GitHub does not publish a fixed rate limit for raw downloads and has been tightening limits
  for unauthenticated traffic, so CI passes its read-only `GITHUB_TOKEN` as a Bearer token. A build
  makes about 9–16 requests, far below any limit. Locally no token is needed.
- Cost: 0 EUR.

## Consequences

- Data is at most one day stale unless a project repo dispatches a rebuild.
- A project can break its own card (fallback) but nobody else's. Tests in `tests/portfolio.test.ts`
  cover valid, minimal, missing, offline, malformed and invalid files and a mix of all of them.
