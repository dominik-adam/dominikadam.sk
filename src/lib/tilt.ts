/**
 * Subtle 3D tilt for `[data-tilt]` cards: the card leans toward the pointer and its icon shifts a
 * little further (parallax). Only on fine pointers with motion allowed; writes two CSS custom
 * properties per frame at most, so the browser only recomposites a transform.
 */
const MAX_DEG = 5;
/** A little longer than the spring transition (--duration-spring, 600 ms). */
const SETTLE_MS = 700;

export function tiltFor(x: number, y: number, rect: { width: number; height: number }) {
  const nx = Math.min(1, Math.max(0, x / rect.width)) - 0.5;
  const ny = Math.min(1, Math.max(0, y / rect.height)) - 0.5;
  return { rx: +(-ny * 2 * MAX_DEG).toFixed(2), ry: +(nx * 2 * MAX_DEG).toFixed(2) };
}

export function enableTilt(root: ParentNode = document): void {
  if (typeof window === "undefined") return;
  const ok =
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!ok) return;

  for (const el of root.querySelectorAll<HTMLElement>("[data-tilt]")) {
    let frame = 0;
    let settle: ReturnType<typeof setTimeout> | undefined;
    let rect: DOMRect | undefined;
    el.addEventListener("pointerenter", () => {
      rect = el.getBoundingClientRect();
      el.classList.add("tilting");
    });
    // Back to a flat 2D transform once the card has settled, so no 3D layer stays around.
    // The swap is visually a no-op (all angles are 0), so skip the transition for it.
    const flatten = () => {
      if (el.matches(":hover") || !el.classList.contains("tilting")) return;
      el.style.transition = "none";
      el.classList.remove("tilting");
      void el.offsetWidth; // apply the flat transform before transitions come back
      el.style.transition = "";
    };
    el.addEventListener("transitionend", (e) => {
      if (e.target === el && e.propertyName === "transform") flatten();
    });
    el.addEventListener("pointermove", (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        rect ??= el.getBoundingClientRect();
        const { rx, ry } = tiltFor(e.clientX - rect.left, e.clientY - rect.top, rect);
        el.style.setProperty("--rx", `${rx}deg`);
        el.style.setProperty("--ry", `${ry}deg`);
        // Unitless copies for parallax offsets (calc(var(--px) * 1px)).
        el.style.setProperty("--px", `${ry}`);
        el.style.setProperty("--py", `${-rx}`);
      });
    });
    el.addEventListener("pointerleave", () => {
      cancelAnimationFrame(frame);
      frame = 0;
      rect = undefined;
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--px", "0");
      el.style.setProperty("--py", "0");
      // transitionend does not fire if nothing changed or the transition was interrupted.
      clearTimeout(settle);
      settle = setTimeout(flatten, SETTLE_MS);
    });
  }
}
