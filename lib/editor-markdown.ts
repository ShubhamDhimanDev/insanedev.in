import { marked } from "marked";
import TurndownService from "turndown";

/**
 * Converts between the Markdown stored in the database and the HTML the visual editor (TipTap) works with.
 * Only what the public renderer (components/Markdown.tsx) can display is produced: headings 2-3, bold,
 * italic, underline (<u>), ~~strike~~, inline code, code blocks, links, images, flat lists, quotes and rules.
 */

/** Markdown to editor HTML. Anything the editor does not know is dropped by its own schema. */
export function markdownToHtml(md: string): string {
  const html = marked.parse(md, { async: false, gfm: true, breaks: false }) as string;
  // The editor has two heading levels: # becomes ##, and ####+ become ###.
  return html.replace(/<(\/?)h([1-6])\b/g, (_m, slash: string, n: string) => `<${slash}h${n === "1" ? 2 : Number(n) > 3 ? 3 : n}`);
}

let service: TurndownService | null = null;

function turndown() {
  if (service) return service;
  const td = new TurndownService({
    headingStyle: "atx",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    emDelimiter: "*",
    strongDelimiter: "**",
    hr: "---",
    fence: "```",
  });
  // Underline has no Markdown form; the renderer understands <u>.
  td.addRule("underline", { filter: ["u"], replacement: (content) => (content.trim() ? `<u>${content}</u>` : content) });
  td.addRule("strikethrough", { filter: ["s", "del"], replacement: (content) => (content.trim() ? `~~${content}~~` : content) });
  // One space after the marker (turndown's default is three) and tight lists: the renderer needs "- item" lines with no blank lines between.
  td.addRule("listItem", {
    filter: "li",
    replacement(content, node, options) {
      const text = content.replace(/^\n+/, "").replace(/\n+$/, "").replace(/\n/g, "\n  ");
      const parent = node.parentNode as HTMLElement;
      let prefix = `${options.bulletListMarker} `;
      if (parent.nodeName === "OL") {
        const start = parent.getAttribute("start");
        const index = Array.prototype.indexOf.call(parent.children, node);
        prefix = `${start ? Number(start) + index : index + 1}. `;
      }
      return `${prefix}${text}\n`;
    },
  });
  return (service = td);
}

/** Editor HTML to Markdown. */
export function htmlToMarkdown(html: string): string {
  return turndown().turndown(html).replace(/\n{3,}/g, "\n\n").trim();
}
