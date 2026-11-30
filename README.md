# dominikadam.sk

The homepage of my AI-engineering portfolio: a fast, static gallery of the projects I've built, with
live demos and code. A recruiter should know in 10 seconds who I am and what I built, and reach any
demo or repo in one click.

> **Status:** in progress. Built, tested and deployed to the VPS; goes live at
> [dominikadam.sk](https://dominikadam.sk) once DNS moves.

![Screenshot of the gallery home page](docs/screenshot.png)

## How it works

```mermaid
flowchart LR
  subgraph repos["Project repos (GitHub)"]
    PJ1["race-control/portfolio.json"]
    PJ2["pit-wall/portfolio.json"]
    PJ3["… 6 more"]
  end
  subgraph build["GitHub Actions: on push, nightly, repository_dispatch"]
    F["fetch all in parallel<br/>raw.githubusercontent.com"] --> Z["Zod validation"]
    Z -->|valid| C["project card + detail page + OG image"]
    Z -->|missing / invalid| FB["fallback card + build warning"]
    C --> D["static dist/"]
    FB --> D
    D --> L["lint · typecheck · tests · Lighthouse ≥ 95"]
  end
  repos --> F
  L -->|deploy-static.yml (infra)| VPS["VPS: /srv/sites/gallery<br/>Caddy"]
  VPS --> B["Browser"]
  G["status.dominikadam.sk (Gatus)"] -. "client-side, optional" .-> B
```

- **Built with Astro** as a static site. CSS is inlined; the only JavaScript paints the live status
  dots and de-obfuscates the email link. Without JS everything still works.
- **Cards build themselves.** Every project repo has a `portfolio.json`; the build fetches them,
  validates each with Zod ([schema](src/lib/schema.ts)) and renders a card, a detail page at
  `/projects/<slug>` and an Open Graph image. The numbers are always the latest measured results,
  never hand-copied. An unmeasured metric (`"TBD"`) shows as "Results coming".
- **One broken repo can't break the site.** A missing, unreachable, malformed or invalid file becomes
  a fallback card and a build warning ([ADR 0001](docs/decisions/0001-build-time-portfolio-data.md)).
- **Rebuilds automatically** on push, every night, and when a project dispatches `portfolio-updated`
  after its evals change.
- **Live up/down dots** come from [status.dominikadam.sk](https://status.dominikadam.sk), read in
  the browser. If the status page is down the dots go grey and nothing else changes
  ([ADR 0002](docs/decisions/0002-client-side-status-dots.md)).

## Results

Lighthouse, measured locally on 2026-11-30 (mobile preset, 3 runs per page). CI fails below 95 in
any category and publishes the scores in each run's summary.

| Page                     | Performance | Accessibility | Best practices | SEO | CLS |
| ------------------------ | ----------- | ------------- | -------------- | --- | --- |
| `/`                      | 99–100      | 100           | 96\*           | 100 | 0   |
| `/projects/race-control` | 100         | 100           | 100            | 100 | 0   |

\* A console CORS error from the status-dot request. It goes to 100 once the status page sends an
`Access-Control-Allow-Origin` header ([ADR 0002](docs/decisions/0002-client-side-status-dots.md)).

Tests: 23 unit tests (Vitest) for the loader with valid, minimal, missing, offline, malformed and
invalid files, the markdown renderer and the status parser.

## Trade-offs

- **Build-time data, not runtime.** Zero backend and instant pages, at the cost of data being up to
  a day old. `repository_dispatch` closes that gap when it matters (after evals).
- **System fonts.** No web-font download and no layout shift; headings vary a little per OS
  ([ADR 0003](docs/decisions/0003-system-fonts-and-zero-js.md)).
- **Hand-placed SVG diagram instead of Mermaid.** No client runtime; it needs a manual edit when a
  project is added. On phones it turns into a list.
- **Demo buttons only for `live` projects**, so no visitor clicks into a subdomain that doesn't exist
  yet.

## Add a project

1. Add `portfolio.json` to the project repo (example below; schema in
   [`src/lib/schema.ts`](src/lib/schema.ts)).
2. Add the repo name to [`src/data/repos.ts`](src/data/repos.ts).
3. Optional: in the project's CI, trigger a rebuild after evals update:
   `gh api repos/dominik-adam/dominikadam.sk/dispatches -f event_type=portfolio-updated`
   (needs a token with `contents: write` on this repo).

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
  "headline_metric": {
    "label": "Penalty accuracy",
    "value": "TBD",
    "detail": "closed-book → +articles → +precedents"
  },
  "order": 10,
  "summary_md": "docs/portfolio-summary.md"
}
```

`status` is `planned | in-progress | live`. `status_key` must equal the Gatus endpoint `name`.

## Run it

Needs Node 24 (≥ 22.23). No API keys or tokens.

```bash
npm ci
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm test           # unit tests
npm run lint       # ESLint + Prettier
npm run check      # astro check (TypeScript strict)
npm run lhci       # Lighthouse CI against dist/ (needs Chrome)
```

Optional environment variables are listed in [`.env.example`](.env.example).

## Deploy

[`ci.yml`](.github/workflows/ci.yml) uploads `dist/` as an artifact and hands it to the reusable
[`deploy-static.yml`](https://github.com/dominik-adam/infra/blob/main/.github/workflows/deploy-static.yml)
workflow in the infra repo. It ships the files through a restricted SSH deploy gate to
`/srv/sites/gallery/releases/<id>` and switches `current` atomically; Caddy serves it with `www.`
redirecting to the apex.

## Projects

| Project                                                        | What it is                                                               |
| -------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [race-control](https://github.com/dominik-adam/race-control)   | RAG that drafts F1 stewards' decisions, scored against the real stewards |
| [pit-wall](https://github.com/dominik-adam/pit-wall)           | F1 race-strategy agent in Java/Spring AI, with MCP                       |
| [scrutineer](https://github.com/dominik-adam/scrutineer)       | CI-first LLM evaluation tool                                             |
| [model-gateway](https://github.com/dominik-adam/model-gateway) | LLM gateway plus a self-hosted model, end to end                         |
| [suspect-lm](https://github.com/dominik-adam/suspect-lm)       | A 1.5B model fine-tuned to keep secrets under interrogation              |
| [interrogation](https://github.com/dominik-adam/interrogation) | Noir detective game with AI suspects running in your browser             |
| [llm-poh](https://github.com/dominik-adam/llm-poh)             | LLM Pilot's Operating Handbook: an interactive guide to how LLMs work    |
| [infra](https://github.com/dominik-adam/infra)                 | The 4 GB VPS that runs all of it                                         |

## Licence

Code: MIT. Inter (OG images only) is under the SIL Open Font License 1.1.
