import type { ReactNode } from "react";
import { slugify } from "@/lib/posts-types";
import { CodeBlock } from "./CodeBlock";

/**
 * A small, safe Markdown renderer for blog posts. It builds React elements
 * (never raw HTML), so a post can't inject scripts. Raw HTML in the source is
 * shown as text. Supports: headings, paragraphs, bold, italic, inline code,
 * code blocks, links, images, bullet and numbered lists, quotes, rules, ~~strikethrough~~,
 * <u>underline</u> (the only HTML understood) and backslash escapes (\* \_ \# ...).
 * Not supported: tables and nested lists.
 */

const SAFE_HREF = /^(https?:\/\/|mailto:|\/|#)/i;
const SAFE_SRC = /^(https:\/\/|\/(?!\/))/i;

function inline(text: string, key = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  // order matters: image, link, code, bold, italic
  const re = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|`([^`]+)`|\*\*([^*]+)\*\*|__([^_]+)__|(?<![\w*])\*([^*\s][^*]*)\*(?!\w)|(?<![\w_])_([^_\s][^_]*)_(?!\w)|~~([^~]+)~~|<u>(.+?)<\/u>|\\([\\`*_{}\[\]()#+\-.!>~<|=])/g;
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${n++}`;
    if (m[2] !== undefined) {
      // eslint-disable-next-line @next/next/no-img-element
      out.push(SAFE_SRC.test(m[2]) ? <img key={k} src={m[2]} alt={m[1]} loading="lazy" /> : m[0]);
    } else if (m[4] !== undefined) {
      const external = /^https?:\/\//i.test(m[4]);
      // Pages open in a new tab; "#section" jumps and mailto: links stay in this one.
      const newTab = external || m[4].startsWith("/");
      out.push(
        SAFE_HREF.test(m[4]) ? (
          <a key={k} href={m[4]} {...(newTab ? { target: "_blank", rel: external ? "noopener noreferrer" : "noopener" } : {})}>
            {inline(m[3], k)}
          </a>
        ) : (
          m[3]
        ),
      );
    } else if (m[5] !== undefined) out.push(<code key={k}>{m[5]}</code>);
    else if (m[6] !== undefined || m[7] !== undefined) out.push(<strong key={k}>{inline(m[6] ?? m[7], k)}</strong>);
    else if (m[8] !== undefined || m[9] !== undefined) out.push(<em key={k}>{inline(m[8] ?? m[9], k)}</em>);
    else if (m[10] !== undefined) out.push(<s key={k}>{inline(m[10], k)}</s>);
    else if (m[11] !== undefined) out.push(<u key={k}>{inline(m[11], k)}</u>);
    else out.push(m[12]); // a backslash-escaped character: show it as itself
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block =
  | { t: "h"; level: number; text: string }
  | { t: "p"; text: string }
  | { t: "code"; lang: string; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | { t: "quote"; text: string }
  | { t: "hr" };

function parse(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = line.match(/^```\s*([\w-]*)/);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) body.push(lines[i++]);
      i++;
      blocks.push({ t: "code", lang: fence[1], text: body.join("\n") });
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (h) {
      blocks.push({ t: "h", level: h[1].length, text: h[2] });
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push({ t: "hr" });
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const q: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push({ t: "quote", text: q.join(" ") });
      continue;
    }
    const li = /^\s*([-*+]|\d+[.)])\s+/;
    if (li.test(line)) {
      const ordered = /^\s*\d/.test(line);
      const items: string[] = [];
      while (i < lines.length && li.test(lines[i]) && /^\s*\d/.test(lines[i]) === ordered) {
        items.push(lines[i++].replace(li, ""));
        // wrapped continuation lines belong to the same item
        while (i < lines.length && lines[i].trim() && /^\s{2,}\S/.test(lines[i]) && !li.test(lines[i])) items[items.length - 1] += " " + lines[i++].trim();
      }
      blocks.push({ t: ordered ? "ol" : "ul", items });
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|>\s?|\s*([-*+]|\d+[.)])\s+|(-{3,}|\*{3,}|_{3,})\s*$)/.test(lines[i])) para.push(lines[i++].trim());
    blocks.push({ t: "p", text: para.join(" ") });
  }
  return blocks;
}

/** Headings in order, for a table of contents. h1 in the source is shown as h2. */
export function markdownHeadings(src: string) {
  const seen = new Map<string, number>();
  return parse(src)
    .filter((b): b is Extract<Block, { t: "h" }> => b.t === "h" && b.level <= 3)
    .map((b) => {
      const base = slugify(b.text) || "section";
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      return { id: n ? `${base}-${n + 1}` : base, text: b.text.replace(/[*_`]/g, ""), level: Math.max(2, b.level) };
    });
}

export function Markdown({ source }: { source: string }) {
  const seen = new Map<string, number>();
  return (
    <div className="prose-post">
      {parse(source).map((b, idx) => {
        const key = `b${idx}`;
        switch (b.t) {
          case "h": {
            const base = slugify(b.text) || "section";
            const n = seen.get(base) ?? 0;
            seen.set(base, n + 1);
            const id = n ? `${base}-${n + 1}` : base;
            const Tag = `h${Math.min(6, Math.max(2, b.level))}` as "h2";
            return (
              <Tag key={key} id={id}>
                {inline(b.text, key)}
              </Tag>
            );
          }
          case "p":
            return <p key={key}>{inline(b.text, key)}</p>;
          case "code":
            return <CodeBlock key={key} code={b.text} lang={b.lang || undefined} />;
          case "ul":
            return (
              <ul key={key}>
                {b.items.map((it, n) => (
                  <li key={n}>{inline(it, `${key}-${n}`)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={key}>
                {b.items.map((it, n) => (
                  <li key={n}>{inline(it, `${key}-${n}`)}</li>
                ))}
              </ol>
            );
          case "quote":
            return <blockquote key={key}>{inline(b.text, key)}</blockquote>;
          case "hr":
            return <hr key={key} />;
        }
      })}
    </div>
  );
}
