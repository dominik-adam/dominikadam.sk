# dominikadam.sk

The homepage of my AI-engineering portfolio: a fast, static gallery of the projects I've built, with live demos and code.

> **Status:** planned. See [AGENTS.md](AGENTS.md) for the build brief.

## How it works

- **Built with Astro** as a static site, with almost no JavaScript.
- **Cards build themselves.** Every project repo has a `portfolio.json` file, and the gallery reads them at build time. The numbers on the cards are always the latest measured results, never hand-copied.
- **Rebuilds automatically** on push, every night, and whenever a project's evals update.
- **Live up/down dots** come from [status.dominikadam.sk](https://status.dominikadam.sk).

## Projects

| Project | What it is |
|---|---|
| [race-control](https://github.com/dominik-adam/race-control) | RAG that drafts F1 stewards' decisions, scored against the real stewards |
| [pit-wall](https://github.com/dominik-adam/pit-wall) | F1 race-strategy agent in Java/Spring AI, with MCP |
| [scrutineer](https://github.com/dominik-adam/scrutineer) | CI-first LLM evaluation tool |
| [model-gateway](https://github.com/dominik-adam/model-gateway) | LLM gateway plus a self-hosted model, end to end |
| [suspect-lm](https://github.com/dominik-adam/suspect-lm) | A 1.5B model fine-tuned to keep secrets under interrogation |
| [interrogation](https://github.com/dominik-adam/interrogation) | Noir detective game with AI suspects running in your browser |
| [llm-poh](https://github.com/dominik-adam/llm-poh) | LLM Pilot's Operating Handbook: an interactive guide to how LLMs work |
| [infra](https://github.com/dominik-adam/infra) | The 4 GB VPS that runs all of it |

## Lighthouse

`TBD`
