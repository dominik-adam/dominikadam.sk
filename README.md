# dominikadam.sk

A gallery of fun projects: AI experiments, games and tools, each with a live demo or its code one
click away. It's a fast static site with frosted-glass cards over a slowly drifting colour mesh.

> **Status:** live at [dominikadam.sk](https://dominikadam.sk).

![The gallery in light mode: frosted-glass project cards over a blue, violet, pink and orange colour mesh](docs/screenshot.png)

<details>
<summary>Dark mode</summary>

![The gallery in dark mode](docs/screenshot-dark.png)

</details>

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
    Z -->|valid| C["card + detail page + OG image"]
    Z -->|missing / invalid| FB["fallback card + build warning"]
    C --> D["static dist/"]
    FB --> D
    D --> L["lint · typecheck · tests · Lighthouse ≥ 95"]
  end
  repos --> F
  L -->|"deploy-static.yml (infra)"| VPS["VPS: /srv/sites/gallery<br/>Caddy"]
  VPS --> B["Browser"]
  G["status.dominikadam.sk (Gatus)"] -. "client-side, optional" .-> B
```

- **Cards build themselves.** Every project repo has a `portfolio.json`; the build fetches them,
  validates each with Zod ([schema](src/lib/schema.ts)) and renders a card, a detail page at
  `/projects/<slug>` and an Open Graph image. The numbers are the latest measured results, never
  hand-copied. An unmeasured metric (`"TBD"`) shows as "Results coming".
- **One broken repo can't break the site.** A missing, unreachable, malformed or invalid file becomes
  a fallback card and a build warning ([ADR 0001](docs/decisions/0001-build-time-portfolio-data.md)).
- **Rebuilds automatically** on push, every night, and when a project dispatches `portfolio-updated`
  after its evals change.
- **Live up/down dots** come from [status.dominikadam.sk](https://status.dominikadam.sk), read in
  the browser. If the status page is down the dots go grey and nothing else changes
  ([ADR 0002](docs/decisions/0002-client-side-status-dots.md)).

## Design

iOS-style glass with motion that stays smooth ([ADR 0004](docs/decisions/0004-grid-only-glass-redesign.md)):

- **Colour mesh:** four soft radial-gradient blobs (blue, violet, pink, orange) drift for 38–50 s
  each. They're pre-softened gradients, not `filter: blur`, so only a `transform` animates.
- **Glass without the GPU bill:** translucent fills tinted toward each card's accent, hairline
  borders, an inner highlight and layered shadows. There is no `backdrop-filter`: over a moving
  mesh it re-blurs every card on every frame. Each card has its own accent colour and an
  app-style icon tile.
- **Motion:**
  - spring-eased hover and press (CSS `linear()`);
  - cards rise in as they scroll into view (scroll-driven CSS animations);
  - a ±5° pointer tilt with icon parallax (~1 KB of JS, mouse and trackpad only);
  - the card morphs into the detail page with cross-document View Transitions, without router JS.
- **Reduced motion:** all of the above is off under `prefers-reduced-motion`.
- **Costs nothing when you're not looking:** the mesh pauses when the window loses focus or the tab
  is hidden, and cards are only 3D while hovered.
- **Readable glass:** [`tests/accent.test.ts`](tests/accent.test.ts) checks WCAG AA (4.5:1) for every
  text colour against the worst case, the most saturated blob right behind the glass, in light and
  dark mode. The first palette failed this test, and the inks were darkened until it passed.

## Results

Lighthouse, measured locally on 2026-12-01 (mobile preset, 3 runs per page). CI fails below 95 in
any category and publishes the scores in each run's summary.

| Page                     | Performance | Accessibility | Best practices | SEO | CLS |
| ------------------------ | ----------- | ------------- | -------------- | --- | --- |
| `/`                      | 100         | 100           | 100            | 100 | 0   |
| `/projects/race-control` | 100         | 100           | 100            | 100 | 0   |

**Performance budget: an idle page only composites**
([ADR 0005](docs/decisions/0005-performance-budget-idle-composites-only.md)). The table is from
`npm run perf`: a Chrome trace, 10 s per phase, at 1920×1080. "Before" is the first glass design,
which used `backdrop-filter`.

| Phase            | Metric               | Before | After  |
| ---------------- | -------------------- | ------ | ------ |
| Idle             | GPU main thread busy | 45.1 % | 9.5 %  |
| Idle             | Paints / raster      | 0 / 0  | 0 / 0  |
| Hovering cards   | GPU main thread busy | 72.1 % | 15.8 % |
| Hovering cards   | Paints per second    | 222    | 18     |
| Window unfocused | Frames per second    | 179    | 0.1    |

Tests: 36 unit tests (Vitest) cover:

- the loader with valid, minimal, missing, offline, malformed and invalid files;
- the markdown renderer and the status parser;
- the dots with the status page offline;
- the tilt maths and idle detection;
- the contrast budget.

## Trade-offs

- **Build-time data, not runtime.** No backend and instant pages, at the cost of data being up to a
  day old. `repository_dispatch` closes that gap when it matters (after evals).
- **Faked glass instead of `backdrop-filter`.** Up close the cards look slightly less frosted. In
  exchange they cost far less GPU while idle and hovered (see Results).
- **Progressive motion.** View Transitions and scroll-driven animations are enhancements. Browsers
  without them get plain navigation and static cards.
- **System fonts.** No web-font download and no layout shift; headings vary a little per OS
  ([ADR 0003](docs/decisions/0003-system-fonts-and-zero-js.md)).
- **Demo buttons only for `live` projects**, so no visitor clicks into a subdomain that doesn't exist
  yet.

## Add a project

1. Add `portfolio.json` to the project repo (example below; schema in
   [`src/lib/schema.ts`](src/lib/schema.ts)).
2. Add the repo, its accent colour and its icon glyph to [`src/data/repos.ts`](src/data/repos.ts).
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
npm run perf       # Chrome trace: idle / hover / unfocused budget (needs Chrome + npm run preview)
```

Optional environment variables are listed in [`.env.example`](.env.example).

## Deploy

[`ci.yml`](.github/workflows/ci.yml) uploads `dist/` as an artifact and hands it to the reusable
[`deploy-static.yml`](https://github.com/dominik-adam/infra/blob/main/.github/workflows/deploy-static.yml)
workflow in the infra repo. That workflow sends the files through a restricted SSH deploy gate to
`/srv/sites/gallery/releases/<id>` and switches `current` atomically. Caddy serves the site, and
`www.` redirects to the apex domain.

## Licence

Code: MIT. Inter (OG images only) is under the SIL Open Font License 1.1.
