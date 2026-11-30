import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import astro from "eslint-plugin-astro";

export default defineConfig(
  { ignores: ["dist/", ".astro/", "node_modules/", ".lighthouseci/"] },
  js.configs.recommended,
  tseslint.configs.strict,
  astro.configs.recommended,
  {
    // Node script that also passes callbacks into the page (document) via puppeteer.
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      globals: { setTimeout: "readonly", TextDecoder: "readonly", document: "readonly" },
    },
  },
  {
    languageOptions: {
      globals: { console: "readonly", process: "readonly", fetch: "readonly", URL: "readonly" },
    },
  },
);
