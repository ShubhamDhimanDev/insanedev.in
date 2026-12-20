import { z } from "zod";

/**
 * Admin-managed settings: shapes, validation and defaults. No secrets here
 * (SMTP lives in its own file, see lib/server/smtp.ts), so the public site can
 * read these safely.
 */

const text = (max: number) => z.string().trim().max(max);
const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/\S+$/i.test(v) || /^\/[^\s/]\S*$/.test(v), "Use a full https:// link, or a path like /og.png.");
const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/\S+$/i.test(v), "Use a full link that starts with https://");

export const qaSchema = z.object({
  q: text(200).min(5, "Question is too short."),
  a: text(1500).min(10, "Answer is too short."),
});
export type QA = z.infer<typeof qaSchema>;

/** AI crawlers we can allow or block in robots.txt. */
export const AI_CRAWLERS = [
  { id: "GPTBot", owner: "OpenAI", note: "Collects pages that may be used to train OpenAI models." },
  { id: "OAI-SearchBot", owner: "OpenAI", note: "Finds pages to show in ChatGPT search results." },
  { id: "ChatGPT-User", owner: "OpenAI", note: "Fetches a page when a ChatGPT user asks about it." },
  { id: "ClaudeBot", owner: "Anthropic", note: "Collects pages that may be used to train Claude." },
  { id: "Claude-SearchBot", owner: "Anthropic", note: "Finds pages to show in Claude search results." },
  { id: "Claude-User", owner: "Anthropic", note: "Fetches a page when a Claude user asks about it." },
  { id: "PerplexityBot", owner: "Perplexity", note: "Finds pages to cite in Perplexity answers." },
  { id: "Perplexity-User", owner: "Perplexity", note: "Fetches a page when a Perplexity user asks about it." },
  { id: "Google-Extended", owner: "Google", note: "Controls use of your pages for Gemini training and grounding (not Google Search)." },
  { id: "Applebot-Extended", owner: "Apple", note: "Controls use of your pages for Apple AI training." },
  { id: "CCBot", owner: "Common Crawl", note: "Open dataset that many AI models train on." },
  { id: "Bytespider", owner: "ByteDance", note: "Crawler for ByteDance AI products." },
] as const;
export type CrawlerId = (typeof AI_CRAWLERS)[number]["id"];
const crawlerIds = AI_CRAWLERS.map((c) => c.id) as [CrawlerId, ...CrawlerId[]];

export const seoSchema = z.object({
  siteName: text(60).min(1).describe("Brand name used in the title template, structured data and share cards."),
  /** %s is replaced by the page title. */
  titleTemplate: text(80)
    .refine((v) => v.includes("%s"), "Include %s where the page title goes.")
    .describe("Title pattern for every page except the home page. %s is replaced by the page title, e.g. \"%s | insanedev\"."),
  homeTitle: text(120).min(10, "Title is too short.").describe("Home page <title>. Aim for 30 to 60 characters."),
  homeDescription: text(320).min(50, "Description is too short.").describe("Home page meta description. Aim for 70 to 160 characters."),
  /** Default share image. Empty = the generated image at /opengraph-image. */
  ogImage: optionalUrl.describe("Default share image: https:// link or a /path. Empty = the generated /opengraph-image."),
  twitterHandle: text(40)
    .refine((v) => v === "" || /^@?\w{1,15}$/.test(v), "Like @yourhandle")
    .describe("X / Twitter handle such as @yourhandle, or empty."),
  googleVerification: text(120).describe("Only the content value of the Google Search Console verification meta tag."),
  bingVerification: text(120).describe("Bing Webmaster verification code, or empty."),
  /** auto = follow SITE_LIVE (build time); on / off = override from here. */
  indexing: z.enum(["auto", "on", "off"]).describe("on = search engines may index the site, off = blocked (noindex and robots.txt), auto = follow the SITE_LIVE build setting."),
  /** Extra paths robots.txt should disallow, e.g. /drafts */
  extraDisallow: z
    .array(z.string().trim().regex(/^\/\S*$/, "Paths start with /").max(200))
    .max(30)
    .describe("Extra robots.txt Disallow paths, each starting with /. /api/ and /admin are always blocked. The whole list is replaced."),
});
export type SeoSettings = z.infer<typeof seoSchema>;

export const aeoSchema = z.object({
  /** One or two sentences an AI should repeat when asked "who is this?" Shown under the title in llms.txt. */
  summary: text(600).describe("One or two sentences an AI assistant should repeat when asked who this is. First thing in llms.txt."),
  /** Short, factual statements (location, availability, how you work, pricing model). */
  facts: z.array(text(300).min(5)).max(30).describe("Short factual lines (location, languages, pricing model, response time, what is not offered). The whole list is replaced."),
  /** Extra Q&A. Shown in the page FAQ, FAQPage structured data and llms.txt. */
  faqs: z.array(qaSchema).max(40).describe("Extra questions and answers for the home page FAQ, FAQ structured data and llms.txt. The whole list is replaced."),
  /** Free-form markdown appended to llms.txt. */
  llmsExtra: text(6000).describe("Free-form Markdown appended to llms.txt."),
  includePostsInLlms: z.boolean().describe("List published blog posts in llms.txt (llms-full.txt always has their full text)."),
  /** Only crawlers set to "block" get a rule. Everything else follows the normal robots rules. */
  blockedCrawlers: z.array(z.enum(crawlerIds)).describe("AI crawlers to BLOCK in robots.txt. Anything not listed stays allowed. Blocking search bots stops AI tools citing the site. The whole list is replaced."),
});
export type AeoSettings = z.infer<typeof aeoSchema>;

