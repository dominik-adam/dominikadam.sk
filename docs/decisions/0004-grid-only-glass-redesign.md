# 0004: Grid-only home page, glass design, no personal content

Date: 2026-12-01 · Status: accepted (supersedes the hero/about/diagram parts of 0003; glass and motion amended by 0005)

## Context

The owner decided the site is "a page to show off fun projects", not a page about a person, and asked
for "no top bar, no title, no projects description, only grid", designed "like iOS, glass elements,
animations, bit more color" with "rich but smooth" motion.

## Decision

- **Content:** the home page is only the card grid plus a visually hidden `<h1>`. Removed: hero, name,
  bio, location, About, contact/CV buttons, the email feature (`PUBLIC_CONTACT_EMAIL`), header, footer
  and the "How it fits together" diagram. Meta tags and OG images carry no personal details.
- **Mesh:** four radial-gradient blobs on a fixed layer behind everything. They are pre-softened
  gradients, not `filter: blur`, so only their `transform` animates (38–50 s drift). `--mesh-opacity`
  is 0.85 in light and 0.6 in dark mode.
- **Glass:** `backdrop-filter: blur(28px) saturate(180%)`, 62% / 60% fills, hairline borders, an inset
  highlight and layered shadows. Browsers without `backdrop-filter` get a 78% fill.
- **Accents:** each card has a gradient (`from`/`to`, decoration only) and a text-safe `ink` per theme.
  `tests/accent.test.ts` computes WCAG contrast against the worst case: the most saturated blob at full
  mesh opacity under the glass, under the chip tint. The first palette failed (3.3–4.5:1 in light
  mode), so the light inks were darkened to Tailwind 800/900-level shades. All now pass 4.5:1.
- **Motion:**
  - Spring easing via CSS `linear()` on hover lift and press.
  - Scroll-in rise via `animation-timeline: view()`, behind `@supports`; browsers without it show the
    cards static.
  - Pointer tilt (±5°) with icon parallax: ~1 KB of JS, fine pointers only, rAF-throttled, writes CSS
    variables only.
  - Cross-document View Transitions with `@view-transition { navigation: auto }`: no router JS, and the
    card morphs into the detail header (`view-transition-name: card-<slug>` and `icon-<slug>`).
  - All of it is disabled under `prefers-reduced-motion`.

## Consequences

- Measured locally (Lighthouse mobile preset, 3 runs per page): Performance 99–100, Accessibility 100,
  Best practices 100, SEO 100, CLS 0. The status page now sends CORS `*`, so the 96 from ADR 0002 is
  gone.
- Glass with heavy blur costs GPU time on low-end phones. It is kept to one blur per card and no blur
  on the mesh.
- View Transitions and scroll-driven animations are progressive enhancements. Firefox currently gets
  plain navigation and static cards.
