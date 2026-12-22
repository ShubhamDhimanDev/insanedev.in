import { z } from "zod";

/**
 * Image prompts: descriptions of the images the site needs, usually written by Claude through the
 * MCP endpoint. The owner makes each image elsewhere and uploads it, which files it in the image library.
 */

export const IMAGE_USES = [
  { id: "cover", label: "Blog cover", size: "1600x900" },
  { id: "og", label: "Share image (OG)", size: "1200x630" },
  { id: "inline", label: "Inside a post", size: "1600x900" },
  { id: "social", label: "Social post", size: "1080x1080" },
  { id: "other", label: "Other", size: "1600x900" },
] as const;
export type ImageUse = (typeof IMAGE_USES)[number]["id"];
export const IMAGE_USE_IDS = IMAGE_USES.map((u) => u.id) as [ImageUse, ...ImageUse[]];
export const imageUseOf = (id: string) => IMAGE_USES.find((u) => u.id === id) ?? IMAGE_USES[IMAGE_USES.length - 1];

/**
 * draft = the prompt is still being worked on, queue = ready for the owner to make the image,
 * uploaded = the image is in the library. "uploaded" always goes together with an image.
 */
export const IMAGE_PROMPT_STATUSES = ["draft", "queue", "uploaded"] as const;
export type ImagePromptStatus = (typeof IMAGE_PROMPT_STATUSES)[number];
/** The two you can choose by hand; "uploaded" is set by adding the image. */
export const OPEN_STATUSES = ["draft", "queue"] as const;
export type OpenStatus = (typeof OPEN_STATUSES)[number];

export const imagePromptSchema = z.object({
  title: z.string().trim().min(3, "Give it a short label.").max(120).describe("A short label for the admin list, e.g. \"Cover: Cloud vs VM\"."),
  prompt: z
    .string()
    .trim()
    .min(20, "Describe the image in more detail.")
    .max(4000)
    .describe("The full prompt to paste into an image generator: subject, composition, style, colours, and what to leave out. It must make sense on its own. The size is added when it is copied."),
  use: z.enum(IMAGE_USE_IDS).describe("What the image is for: cover (a blog post's cover), og (a share image), inline (inside a post), social (a social media post) or other."),
  size: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[1-9]\d{1,3}x[1-9]\d{1,3}$/, "Write the size as width x height in pixels, e.g. 1600x900.")
    .optional()
    .describe("Width x height in pixels, e.g. 1600x900. Left out: cover and inline 1600x900, og 1200x630, social 1080x1080. The library keeps images up to 1600 px wide."),
  alt: z.string().trim().max(200).optional().describe("Alt text for the finished image (under 125 characters). Saved on the image when it is uploaded."),
  note: z.string().trim().max(400).optional().describe("What the finished image shows and when to use it, for picking images later. Saved on the image when it is uploaded."),
  references: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .describe("Optional. What the owner should find and give to the image generator with the prompt, one per line, e.g. \"Rust logo: https://…\", plus any rule for using it. For pictures you can fetch, add the files instead with create_image_upload_link. Not needed when the prompt works on its own."),
  postId: z.string().trim().max(40).optional().describe("The blog post the image is for, if any (drafts are fine)."),
});

export const MAX_REFERENCES = 6;

/** A picture to give to the image generator along with the prompt, e.g. a logo. Never shown on the site. */
export type ReferenceFile = {
  id: string;
  filename: string;
  /** Where it came from, and any rule for using it. */
  note: string;
  width: number;
  height: number;
};
export const referenceUrl = (id: string) => `/admin/image-prompts/reference/${id}`;

export type ImagePrompt = {
  id: string;
  title: string;
  prompt: string;
  use: ImageUse;
  size: string;
  alt: string;
  /** What the picture shows, for Claude. Becomes the library image's note. */
  note: string;
  /** What to search for, when the reference is not attached as a file. */
  references: string;
  referenceFiles: ReferenceFile[];
  status: ImagePromptStatus;
  post: { id: string; title: string } | null;
  image: { id: string; url: string; width: number; height: number } | null;
  createdAt: string;
  updatedAt: string;
  uploadedAt: string | null;
};

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** "1600x900" to "1600 x 900 px (16:9)". The ratio is left out when it is not a simple one. */
export function sizeLabel(size: string): string {
  const [w, h] = size.split("x").map(Number);
  const d = gcd(w, h);
  return `${w} x ${h} px${w / d <= 21 && h / d <= 21 ? ` (${w / d}:${h / d})` : ""}`;
}

/** What the Copy button copies: the prompt with its size on the last line. */
export const promptToCopy = (p: Pick<ImagePrompt, "prompt" | "size">) => `${p.prompt}\n\nSize: ${sizeLabel(p.size)}.`;
