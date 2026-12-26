import { hasMarker } from "@/lib/seo";
import { SERVICE_PAGES, WORKING, serviceUrl } from "@/lib/services";
import { SERVICES, SITE, WORK, FAQ } from "@/lib/site";
import type { Post, PostSummary } from "@/lib/posts-types";
import type { SiteSettings } from "@/lib/settings-types";

const ok = (s: string) => !hasMarker(s);

/** The home-page FAQ: the written-in-code questions plus the ones added in the admin panel. */
export const allFaqs = (s: SiteSettings) => [...FAQ.items.filter((i) => ok(i.a)), ...s.aeo.faqs];

/** /llms.txt: a short, structured summary for AI assistants. Built from site data and the AEO settings. */
export function buildLlmsTxt(s: SiteSettings, posts: PostSummary[]): string {
  const lines = [
    `# ${SITE.name} (${SITE.brand})`,
    "",
    `> ${s.aeo.summary || "Freelance full-stack developer."}`,
    "",
    `Website: ${SITE.url}`,
    `Email: ${SITE.email}`,
    `GitHub: ${SITE.github}`,
    `LinkedIn: ${SITE.linkedin}`,
    ...(s.booking.enabled && s.booking.url ? [`Book a call: ${s.booking.url}`] : []),
    "",
  ];
  if (s.aeo.facts.length) lines.push("## Key facts", ...s.aeo.facts.map((f) => `- ${f}`), "");
  lines.push(
    "## Services",
    ...SERVICES.items.filter((x) => ok(x.title)).map((x) => `- ${x.title}`),
    ...SERVICE_PAGES.map((x) => `- [${x.name}](${SITE.url}${serviceUrl(x)}): ${x.card}`),
    `- [${WORKING.name}](${SITE.url}${WORKING.path}): ${WORKING.seo.description}`,
    "",
    "## Selected work",
    ...WORK.projects.filter((p) => p.url && ok(p.summary)).map((p) => `- [${p.name}](${p.url}): ${p.summary}`),
    "",
  );
  const faqs = allFaqs(s);
  if (faqs.length) {
    lines.push("## Frequently asked questions");
    for (const f of faqs) lines.push("", `**${f.q}**`, f.a);
    lines.push("");
  }
  if (s.aeo.includePostsInLlms && posts.length) {
    lines.push("## Blog", ...posts.map((p) => `- [${p.title}](${SITE.url}/blog/${p.slug})${p.excerpt ? `: ${p.excerpt}` : ""}`), "");
  }
  if (s.aeo.llmsExtra.trim()) lines.push(s.aeo.llmsExtra.trim(), "");
  return lines.join("\n");
}

/** /llms-full.txt: the same, plus the full text of every published post. */
export function buildLlmsFull(s: SiteSettings, summaries: PostSummary[], posts: Post[]): string {
  const parts = [buildLlmsTxt(s, summaries)];
  for (const p of posts) {
    parts.push(
      "---",
      "",
      `# ${p.title}`,
      `URL: ${SITE.url}/blog/${p.slug}`,
      p.publishedAt ? `Published: ${p.publishedAt.slice(0, 10)}` : "",
      "",
      ...(p.takeaways.length ? ["Key takeaways:", ...p.takeaways.map((t) => `- ${t}`), ""] : []),
      p.content.trim(),
      "",
    );
  }
  return parts.join("\n");
}
