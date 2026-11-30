# AGENTS.md — `dominikadam.sk` (portfolio gallery)

Build brief for coding agents. Read fully before starting.

## Goal

A **modern, polished** gallery at `https://dominikadam.sk` that shows off fun projects: AI experiments,
games and tools. A visitor should see every project at a glance and get to any live demo or repo in one
click. **The page is about the projects, not about a person** (owner's decision, 2026-12-01): no name,
bio, location, photo, contact links or CV anywhere on the site, in meta tags or in OG images.

## Portfolio rules (shared by every repo)

This repo is one piece of Dominik Adam's AI-engineering portfolio (github.com/dominik-adam). The goal of
the whole portfolio is to get hired as an **AI engineer (applications)**: show that the author can build,
**measure** and ship AI systems. Repos are loosely connected: each one must build, run and be useful on
its own; integrations with sibling repos are optional and documented.

**Sibling repos:** `infra` (VPS, Caddy, deploy workflow, status page), `dominikadam.sk` (gallery),
`race-control` (RAG), `pit-wall` (agent, Java), `scrutineer` (eval tool), `model-gateway` (LLM gateway),
`suspect-lm` (fine-tuned model), `interrogation` (game), `llm-poh` (learning site), `dominik-adam` (profile).

### Hard constraints
- **0 EUR running cost.** Use open-source models, Ollama, or free API tiers (Gemini, Groq, Mistral
  "Experiment", GitHub Models, OpenRouter `:free` models). Never require a paid key. A Claude Pro
  subscription is **not** an API key and must never be wired into an app.
- **Runs locally without any API key** (Ollama or a local model), so a reviewer can clone and run it.
- Free-tier limits are real: cache responses, rate-limit public endpoints, degrade gracefully.
- Before relying on any external API, model licence or free tier, **verify its current terms, limits and
  licence at build time** and record what you found (with the date) in `docs/decisions/`.
- Local dev GPU is an RTX 3050 Ti laptop (4 GB VRAM). Heavy training goes to free Kaggle/Colab.
- Production host: a single VPS with **4 GB RAM**, apps on `*.dominikadam.sk`. Every container has a
  memory limit. No LLM inference on the VPS except the small quantized model served by `model-gateway`.
- Public demos call LLMs through `model-gateway` (OpenAI-compatible) when deployed; locally they call
  Ollama directly. The LLM base URL / model / key come from environment variables.

### Engineering standards
- **README sells the project:** problem, live link or GIF, architecture diagram (Mermaid), results with
  real numbers, trade-offs considered, how to run. Many reviewers only read the README. Keep it honest:
  never invent numbers; placeholders stay visibly marked `TBD` until measured.
- **Evals and tests are the differentiator.** Every AI behaviour has a measured metric. Unit tests for
  deterministic code. CI on GitHub Actions runs lint, type checks and tests on every push and PR.
- Python: 3.12+, `uv`, `ruff` (lint + format), `mypy --strict` or `pyright`, `pytest`.
  TypeScript: `strict`, ESLint, Prettier, Vitest. Java: Gradle, JUnit 5, Spotless.
- Config via environment variables; commit `.env.example`, never `.env` or secrets.
- Docker images are built in CI **for `linux/arm64` (the VPS is ARM)** and pushed to GHCR; the VPS never builds. Deployment goes through the
  reusable workflow in the `infra` repo.
- `portfolio.json` at the repo root stays up to date (feeds the gallery card; schema in the
  `dominikadam.sk` repo). Update `headline_metric` when real results exist.
- Architecture decisions go in `docs/decisions/NNNN-title.md` (short ADRs).
- Licence: MIT for code unless the brief says otherwise. Respect data/model licences and say so in the README.
- Commits: small, conventional-commit style messages. Never add `Co-Authored-By` or "Generated with" lines.

### How to work in this repo
1. Read this whole file first. Work milestone by milestone, in order.
2. A milestone is done only when **all** its acceptance criteria pass and CI is green.
3. When a decision is not covered here, pick the simplest option that keeps the constraints above,
   write a short ADR, and continue. Ask the owner only for things that are genuinely theirs to decide
   (accounts, secrets, spending, public posting).
4. Keep the README in sync with what actually exists.

## Content

- **Home page = the project grid only.** No top bar, no visible title, no intro text, no diagram, no
  footer. A visually hidden `<h1>` and a meaningful `<title>`/meta description ("Fun projects — AI
  experiments, games and tools") keep it accessible and indexable.
- **Project cards:** one per project, **generated from data** (see below). Each card: app-style icon
  tile in the project's accent colour, title, tagline, stack chips, headline metric, status badge
  (planned / in progress / live), live up/down dot from the status page, buttons "Live demo" (only when
  `status` is `live`) and "Code" (GitHub). The whole card links to the detail page.
- **Project detail page** per project at `/projects/<slug>`: longer summary, results, stack, links.
  Short URLs; auto-generated OG images. Same rule: projects only.
- Per-card accent colour and icon glyph live in `src/data/repos.ts` (presentation, not project data).

## Data: `portfolio.json` in each project repo

At build time, fetch `portfolio.json` from the default branch of each listed repo (GitHub raw/API,
unauthenticated or with a read-only token from env). The repo list lives in `src/data/repos.ts`.
Validate with Zod; a repo with a missing or invalid file shows a fallback card and logs a build warning,
**the build never fails because one repo is broken**.

Schema (keep this file as the source of truth; projects copy it):

```json
{
  "slug": "race-control",
  "title": "race-control",
  "tagline": "RAG that drafts F1 stewards' decisions, scored against the real stewards",
  "status": "planned",
  "stack": ["Python", "Qdrant", "FastAPI"],
  "demo_url": "https://racecontrol.dominikadam.sk",
  "repo_url": "https://github.com/dominik-adam/race-control",
  "status_key": "race-control",
  "headline_metric": { "label": "Penalty accuracy", "value": "TBD", "detail": "closed-book → +articles → +precedents" },
  "order": 10,
  "summary_md": "docs/portfolio-summary.md"
}
```

`status`: `planned | in-progress | live`. `headline_metric.value` stays `"TBD"` until measured; the card
then shows "results coming" instead of a fake number.

Rebuild: on push, nightly via scheduled GitHub Action, and via `repository_dispatch` so a project repo
can trigger a rebuild after its evals update.

## Live status

Read badge/status data from Gatus at `status.dominikadam.sk` **client-side** (small script, fails
silently to a grey dot) so the static build does not depend on it.

## Design

iOS-inspired: frosted glass over a vivid, slowly drifting colour mesh (blue, violet, pink, orange),
"rich but smooth" motion, a bit more colour. Owner's decisions, 2026-12-01.

- Astro, static output. Client JS only for the status dots and the card tilt (both optional).
- **Glass:** translucent fills tinted toward each card's accent, hairline light borders, an inner
  highlight, soft layered shadows, large radii. **No `backdrop-filter` over the animated mesh** (it
  re-blurs every card every frame; ADR 0005). Text must meet **WCAG AA over the glass in the worst
  case** (the most saturated blob directly behind it) in light and dark mode; `tests/accent.test.ts`
  enforces it.
- **Mesh:** four soft radial-gradient blobs, transform-only drift animation, no `filter: blur`,
  **paused while the window is unfocused or the tab is hidden**.
- **Motion:** spring-like hover/press on cards, cards rising in on scroll (scroll-driven CSS
  animations), subtle 3D tilt with icon parallax on fine pointers, cross-document View Transitions
  (card → detail page). Animate only `transform`/`opacity`; 3D transforms only while a card is
  hovered; everything off under `prefers-reduced-motion`.
- **Performance budget (ADR 0005):** an idle page only composites: 0 paints and 0 raster tasks with
  no input, and close to zero work while the window is unfocused. Check with `npm run perf`.
- Shared design tokens with `llm-poh` (`src/styles/tokens.css`; keep them portable).
- Responsive down to 360 px. Lighthouse ≥ 95 in all categories; no layout shift.

## Milestones

1. **Skeleton:** Astro + TypeScript strict, tokens, layout, CI (lint, typecheck, build,
   Lighthouse CI). *Acceptance:* builds; Lighthouse ≥ 95 locally.
2. **Data-driven cards:** fetch + validate `portfolio.json`, fallback cards, `repos.ts`, detail pages,
   OG images. *Acceptance:* works with a mix of valid, invalid and missing files (unit tests).
3. **Status dots** (the portfolio diagram was dropped in milestone 6). *Acceptance:* page fully works with the status page offline.
4. **Deploy:** static deploy through the `infra` reusable workflow; nightly + dispatch rebuilds.
   *Acceptance:* live at `dominikadam.sk`, `www.` redirects to apex.
5. **README:** screenshot, how the data pipeline works, Lighthouse scores.
6. **Redesign (2026-12-01):** grid-only home page, no personal content, glass + mesh design, motion as
   above. *Acceptance:* Lighthouse ≥ 95 in CI, CLS 0, AA contrast test passes, works at 360 px.
