import type { APIRoute, GetStaticPaths } from "astro";
import { repos } from "../../data/repos.ts";
import { site } from "../../data/site.ts";
import { getProjects, type Project } from "../../lib/portfolio.ts";
import { statusLabel } from "../../lib/display.ts";
import { renderOg } from "../../lib/og.ts";

export const getStaticPaths = (async () => {
  const projects = await getProjects(repos);
  return [
    { params: { slug: "index" }, props: { project: null } },
    ...projects.map((project) => ({ params: { slug: project.slug }, props: { project } })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ project: Project | null }> = async ({ props }) => {
  const p = props.project;
  const png = p
    ? await renderOg({
        kicker: "dominikadam.sk",
        title: p.title,
        subtitle: p.tagline,
        chips: p.stack,
        ...(p.source === "fallback" ? {} : { badge: statusLabel[p.status] }),
      })
    : await renderOg({
        kicker: `dominikadam.sk · ${site.location}`,
        title: site.name,
        subtitle: `${site.positioning}.`,
        chips: ["RAG", "Agents", "Evals", "Fine-tuning", "LLM serving"],
      });
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
