import { z } from "zod";

export const COMMENT_STATUSES = ["pending", "approved", "spam"] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];

/** What a visitor sends. `website` is a honeypot (people never see it); `elapsed` is how long the form was open. */
export const commentInputSchema = z.object({
  slug: z.string().trim().min(1).max(80),
  parentId: z.string().trim().max(36).optional(),
  name: z.string().trim().min(2, "Please enter your name.").max(60, "Keep your name under 60 characters."),
  email: z
    .string()
    .trim()
    .max(200, "That email address is too long.")
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "That email address does not look right.")
    .default(""),
  body: z.string().trim().min(3, "Write a little more.").max(2000, "Keep your comment under 2,000 characters."),
  website: z.string().max(200).default(""),
  elapsed: z.number().optional(),
});
export type CommentInput = z.infer<typeof commentInputSchema>;

/** What the public page gets: no email, no status. */
export type PublicComment = {
  id: string;
  parentId: string | null;
  name: string;
  body: string;
  createdAt: string;
  isAdmin: boolean;
};

export const MAX_LINKS = 2;
export const countLinks = (s: string) => (s.match(/https?:\/\/|www\./gi) ?? []).length;

/** One line, no control characters. */
export const cleanName = (s: string) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
/** Keeps line breaks (at most one blank line in a row), drops control characters. */
export const cleanBody = (s: string) =>
  s
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
