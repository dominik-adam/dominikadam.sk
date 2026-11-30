/**
 * Per-card accent colours. `from`/`to` paint the icon tile and glows (decoration only); `ink` is
 * text-safe on light glass and `inkDark` on dark glass (both >= 4.5:1 against the glass fill).
 */
export const accents = {
  blue: { from: "#5b9dff", to: "#2563eb", ink: "#1e40af", inkDark: "#a8c8ff" },
  violet: { from: "#c084fc", to: "#7c3aed", ink: "#5b21b6", inkDark: "#dcc2ff" },
  pink: { from: "#f9a8d4", to: "#db2777", ink: "#831843", inkDark: "#ffb3d9" },
  orange: { from: "#fdba74", to: "#ea580c", ink: "#7c2d12", inkDark: "#ffc58f" },
  teal: { from: "#5eead4", to: "#0d9488", ink: "#134e4a", inkDark: "#8af0e0" },
  green: { from: "#86efac", to: "#16a34a", ink: "#14532d", inkDark: "#9af0b8" },
  indigo: { from: "#a5b4fc", to: "#4f46e5", ink: "#3730a3", inkDark: "#c3cbff" },
  red: { from: "#fca5a5", to: "#dc2626", ink: "#991b1b", inkDark: "#ffb4b4" },
} as const;

export type AccentName = keyof typeof accents;
export type Accent = (typeof accents)[AccentName];

const order = Object.keys(accents) as AccentName[];

/** The configured accent, or a stable one derived from the slug. */
export function accentFor(slug: string, preferred?: AccentName): Accent {
  if (preferred) return accents[preferred];
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return accents[order[h % order.length] ?? "blue"];
}

/** Icon glyph: the configured one, or initials of the slug's words (max 2 characters). */
export function glyphFor(slug: string, preferred?: string): string {
  if (preferred) return preferred;
  const words = slug.split("-").filter(Boolean);
  const raw =
    words.length > 1
      ? words
          .slice(0, 2)
          .map((w) => w[0])
          .join("")
      : (words[0] ?? "?").slice(0, 2);
  return raw.toUpperCase();
}

/** Inline CSS custom properties for a card or page. */
export const accentStyle = (a: Accent) =>
  `--a-from:${a.from};--a-to:${a.to};--a-ink:${a.ink};--a-ink-dark:${a.inkDark}`;
