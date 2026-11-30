/** Owner details shown in the hero, footer and meta tags. */
export const site = {
  name: "Dominik Adam",
  url: "https://dominikadam.sk",
  positioning: "Backend engineer building and measuring AI systems",
  location: "Brno, Czechia",
  description:
    "Dominik Adam: backend engineer building and measuring AI systems. RAG, agents, evals, fine-tuning and LLM serving, all open source, with no paid API keys.",
  github: "https://github.com/dominik-adam",
  linkedin: "https://www.linkedin.com/in/dominikadam",
  cv: "https://cv.dominikadam.sk",
  status: "https://status.dominikadam.sk",
  profileReadme: "https://github.com/dominik-adam/dominik-adam",
  /** Set at build time (PUBLIC_CONTACT_EMAIL). Empty hides the email link. */
  email: (import.meta.env["PUBLIC_CONTACT_EMAIL"] as string | undefined)?.trim() ?? "",
  statusApi:
    (import.meta.env["PUBLIC_STATUS_API"] as string | undefined)?.trim() ||
    "https://status.dominikadam.sk/api/v1/endpoints/statuses",
} as const;
