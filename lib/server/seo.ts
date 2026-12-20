import "server-only";
import { readPublishedPosts } from "./posts";
import { readSettings } from "./settings";
import { SITE } from "@/lib/site";
import { AI_CRAWLERS } from "@/lib/settings-types";

export type AuditIssue = {
  level: "error" | "warning" | "info";
  where: string; // "site" | "home" | "post:<slug>"
  message: string;
};

const between = (n: number, lo: number, hi: number) => n >= lo && n <= hi;

/** Checks that need no network: lengths, missing fields, structure. */
export async function auditSeo(): Promise<{ issues: AuditIssue[]; checked: { posts: number } }> {
  const [s, posts] = await Promise.all([readSettings(), readPublishedPosts()]);
  const issues: AuditIssue[] = [];
  const add = (level: AuditIssue["level"], where: string, message: string) => issues.push({ level, where, message });

  const live = s.seo.indexing === "on" || (s.seo.indexing === "auto" && process.env.SITE_LIVE === "true");
  if (!live) add("warning", "site", "Search engines are told NOT to index this site (robots.txt + noindex). Turn indexing on when you launch.");
  if (!between(s.seo.homeTitle.length, 30, 65)) add("warning", "home", `Home title is ${s.seo.homeTitle.length} characters. Aim for 30 to 60 so it is not cut off in results.`);
  if (!between(s.seo.homeDescription.length, 70, 165)) add("warning", "home", `Home description is ${s.seo.homeDescription.length} characters. Aim for 70 to 160.`);
  if (!s.seo.ogImage) add("info", "site", "No custom share image set; the generated /opengraph-image is used.");
  if (!s.seo.googleVerification) add("info", "site", "Google Search Console is not verified here (no verification code saved).");
  if (!s.aeo.summary) add("warning", "aeo", "No summary for llms.txt. Answer engines use it to describe you.");
  if (s.aeo.facts.length === 0) add("info", "aeo", "No key facts saved. Short factual lines (location, availability, pricing model) help AI answers be accurate.");
  if (s.aeo.faqs.length === 0) add("info", "aeo", "No extra FAQ entries. Q&A pairs are what answer engines quote most.");
  if (s.aeo.blockedCrawlers.length === AI_CRAWLERS.length) add("warning", "aeo", "Every AI crawler is blocked, so AI assistants cannot cite your site.");

  const slugs = new Map<string, number>();
  for (const p of posts) {
    const w = `post:${p.slug}`;
    const title = p.seoTitle || p.title;
    const desc = p.seoDescription || p.excerpt;
    slugs.set(title, (slugs.get(title) ?? 0) + 1);
    if (!between(title.length, 30, 65)) add("warning", w, `Title is ${title.length} characters. Aim for 30 to 60.`);
    if (!desc) add("error", w, "No meta description or excerpt.");
    else if (!between(desc.length, 70, 165)) add("warning", w, `Description is ${desc.length} characters. Aim for 70 to 160.`);
    if (!p.coverImage) add("info", w, "No cover image (the generated share image is used).");
    else if (!p.coverAlt) add("warning", w, "Cover image has no alt text.");
    const words = p.content.replace(/```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
    if (words < 300) add("warning", w, `Only ${words} words. Thin posts rarely rank; aim for 600+ unless it is a quick answer.`);
    if (!/^#{2,3}\s/m.test(p.content)) add("warning", w, "No sub-headings (##). Headings help readers and answer engines find the answer.");
    // What the public renderer cannot show (components/Markdown.tsx). Code blocks are ignored.
    const text = p.content.replace(/```[\s\S]*?```/g, " ").replace(/`[^`\n]*`/g, " ");
    if (/!\[\s*\]\(/.test(text)) add("warning", w, "An image in the text has no alt text (![](...)). Describe it inside the brackets.");
    if (/^\s*\|.+\|\s*$/m.test(text) && /^\s*\|?\s*:?-{3,}:?\s*\|/m.test(text)) add("warning", w, "Contains a table. Tables are not shown on the site; use a list or short paragraphs instead.");
    if (/^ {2,}([-*+]|\d+[.)])\s/m.test(text)) add("warning", w, "Contains a nested list. Nested lists are not shown correctly; keep lists one level deep.");
    if (/<(?!\/?u>)\/?[a-z][^>]*>/i.test(text)) add("warning", w, "Contains raw HTML, which is shown as plain text. Use Markdown (only <u> is understood).");
    if (/^#{4,6}\s/m.test(text)) add("info", w, "Headings deeper than ### are shown as ###. Keep to ## and ###.");
    if (!p.takeaways.length) add("info", w, "No key takeaways. A short answer-first summary helps answer engines quote the post.");
    if (!p.faq.length) add("info", w, "No FAQ entries (they also produce FAQ structured data).");
    if (p.noindex) add("info", w, "Marked noindex: search engines will skip this post.");
    if (!/\]\((\/|https?:\/\/(www\.)?insanedev\.in)/.test(p.content) && !p.content.includes(SITE.url)) add("info", w, "No internal link (to your home page, another post or the contact section).");
  }
  for (const [t, n] of slugs) if (n > 1) add("warning", "posts", `${n} posts share the title "${t}".`);

  const rank = { error: 0, warning: 1, info: 2 } as const;
  issues.sort((a, b) => rank[a.level] - rank[b.level]);
  return { issues, checked: { posts: posts.length } };
}
