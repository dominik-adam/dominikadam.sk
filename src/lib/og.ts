import { readFile } from "node:fs/promises";
import { join } from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import type { Accent } from "./accent.ts";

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

// The same mesh as the site, drawn as stacked radial gradients.
const MESH = [
  "radial-gradient(circle at 8% 12%, rgba(79,124,255,0.95) 0%, rgba(79,124,255,0) 45%)",
  "radial-gradient(circle at 92% 8%, rgba(168,85,247,0.9) 0%, rgba(168,85,247,0) 45%)",
  "radial-gradient(circle at 20% 100%, rgba(255,95,162,0.9) 0%, rgba(255,95,162,0) 50%)",
  "radial-gradient(circle at 95% 95%, rgba(255,159,67,0.95) 0%, rgba(255,159,67,0) 45%)",
  "linear-gradient(#0b0b14, #0b0b14)",
].join(", ");

export interface OgInput {
  title: string;
  subtitle: string;
  chips?: string[];
  badge?: string;
  glyph?: string;
  accent?: Accent;
}

export async function renderOg(input: OgInput): Promise<Buffer> {
  const from = input.accent?.from ?? "#4f7cff";
  const to = input.accent?.to ?? "#a855f7";
  const icon = h(
    "div",
    {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: 120,
      height: 120,
      borderRadius: 32,
      background: `linear-gradient(145deg, ${from}, ${to})`,
      color: "#fff",
      fontSize: 46,
      fontWeight: 800,
      boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
    },
    input.glyph ?? "✦",
  );

  const card = h(
    "div",
    {
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      // Satori sizes boxes without their padding: 1040x470 + 2x56 padding.
      width: 928,
      height: 358,
      padding: 56,
      borderRadius: 48,
      background: "rgba(22,22,30,0.62)",
      border: "2px solid rgba(255,255,255,0.18)",
      color: "#f5f5f7",
    },
    h(
      "div",
      { display: "flex", alignItems: "center", gap: 32 },
      icon,
      h(
        "div",
        { display: "flex", flexDirection: "column", gap: 10, flex: 1 },
        h(
          "div",
          {
            display: "flex",
            fontSize: input.title.length > 16 ? 64 : 76,
            fontWeight: 800,
            letterSpacing: -2.5,
            lineHeight: 1,
          },
          input.title,
        ),
        ...(input.badge
          ? [
              h(
                "div",
                { display: "flex", fontSize: 26, fontWeight: 600, color: "#d1d1d6" },
                input.badge,
              ),
            ]
          : []),
      ),
    ),
    h(
      "div",
      { display: "flex", fontSize: 34, lineHeight: 1.3, color: "#e5e5ea", fontWeight: 400 },
      input.subtitle,
    ),
    h(
      "div",
      { display: "flex", gap: 12, flexWrap: "wrap" },
      ...(input.chips ?? []).slice(0, 6).map((c) =>
        h(
          "div",
          {
            display: "flex",
            padding: "8px 20px",
            borderRadius: 999,
            background: "rgba(255,255,255,0.12)",
            color: "#f5f5f7",
            fontSize: 24,
            fontWeight: 600,
          },
          c,
        ),
      ),
    ),
  );

  const tree = h(
    "div",
    {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: 1200,
      height: 630,
      backgroundImage: MESH,
      fontFamily: "Inter",
    },
    card,
  );

  // Satori accepts React-like element objects; our VNode is a structural subset of ReactNode.
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: await loadFonts(),
  });
  return new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
}
