import { z } from "zod";
import { SITE } from "./site";

/**
 * Social posts: text that is written ahead of time (usually by Claude through
 * the MCP endpoint) and copied from the admin panel. Nothing here posts anywhere.
 */

export const PLATFORMS = [
  { id: "x", label: "X", limit: 280, note: "280 characters; every link counts as 23.", intent: (t: string) => `https://x.com/intent/post?text=${encodeURIComponent(t)}` },
  { id: "linkedin", label: "LinkedIn", limit: 3000, note: "Up to 3,000 characters. The first two lines show before “see more”.", intent: (t: string) => `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(t)}` },
  { id: "threads", label: "Threads", limit: 500, note: "500 characters.", intent: (t: string) => `https://www.threads.net/intent/post?text=${encodeURIComponent(t)}` },
  { id: "facebook", label: "Facebook", limit: 3000, note: "Keep it short; long posts get cut.", intent: null },
  { id: "instagram", label: "Instagram", limit: 2200, note: "Caption, up to 2,200 characters. Links in captions are not clickable.", intent: null },
  { id: "message", label: "Message / email", limit: 4000, note: "For a DM, WhatsApp or an email you write by hand.", intent: null },
] as const;
export type PlatformId = (typeof PLATFORMS)[number]["id"];
export const PLATFORM_IDS = PLATFORMS.map((p) => p.id) as [PlatformId, ...PlatformId[]];
export const platformOf = (id: string) => PLATFORMS.find((p) => p.id === id) ?? PLATFORMS[0];

export const KINDS = [
  { id: "blog", label: "Blog post" },
  { id: "about", label: "About me" },
  { id: "booking", label: "Booking link" },
  { id: "other", label: "Other" },
] as const;
export type KindId = (typeof KINDS)[number]["id"];
export const KIND_IDS = KINDS.map((k) => k.id) as [KindId, ...KindId[]];
export const kindLabel = (id: string) => KINDS.find((k) => k.id === id)?.label ?? "Other";

export const SOCIAL_STATUSES = ["draft", "posted"] as const;
export type SocialStatus = (typeof SOCIAL_STATUSES)[number];

const httpsOnly = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/\S+$/i.test(v), "Use a full link that starts with https://");

export const socialInputSchema = z.object({
  platform: z.enum(PLATFORM_IDS).describe("Where it will be posted: x, linkedin, threads, facebook, instagram, or message (a DM, WhatsApp or email)."),
  kind: z.enum(KIND_IDS).default("other").describe("What it is about: blog (a blog post), about (introducing the owner), booking (inviting people to book a call) or other."),
  title: z.string().trim().min(3, "Give it a short label.").max(100).describe("A short label shown in the admin list, e.g. \"New post: Why a fast site pays for itself\". Not posted."),
  body: z
    .string()
    .trim()
    .min(1, "The text is empty.")
    .max(4000)
    .describe("The exact text to post. Plain text only (no Markdown): social sites show it as written. Put {link} where the link should go; if you omit it, the link is added on a new line at the end."),
  link: httpsOnly.optional().describe("The link to share (https only). For links to insanedev.in, tracking tags (utm_source) are added automatically so Analytics shows which platform brought visitors."),
  postId: z.string().trim().max(40).optional().describe("A published blog post's id. Its address is used as the link when no link is given."),
});
export type SocialInput = z.infer<typeof socialInputSchema>;

export type SocialPost = {
  id: string;
  platform: PlatformId;
  kind: KindId;
  title: string;
  body: string;
  link: string;
  postId: string | null;
  status: SocialStatus;
  createdAt: string;
  updatedAt: string;
  postedAt: string | null;
};

/** Add utm tags to a link on this site (and only this site), unless it already has some. */
export function tagLink(link: string, platform: string, kind: string): string {
  if (!link) return "";
  try {
    const u = new URL(link);
    if (u.host !== new URL(SITE.url).host || u.searchParams.has("utm_source")) return link;
    const slug = u.pathname.startsWith("/blog/") ? u.pathname.slice(6).replace(/\/$/, "") : "";
    u.searchParams.set("utm_source", platform === "message" ? "direct" : platform);
    u.searchParams.set("utm_medium", platform === "message" ? "message" : "social");
    u.searchParams.set("utm_campaign", (slug || kind).slice(0, 60));
    return u.toString();
  } catch {
    return link;
  }
}

/** The text exactly as it will be pasted: {link} replaced, or the link on its own line at the end. */
export function finalText(body: string, link: string): string {
  if (body.includes("{link}")) return body.replaceAll("{link}", link);
  if (link && !body.includes(link)) return `${body}\n\n${link}`;
  return body;
}

/** Length as the platform counts it: X counts every link as 23 characters; others count characters. */
export function countFor(platform: string, text: string): number {
  const chars = (s: string) => [...s].length;
  if (platform !== "x") return chars(text);
  return chars(text.replace(/https?:\/\/\S+/g, "x".repeat(23)));
}

export const limitFor = (platform: string) => platformOf(platform).limit;
