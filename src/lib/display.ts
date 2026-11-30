import type { HeadlineMetric, ProjectStatus } from "./schema.ts";

export const statusLabel: Record<ProjectStatus, string> = {
  planned: "Planned",
  "in-progress": "In progress",
  live: "Live",
};

/** A metric is only shown as a number once it has been measured. */
export function metricValue(m: HeadlineMetric | null | undefined): string | null {
  if (!m) return null;
  const v = m.value.trim();
  return v === "" || v.toUpperCase() === "TBD" ? null : v;
}

/** Short host for a URL, e.g. "racecontrol.dominikadam.sk". */
export const host = (url: string) => new URL(url).host;
