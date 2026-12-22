import { z } from "zod";
import { qaSchema } from "@/lib/settings-types";

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

const mediaUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/\S+$/i.test(v) || /^\/[^\s/]\S*$/.test(v), "Use a full https:// link, or a path like /blog/cover.png.");

/** Everything an editor (or Claude) can set. Used by the admin form and the MCP tools. */
export const postInputSchema = z.object({
  title: z.string().trim().min(5, "Title is too short.").max(120, "Keep the title under 120 characters."),
  slug: z.string().trim().max(80).regex(SLUG_RE, "Lowercase letters, numbers and single hyphens only.").optional(),
  excerpt: z.string().trim().max(320, "Keep the excerpt under 320 characters.").default(""),
  content: z.string().max(100_000, "Too long (100,000 characters max).").default(""),
  takeaways: z.array(z.string().trim().min(3).max(240)).max(8).default([]),
  faq: z.array(qaSchema).max(20).default([]),
  tags: z
    .array(z.string().trim().toLowerCase().regex(SLUG_RE, "Tags are lowercase words, e.g. saas or next-js.").max(40))
    .max(8)
    .default([]),
  coverImage: mediaUrl.default(""),
  coverAlt: z.string().trim().max(200).default(""),
  seoTitle: z.string().trim().max(120).default(""),
  seoDescription: z.string().trim().max(320).default(""),
  canonical: z.string().trim().max(500).refine((v) => v === "" || /^https:\/\/\S+$/i.test(v), "Use a full https:// link.").default(""),
  ogImage: mediaUrl.default(""),
  noindex: z.boolean().default(false),
  /** Readers can leave comments. Turn off to close the thread (existing approved comments stay visible). */
  commentsEnabled: z.boolean().default(true),
  /** "scheduled" goes live by itself at publishedAt (see publishDuePosts). */
  status: z.enum(["draft", "scheduled", "published"]).default("draft"),
  /**
   * ISO date or date-time. Published: empty = now, a past date backdates, the future is clamped to now.
   * Scheduled: required, must be in the future (a bare date means 09:00 UTC that day).
   */
  publishedAt: z.string().trim().refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Not a valid date.").default(""),
});
export type PostInput = z.infer<typeof postInputSchema>;

type PatchShape<S extends z.ZodRawShape> = {
  [K in keyof S]: z.ZodOptional<S[K] extends z.ZodDefault<infer T> ? T : S[K]>;
};

/**
 * Every field optional, for partial updates. Do not use .partial() here: it keeps
 * each field's .default(), so fields the caller left out would arrive as "" or []
 * and overwrite what is saved.
 */
function withoutDefaults<S extends z.ZodRawShape>(schema: z.ZodObject<S>) {
  const shape = Object.fromEntries(
    Object.entries(schema.shape).map(([key, field]) => [key, z.optional(field instanceof z.ZodDefault ? field.unwrap() : field)]),
  );
  return z.object(shape as unknown as PatchShape<S>);
}

/** The fields of a post that update_post may change. Fields left out stay absent, so they keep their saved value. */
export const postPatchSchema = withoutDefaults(postInputSchema);

export type Post = Omit<PostInput, "slug" | "publishedAt"> & {
  id: string;
  slug: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PostSummary = Pick<
  Post,
  "id" | "slug" | "title" | "excerpt" | "tags" | "coverImage" | "coverAlt" | "status" | "publishedAt" | "updatedAt"
> & { readingMinutes: number; words: number };

export function wordCount(markdown: string) {
  return markdown.replace(/```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
}
export const readingMinutes = (markdown: string) => Math.max(1, Math.round(wordCount(markdown) / 220));

export function summarize(p: Post): PostSummary {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    tags: p.tags,
    coverImage: p.coverImage,
    coverAlt: p.coverAlt,
    status: p.status,
    publishedAt: p.publishedAt,
    updatedAt: p.updatedAt,
    readingMinutes: readingMinutes(p.content),
    words: wordCount(p.content),
  };
}
