import { z } from "zod";
import { CONTACT } from "@/lib/site";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Please keep this under ${max} characters.`)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Shared by the form (client) and the API (server). */
export const enquirySchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100, "That name is too long."),
  email: z.string().trim().max(200, "That email is too long.").pipe(z.email("That email doesn’t look right.")),
  types: z
    .array(z.enum(CONTACT.projectTypes))
    .min(1, "Choose at least one option.")
    .max(CONTACT.projectTypes.length),
  goal: z
    .string()
    .trim()
    .min(10, "Tell me a little about the project.")
    .max(4000, "Please keep this under 4000 characters."),
  budget: optionalText(100),
  when: optionalText(100),
  link: z
    .string()
    .trim()
    .max(300, "That link is too long.")
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || /^https?:\/\/\S+$/i.test(v), "That link should start with http:// or https://"),
  // Honeypot: real visitors never see or fill this.
  website: z.string().max(200).optional(),
  // Attribution, captured in the browser at submit time.
  utm: z
    .object({
      source: optionalText(100),
      medium: optionalText(100),
      campaign: optionalText(100),
      referrer: optionalText(300),
      page: optionalText(300),
    })
    .optional(),
});

export type EnquiryInput = z.infer<typeof enquirySchema>;
export type FieldErrors = Partial<Record<"name" | "email" | "types" | "goal" | "link" | "budget" | "when", string>>;

/** First message per top-level field, for inline errors. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out as FieldErrors;
}
