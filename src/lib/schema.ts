import { z } from "zod";

/**
 * Schema of `portfolio.json`. This file is the source of truth; project repos copy the example in
 * AGENTS.md. Unknown keys are ignored so a repo can add fields before the gallery knows them.
 */
const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lower-case kebab-case")
  .max(60);

const httpsUrl = z.url({ protocol: /^https$/ });

export const statusValues = ["planned", "in-progress", "live"] as const;

export const headlineMetricSchema = z.object({
  label: z.string().min(1).max(60),
  value: z.string().min(1).max(30),
  detail: z.string().max(120).optional(),
});

export const portfolioSchema = z.object({
  slug,
  title: z.string().min(1).max(60),
  tagline: z.string().min(1).max(160),
  status: z.enum(statusValues),
  stack: z.array(z.string().min(1).max(30)).max(10).default([]),
  demo_url: httpsUrl.nullable().optional(),
  repo_url: httpsUrl.refine((u) => u.startsWith("https://github.com/"), "must be a GitHub URL"),
  status_key: z.string().min(1).max(60).nullable().optional(),
  headline_metric: headlineMetricSchema.nullable().optional(),
  order: z.number().int().default(100),
  summary_md: z
    .string()
    .regex(/^(?!\/)(?!.*\.\.)[\w./-]+\.md$/, "relative path to a .md file inside the repo")
    .optional(),
});

export type PortfolioEntry = z.infer<typeof portfolioSchema>;
export type HeadlineMetric = z.infer<typeof headlineMetricSchema>;
export type ProjectStatus = (typeof statusValues)[number];
