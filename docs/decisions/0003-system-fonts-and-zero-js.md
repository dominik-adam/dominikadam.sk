# 0003: System font stack on the page, Inter only in OG images, almost no JS

Date: 2026-11-30 · Status: accepted (diagram and hero parts superseded by 0004)

## Context

Targets: Lighthouse ≥ 95 everywhere, no layout shift, a page that feels instant on a phone.

## Decision

- The page uses a system font stack (`system-ui`, Segoe UI, SF, Roboto) behind `"Inter"`, so a
  visitor with Inter installed gets it, and nobody downloads a web font. No font swap means no layout
  shift and no render-blocking request.
- Open Graph images are rendered at build time with Satori + resvg using Inter from
  `@fontsource/inter` (OFL-1.1), so previews look the same everywhere.
- CSS is inlined into each page (`inlineStylesheets: "always"`). The only client JS is the status
  dots script and the email de-obfuscation (both tiny, both optional).
- The "How it fits together" diagram is a hand-placed inline SVG instead of Mermaid, which would need
  a large client runtime. On narrow screens it is replaced by the same relationships as a list.

## Consequences

- Headings look slightly different per OS. Acceptable for a calm, fast page.
- Measured locally 2026-11-30 (Lighthouse mobile preset, 3 runs): Performance 99–100,
  Accessibility 100, Best practices 96–100, SEO 100, CLS 0.
