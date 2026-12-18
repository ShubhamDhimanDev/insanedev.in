import { hasMarker } from "@/lib/seo";
import { SERVICES, SITE, WORK } from "@/lib/site";

// Built from site data; anything still containing a placeholder marker is left out.
export function GET() {
  const ok = (s: string) => !hasMarker(s);
  const lines = [
    `# ${SITE.name} (${SITE.brand})`,
    "",
    `> Freelance full-stack developer specialising in multi-tenant SaaS platforms, business websites and AI integrations. 5 years of experience. Available for freelance projects.`,
    "",
    `Website: ${SITE.url}`,
    `Email: ${SITE.email}`,
    `GitHub: ${SITE.github}`,
    `LinkedIn: ${SITE.linkedin}`,
    "",
    "## Services",
    ...SERVICES.items.filter((s) => ok(s.title)).map((s) => `- ${s.title}`),
    "",
    "## Selected work",
    ...WORK.projects
      .filter((p) => p.url && ok(p.summary))
      .map((p) => `- [${p.name}](${p.url}): ${p.summary}`),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
