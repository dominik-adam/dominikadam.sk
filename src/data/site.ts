/** Site-wide strings. Projects only: nothing here is about a person. */
export const site = {
  url: "https://dominikadam.sk",
  title: "Fun projects",
  description:
    "Fun projects: AI experiments, games and tools. RAG, agents, evals, fine-tuning and LLM serving, all open source with live demos.",
  statusApi:
    (import.meta.env["PUBLIC_STATUS_API"] as string | undefined)?.trim() ||
    "https://status.dominikadam.sk/api/v1/endpoints/statuses",
} as const;
