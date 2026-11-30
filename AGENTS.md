# AGENTS.md — `dominikadam.sk` (portfolio gallery)

Build brief for coding agents. Read fully before starting.

## Goal

A simple but **modern, polished** gallery at `https://dominikadam.sk`. It's the homepage of Dominik Adam's
AI-engineering portfolio. A recruiter should understand in 10 seconds who he is and what he built, and get
to any live demo or repo in one click. It replaces whatever is at the root domain today.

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

- **Hero:** name, one-line positioning ("Backend engineer building and measuring AI systems"), location
  (Brno, Czechia), links: GitHub, LinkedIn, email (obfuscated), CV ("on request" → `cv.dominikadam.sk`).
- **Project grid:** one card per project, **generated from data** (see below). Each card: title, tagline,
  stack chips, headline metric, status badge (planned / in progress / live), live up/down dot from the
  status page, buttons "Live demo" (subdomain) and "Code" (GitHub).
- **Project detail page** per project at `/projects/<slug>`: longer summary, architecture image or
  diagram, results, links. Short URLs; good Open Graph previews (auto-generated OG images).
- **How it fits together:** one diagram of how the projects connect (race-control ↔ pit-wall via MCP,
  everything evaluated by scrutineer, all demos calling model-gateway, suspect-lm powering the game).
- **About:** short bio (five years of Java/Spring for Czech public-sector systems, Ing. in AI at MUNI).
- Footer: link to `status.dominikadam.sk` and to the profile README.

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

- Astro, static output, zero client JS except the status dots and small enhancements.
- Shared design tokens with `llm-poh` (put them in `src/styles/tokens.css`; keep them portable).
- Modern and calm: strong typography, generous spacing, dark and light mode, subtle motion
  (respect `prefers-reduced-motion`), responsive down to 360 px.
- Lighthouse ≥ 95 in all categories; WCAG AA contrast; no layout shift.

## Milestones

1. **Skeleton:** Astro + TypeScript strict, tokens, layout, hero, about, CI (lint, typecheck, build,
   Lighthouse CI). *Acceptance:* builds; Lighthouse ≥ 95 locally.
2. **Data-driven cards:** fetch + validate `portfolio.json`, fallback cards, `repos.ts`, detail pages,
   OG images. *Acceptance:* works with a mix of valid, invalid and missing files (unit tests).
3. **Status dots + portfolio diagram.** *Acceptance:* page fully works with the status page offline.
4. **Deploy:** static deploy through the `infra` reusable workflow; nightly + dispatch rebuilds.
   *Acceptance:* live at `dominikadam.sk`, `www.` redirects to apex.
5. **README:** screenshot, how the data pipeline works, Lighthouse scores.
