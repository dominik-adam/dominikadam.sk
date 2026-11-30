import { readFile } from "node:fs/promises";
import { join } from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

/** Open Graph images (1200x630 PNG), rendered at build time with Satori + resvg. */

type Child = VNode | string;
interface VNode {
  type: string;
  props: { style?: Record<string, unknown>; children?: Child | Child[] };
}
const h = (type: string, style: Record<string, unknown>, ...children: Child[]): VNode => ({
  type,
  props: { style, children },
});

const fontDir = join(process.cwd(), "node_modules/@fontsource/inter/files");
let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 600 | 800; style: "normal" }[]>;
const loadFonts = () =>
  (fonts ??= Promise.all(
    ([400, 600, 800] as const).map(async (weight) => ({
      name: "Inter",
      data: await readFile(join(fontDir, `inter-latin-${weight}-normal.woff`)),
      weight,
      style: "normal" as const,
    })),
  ));

const C = {
  bg: "#0e0f12",
  text: "#ededef",
  muted: "#a1a1aa",
  accent: "#fb923c",
  border: "#2a2d33",
  chip: "#2a1a10",
};

export interface OgInput {
  kicker: string;
  title: string;
  subtitle: string;
  chips?: string[];
  badge?: string;
}

export async function renderOg(input: OgInput): Promise<Buffer> {
  const tree = h(
    "div",
    {
      // Satori sizes this box without its padding: 1200x630 minus 2x80 and 2x72.
      width: 1040,
      height: 486,
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: "72px 80px",
      background: `linear-gradient(135deg, ${C.bg} 0%, #17130f 100%)`,
      color: C.text,
      fontFamily: "Inter",
    },
    h(
      "div",
      { display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 28 },
      h(
        "div",
        { display: "flex", alignItems: "center", gap: 18, color: C.muted, fontWeight: 600 },
        h(
          "div",
          {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 52,
            height: 52,
            borderRadius: 10,
            background: C.text,
            color: C.bg,
            fontSize: 22,
            fontWeight: 800,
          },
          "DA",
        ),
        input.kicker,
      ),
      ...(input.badge
        ? [
            h(
              "div",
              {
                display: "flex",
                padding: "8px 20px",
                borderRadius: 999,
                border: `2px solid ${C.border}`,
                color: C.accent,
                fontSize: 24,
                fontWeight: 600,
              },
              input.badge,
            ),
          ]
        : []),
    ),
    h(
      "div",
      { display: "flex", flexDirection: "column", gap: 24 },
      h(
        "div",
        {
          fontSize: input.title.length > 18 ? 76 : 96,
          fontWeight: 800,
          letterSpacing: -3,
          lineHeight: 1,
        },
        input.title,
      ),
      h(
        "div",
        { fontSize: 36, color: C.muted, lineHeight: 1.3, maxWidth: 1000, fontWeight: 400 },
        input.subtitle,
      ),
    ),
    h(
      "div",
      { display: "flex", gap: 14, flexWrap: "wrap" },
      ...(input.chips ?? []).slice(0, 6).map((c) =>
        h(
          "div",
          {
            display: "flex",
            padding: "8px 18px",
            borderRadius: 8,
            background: C.chip,
            color: C.accent,
            fontSize: 24,
            fontWeight: 600,
          },
          c,
        ),
      ),
    ),
  );

  // Satori accepts React-like element objects; our VNode is a structural subset of ReactNode.
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: await loadFonts(),
  });
  return new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
}
