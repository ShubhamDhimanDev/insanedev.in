/** What can be in the Trash. No server imports: the admin page uses this too. */
export const TRASH_TYPES = {
  posts: { one: "Blog post", many: "Blog posts" },
  comments: { one: "Comment", many: "Comments" },
  leads: { one: "Lead", many: "Leads" },
  media: { one: "Image", many: "Images" },
  image_prompts: { one: "Image prompt", many: "Image prompts" },
  image_prompt_refs: { one: "Reference picture", many: "Reference pictures" },
  social_posts: { one: "Social post", many: "Social posts" },
  tasks: { one: "Task", many: "Tasks" },
  mail_queue: { one: "Unsent or queued email", many: "Queued emails" },
  sent_mail: { one: "Sent mail record", many: "Sent mail" },
  suppressed: { one: "Do-not-contact address", many: "Do not contact" },
} as const;

export type TrashType = keyof typeof TRASH_TYPES;
export const TRASH_TYPE_IDS = Object.keys(TRASH_TYPES) as TrashType[];

export type TrashItem = { type: TrashType; id: string; title: string; detail: string; deletedAt: string };
