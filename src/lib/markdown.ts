import { Marked, type Tokens } from "marked";
import type { RepoRef } from "../data/repos.ts";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const isAbsolute = (href: string) => /^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(href);
const safe = (href: string) => (/^\s*(javascript|data|vbscript):/i.test(href) ? "#" : href);

/**
 * Render a repo's summary markdown. Raw HTML is escaped, relative links point to the file on
 * GitHub and relative images load from raw.githubusercontent.com, resolved against `basePath`.
 */
export function renderSummary(md: string, ref: RepoRef, basePath: string): string {
  const dir = basePath.includes("/") ? basePath.slice(0, basePath.lastIndexOf("/") + 1) : "";
  const resolve = (href: string, raw: boolean) => {
    if (isAbsolute(href)) return href;
    const path = new URL(href, `https://x/${dir}`).pathname.slice(1);
    return raw
      ? `https://raw.githubusercontent.com/${ref.owner}/${ref.repo}/HEAD/${path}`
      : `https://github.com/${ref.owner}/${ref.repo}/blob/HEAD/${path}`;
  };

  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      html: ({ text }: Tokens.HTML | Tokens.Tag) => escapeHtml(text),
      link({ href, title, tokens }: Tokens.Link) {
        const inner = this.parser.parseInline(tokens);
        const t = title ? ` title="${escapeHtml(title)}"` : "";
        return `<a href="${escapeHtml(safe(resolve(href, false)))}"${t}>${inner}</a>`;
      },
      image({ href, title, text }: Tokens.Image) {
        const t = title ? ` title="${escapeHtml(title)}"` : "";
        const src = escapeHtml(safe(resolve(href, true)));
        return `<img src="${src}" alt="${escapeHtml(text)}"${t} loading="lazy" decoding="async">`;
      },
    },
  });
  return marked.parse(md, { async: false });
}
