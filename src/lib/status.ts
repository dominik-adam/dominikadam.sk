/**
 * Live up/down state from Gatus (`/api/v1/endpoints/statuses`). Runs in the browser; every failure
 * (offline, CORS, bad JSON, unknown key) leaves the dot grey.
 */
export type Health = "up" | "down" | "unknown";

export interface HealthInfo {
  health: Health;
  checkedAt?: string;
}

interface GatusResult {
  success?: unknown;
  timestamp?: unknown;
}

interface GatusEndpoint {
  name?: unknown;
  key?: unknown;
  results?: unknown;
}

/** Map endpoint name (and key) to the health of its most recent result. */
export function parseStatuses(json: unknown): Map<string, HealthInfo> {
  const out = new Map<string, HealthInfo>();
  if (!Array.isArray(json)) return out;
  for (const ep of json as GatusEndpoint[]) {
    if (!ep || typeof ep !== "object" || !Array.isArray(ep.results)) continue;
    const last = (ep.results as GatusResult[]).at(-1);
    if (!last || typeof last.success !== "boolean") continue;
    const info: HealthInfo = { health: last.success ? "up" : "down" };
    if (typeof last.timestamp === "string") info.checkedAt = last.timestamp;
    if (typeof ep.name === "string") out.set(ep.name.toLowerCase(), info);
    if (typeof ep.key === "string") out.set(ep.key.toLowerCase(), info);
  }
  return out;
}

export function describe(info: HealthInfo | undefined, now = Date.now()): string {
  if (!info || info.health === "unknown") return "Live status unavailable";
  const word = info.health === "up" ? "Up" : "Down";
  if (!info.checkedAt) return word;
  const mins = Math.max(0, Math.round((now - Date.parse(info.checkedAt)) / 60_000));
  if (Number.isNaN(mins)) return word;
  return `${word} · checked ${mins < 1 ? "just now" : `${mins} min ago`}`;
}

/** Fetch statuses and paint every `[data-status-key]` dot. Never throws. */
export async function paintStatusDots(apiUrl: string, root: ParentNode = document): Promise<void> {
  const dots = root.querySelectorAll<HTMLElement>("[data-status-key]");
  if (dots.length === 0) return;
  let map = new Map<string, HealthInfo>();
  try {
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(5000), credentials: "omit" });
    if (res.ok) map = parseStatuses(await res.json());
  } catch {
    // Status page offline or blocked: dots stay grey.
  }
  for (const dot of dots) {
    const info = map.get((dot.dataset["statusKey"] ?? "").toLowerCase());
    const health = info?.health ?? "unknown";
    dot.dataset["health"] = health;
    const label = describe(info);
    dot.title = label;
    const text = dot.querySelector(".status-text");
    if (text) text.textContent = label;
  }
}
