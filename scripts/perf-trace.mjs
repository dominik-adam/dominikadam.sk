// Performance budget check: trace the page for N seconds idle and N seconds hovering cards, then
// report per-thread busy time and paint/raster counts. The budget (ADR 0005): an idle page must not
// repaint or re-raster, only composite.
//
//   node scripts/perf-trace.mjs [url] [seconds]       (default http://localhost:4321/ 10)
//
// Needs a local Chrome (CHROME_PATH, or the default install path on Windows/Linux/macOS).
import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

const url = process.argv[2] ?? "http://localhost:4321/";
const seconds = Number(process.argv[3] ?? 10);
const chromePath =
  process.env["CHROME_PATH"] ??
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find((p) => existsSync(p));
if (!chromePath) throw new Error("Chrome not found; set CHROME_PATH");

const CATEGORIES = [
  "toplevel",
  "devtools.timeline",
  "disabled-by-default-devtools.timeline",
  "cc",
  "gpu",
  "viz",
  "blink",
];

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: [
    "--window-size=1920,1080",
    "--ignore-gpu-blocklist",
    "--enable-gpu-rasterization",
    "--use-angle=default",
  ],
  defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
await page.goto(url, { waitUntil: "networkidle0" });
await page.bringToFront();
await new Promise((r) => setTimeout(r, 2000));

const cards = await page.$$eval("[data-tilt]", (els) =>
  els.map((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }),
);

async function trace(name, action) {
  await page.tracing.start({ categories: CATEGORIES });
  await action();
  const buf = await page.tracing.stop();
  return summarise(name, JSON.parse(new TextDecoder().decode(buf)).traceEvents);
}

function summarise(name, events) {
  const threads = new Map();
  for (const e of events) {
    if (e.ph === "M" && e.name === "thread_name") threads.set(`${e.pid}:${e.tid}`, e.args.name);
  }
  const group = (t = "") =>
    t === "CrRendererMain"
      ? "renderer main"
      : t === "Compositor"
        ? "renderer compositor"
        : t.startsWith("CompositorTileWorker")
          ? "raster workers"
          : t === "CrGpuMain"
            ? "GPU main"
            : t === "VizCompositorThread"
              ? "viz compositor"
              : null;
  // Busy time = union of top-level task intervals per thread (nested tasks are not double-counted).
  const intervals = new Map();
  for (const e of events) {
    const g = group(threads.get(`${e.pid}:${e.tid}`));
    if (e.ph === "X" && e.cat?.includes("toplevel") && g && e.dur) {
      const key = `${g}|${e.pid}:${e.tid}`;
      if (!intervals.has(key)) intervals.set(key, []);
      intervals.get(key).push([e.ts, e.ts + e.dur]);
    }
  }
  const busy = {};
  for (const [key, list] of intervals) {
    const g = key.split("|")[0];
    list.sort((a, b) => a[0] - b[0]);
    let total = 0;
    let [s, end] = list[0];
    for (const [a, b] of list.slice(1)) {
      if (a > end) {
        total += end - s;
        [s, end] = [a, b];
      } else end = Math.max(end, b);
    }
    total += end - s;
    busy[g] = (busy[g] ?? 0) + total / 1000;
  }
  const counts = { Paint: 0, RasterTask: 0, "Layerize/Update layers": 0, "Frames drawn": 0 };
  for (const e of events) {
    if (e.ph !== "X" && e.ph !== "B") continue;
    if (e.name === "Paint") counts.Paint++;
    if (e.name === "RasterTask") counts.RasterTask++;
    if (e.name === "Layerize" || e.name === "UpdateLayerTree") counts["Layerize/Update layers"]++;
    if (e.name === "Graphics.Pipeline.DrawAndSwap" || e.name === "DisplayScheduler::DrawAndSwap")
      counts["Frames drawn"]++;
  }
  const per = (v) => `${(v / seconds).toFixed(1)}/s`;
  const busyMs = Object.fromEntries(
    Object.entries(busy).map(([k, v]) => [
      k,
      `${Math.round(v)} ms (${((v / (seconds * 1000)) * 100).toFixed(1)}%)`,
    ]),
  );
  return {
    phase: name,
    busy: busyMs,
    counts: Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, `${v} (${per(v)})`])),
  };
}

const idle = await trace("idle", () => new Promise((r) => setTimeout(r, seconds * 1000)));

const hover = await trace("hover", async () => {
  const end = Date.now() + seconds * 1000;
  let i = 0;
  while (Date.now() < end && cards.length) {
    const c = cards[i++ % cards.length];
    // Sweep across the card in 12 steps, then move on to the next one.
    for (let s = 0; s <= 12; s++) {
      await page.mouse.move(c.x + (c.w * s) / 12, c.y + c.h * (0.3 + (0.4 * s) / 12));
      await new Promise((r) => setTimeout(r, 40));
    }
  }
  await page.mouse.move(1, 1);
});

// Unfocused window (e.g. a tab left on a second monitor). Headless Chrome cannot take focus away
// from a visible page, so set the same flag src/lib/idle.ts sets on window blur.
await page.evaluate(() => {
  document.documentElement.dataset["idle"] = "";
});
const unfocused = await trace("unfocused", () => new Promise((r) => setTimeout(r, seconds * 1000)));

console.log(JSON.stringify({ url, seconds, cards: cards.length, idle, hover, unfocused }, null, 2));
await browser.close();