export const bookingSchema = z.object({
  enabled: z.boolean(),
  url: httpsUrl,
  label: text(60).min(2),
});
export type BookingSettings = z.infer<typeof bookingSchema>;

export const commentsSchema = z.object({
  /** hold = every new comment waits for approval; auto = publish at once (comments with links still wait). */
  moderation: z.enum(["hold", "auto"]).describe("hold = every new comment waits for approval, auto = publish at once (comments with links still wait)."),
});
export type CommentsSettings = z.infer<typeof commentsSchema>;

export const popupSchema = z.object({
  enabled: z.boolean().describe("Show the enquiry popup to new visitors."),
  delaySeconds: z.number().int().min(0).max(120).describe("Seconds after a visitor lands before the popup opens (0 to 120). A few seconds feels less pushy than instantly."),
  title: text(80).min(5, "Title is too short.").describe("Headline of the popup, e.g. \"Got a project in mind? Let's talk.\""),
  text: text(240).min(10, "Text is too short.").describe("One or two sentences under the headline."),
  button: text(40).min(2, "Button text is too short.").describe("Text on the send button."),
});
export type PopupSettings = z.infer<typeof popupSchema>;

export const legalSchema = z.object({
  privacy: z.string().trim().max(40000).describe("Markdown for the Privacy Policy page. Empty string = use the suggested text."),
  terms: z.string().trim().max(40000).describe("Markdown for the Terms of Use page. Empty string = use the suggested text."),
  privacyUpdated: text(40).describe("\"Last updated\" date shown on the Privacy Policy, e.g. 20 December 2026."),
  termsUpdated: text(40).describe("\"Last updated\" date shown on the Terms of Use."),
});
export type LegalSettings = z.infer<typeof legalSchema>;

export type SiteSettings = { seo: SeoSettings; aeo: AeoSettings; booking: BookingSettings; comments: CommentsSettings; popup: PopupSettings; legal: LegalSettings };
export type SettingsSection = keyof SiteSettings;
export const SETTINGS_SCHEMAS = { seo: seoSchema, aeo: aeoSchema, booking: bookingSchema, comments: commentsSchema, popup: popupSchema, legal: legalSchema } as const;

export const DEFAULT_SETTINGS: SiteSettings = {
  seo: {
    siteName: "insanedev",
    titleTemplate: "%s | insanedev",
    homeTitle: "Shubham Dhiman | Freelance SaaS & Full-Stack Developer",
    homeDescription:
      "Slow product, stuck MVP, bookings lost to phone calls? Freelance full-stack developer Shubham Dhiman solves business problems with SaaS, web apps and AI. Free estimate.",
    ogImage: "",
    twitterHandle: "",
    googleVerification: "",
    bingVerification: "",
    indexing: "auto",
    extraDisallow: [],
  },
  aeo: {
    summary:
      "Freelance full-stack developer specialising in multi-tenant SaaS platforms, business websites and AI integrations. 5 years of experience. Available for freelance projects.",
    facts: [],
    faqs: [],
    llmsExtra: "",
    includePostsInLlms: true,
    blockedCrawlers: [],
  },
  booking: { enabled: true, url: "", label: "Book a 30-minute call" },
  comments: { moderation: "hold" },
  popup: {
    enabled: true,
    delaySeconds: 5,
    title: "Got a project in mind? Let\u2019s talk.",
    text: "Tell me the problem and I\u2019ll reply with a free estimate within one business day. No commitment.",
    button: "Send my enquiry",
  },
  // Empty text means "use the suggested text" (lib/legal-defaults.ts); the dates are shown on the pages.
  legal: { privacy: "", terms: "", privacyUpdated: "20 December 2026", termsUpdated: "20 December 2026" },
};

/** Stored settings may be partial or from an older version: fill the gaps and drop unknown keys. */
export function withDefaults(stored: unknown): SiteSettings {
  const s = (stored && typeof stored === "object" ? stored : {}) as Partial<Record<SettingsSection, unknown>>;
  const out = {} as SiteSettings;
  for (const k of Object.keys(SETTINGS_SCHEMAS) as SettingsSection[]) {
    const merged = { ...DEFAULT_SETTINGS[k], ...(s[k] && typeof s[k] === "object" ? (s[k] as object) : {}) };
    const parsed = SETTINGS_SCHEMAS[k].safeParse(merged);
    // A damaged section falls back to its defaults instead of breaking the whole site.
    (out as Record<string, unknown>)[k] = parsed.success ? parsed.data : DEFAULT_SETTINGS[k];
  }
  return out;
}
