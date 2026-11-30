# 0005: Performance budget — an idle page composites, it never repaints

Date: 2026-12-01 · Status: accepted (amends the glass and motion parts of 0004)

## Context

The owner reported that YouTube lagged while the gallery was open on a second monitor, and that
"grids of objects" flashed for a moment after animations. The cause was the 0004 design: four infinite
drift animations moved the mesh behind 8 cards with `backdrop-filter: blur(28px) saturate(180%)`. A
moving backdrop forces every card's blur to be recomputed on every frame (60–144 Hz) while the tab is
visible, even when nobody is using it. That GPU load starves other apps. The flashing grids are Chrome
drawing unfinished raster tiles while the GPU falls behind, made worse by permanently 3D-transformed
cards.

## Decision

**Budget:** with no input, the page may only composite. That means 0 `Paint` and 0 `RasterTask` events
while idle, and close to zero work of any kind while the window is unfocused or hidden.

1. **No `backdrop-filter` over the animated mesh.** Only soft gradients sit behind the cards, so a blur
   adds almost nothing visible. Glass is now a static translucent fill tinted 14% toward the card's
   accent (this replaces the saturate boost), plus the existing inner highlight, hairline border and
   shadow. `tests/accent.test.ts` now also checks contrast on the tinted fill.
2. **Mesh pauses when unused.** `src/lib/idle.ts` sets `<html data-idle>` on window `blur` and on
   `visibilitychange` to hidden, and CSS sets `animation-play-state: paused`. It is still
   transform-only and uses no `filter`.
3. **No idle 3D layers.**
   - Cards are 2D at rest (`translateY(0) scale(1)`). The `perspective()` tilt applies only while
     the `.tilting` class is set (pointer over the card). After the pointer leaves and the card
     settles, the class is removed without a transition.
   - The icon parallax uses `translate()`, not `translate3d()`.
   - The deeper hover shadow is a separate pseudo-element that fades in with `opacity`, instead of
     an animated `box-shadow`.
   - The scroll-in animation uses `fill-mode: backwards`, so it stops applying once a card is in view.
4. **View transitions** now snapshot plain layers, because nothing is blurred any more.

## Measurement

`npm run perf` (`scripts/perf-trace.mjs`): headless Chrome, 1920×1080, 10 s per phase, Chrome trace.
Busy time is the union of top-level tasks per thread, as a share of wall time. Headless Chrome is
not frame-limited, so frame counts are higher than on a real 60 Hz display. Compare the numbers
relative to each other.

| Phase            | Metric                   | Before (0004)          | After  |
| ---------------- | ------------------------ | ---------------------- | ------ |
| Idle             | GPU main thread busy     | 45.1 %                 | 9.5 %  |
| Idle             | Viz compositor busy      | 29.4 %                 | 6.0 %  |
| Idle             | Renderer compositor busy | 10.9 %                 | 5.4 %  |
| Idle             | Paint / RasterTask       | 0 / 0                  | 0 / 0  |
| Hover sweep      | GPU main thread busy     | 72.1 %                 | 15.8 % |
| Hover sweep      | Renderer main busy       | 19.6 %                 | 9.4 %  |
| Hover sweep      | Paint per s              | 222                    | 18     |
| Hover sweep      | RasterTask per s         | 253                    | 32     |
| Window unfocused | Frames drawn per s       | 179 (no pause existed) | 0.1    |
| Window unfocused | GPU main thread busy     | 45 % (same as idle)    | 0.0 %  |

The unfocused phase sets the same `data-idle` flag that the blur handler sets, because headless Chrome
cannot take focus away from a visible page. The detection itself is unit-tested.

Lighthouse (mobile preset, 3 runs per page): 100 / 100 / 100 / 100 on `/` and on
`/projects/race-control`, CLS 0.

## Consequences

- The cards look slightly less "frosted" up close, but the colour comes from the tint and the mesh.
  Side by side with the old version the difference is small.
- A focused, visible page still composites the mesh drift every frame. That is cheap: four static
  textures and no re-blur, which shows up as roughly 10 % GPU-thread time in headless Chrome. It
  costs nothing once focus leaves.
- Any future effect has to pass `npm run perf` with 0 paints while idle.
