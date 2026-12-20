/**
 * Groups a visit's source for the Analytics page: Search, Social, AI assistants, Messages & email,
 * Other sites, or Direct. The explicit utm_source tag (set on links from the Social media page)
 * wins; otherwise the referring site decides.
 */

export const SOURCE_GROUPS = ["Search", "Social", "AI assistants", "Messages & email", "Other sites", "Direct / unknown"] as const;
export type SourceGroup = (typeof SOURCE_GROUPS)[number];

/**
 * "bing.com" matches bing.com and www.bing.com but not "nobing.com" or "microsoft.com" for "t.co";
 * "google." matches google.com, google.co.in and www.google.de; a bare word ("whatsapp") matches anywhere in the host.
 */
const has = (host: string, list: string[]) =>
  list.some((d) => (d.endsWith(".") ? host.split(".").includes(d.slice(0, -1)) : d.includes(".") ? host === d || host.endsWith(`.${d}`) : host.includes(d)));

const AI = ["chatgpt.com", "chat.openai.com", "openai.com", "perplexity.ai", "claude.ai", "gemini.google.com", "copilot.microsoft.com", "you.com", "phind.com", "poe.com", "deepseek.com", "grok.com", "meta.ai", "assistant.kagi.com"];
const SEARCH = ["google.", "bing.com", "duckduckgo.com", "yahoo.", "ecosia.org", "search.brave.com", "yandex.", "baidu.com", "startpage.com", "qwant.com", "kagi.com", "naver.com", "googlequicksearchbox"];
const SOCIAL = ["linkedin.com", "lnkd.in", "twitter.com", "x.com", "t.co", "facebook.com", "fb.com", "instagram.com", "threads.net", "threads.com", "reddit.com", "youtube.com", "youtu.be", "ycombinator.com", "dev.to", "hashnode", "whatsapp", "telegram", "t.me", "pinterest", "quora.com", "medium.com"];

const UTM_SOCIAL = new Set(["x", "twitter", "linkedin", "threads", "facebook", "instagram", "social", "reddit", "youtube"]);
const UTM_MESSAGES = new Set(["direct", "message", "email", "newsletter", "whatsapp", "telegram", "dm"]);

export function sourceGroup(refHost: string, utmSource: string): SourceGroup {
  const u = utmSource.trim().toLowerCase();
  if (u) {
    if (UTM_SOCIAL.has(u)) return "Social";
    if (UTM_MESSAGES.has(u)) return "Messages & email";
  }
  const h = refHost.trim().toLowerCase();
  if (!h) return "Direct / unknown";
  if (has(h, AI)) return "AI assistants";
  if (has(h, SEARCH)) return "Search";
  if (has(h, SOCIAL)) return "Social";
  return "Other sites";
}
