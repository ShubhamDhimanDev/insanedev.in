"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "./_components/ui";
import { parseLines, parseQa } from "@/lib/admin-format";
import { COMMENT_STATUSES } from "@/lib/comments-types";
import { OPEN_STATUSES } from "@/lib/image-prompt-types";
import { SOCIAL_STATUSES } from "@/lib/social-types";
import { TASK_STATUSES } from "@/lib/task-types";
import { TRASH_TYPE_IDS } from "@/lib/trash-types";
import { AI_CRAWLERS, type CrawlerId } from "@/lib/settings-types";
import { login, logout, requireAdmin, requireSession } from "@/lib/server/auth";
import { importLegacyFiles } from "@/lib/server/legacy-import";
import { addLeadNote, createLead, deleteLead, LEAD_STATUSES, setFollowUp, setLeadStatus, type LeadStatus } from "@/lib/server/leads";
import { verifyImap } from "@/lib/server/inbox";
import { deleteSentMail, sendEmail, sendTestEmail, verifySmtp } from "@/lib/server/mail";
import { approveQueued, archiveQueued, deleteQueued, discardQueued, editQueued, moveOutreach, restoreQueued, sendAllOutreach } from "@/lib/server/mailqueue";
import { deleteComment, replyAsAdmin, setCommentStatus } from "@/lib/server/comments";
import { createImagePrompt, deleteImagePrompt, deleteReference, setImagePromptStatus, updateImagePrompt } from "@/lib/server/image-prompts";
import { deleteMedia, updateMedia } from "@/lib/server/media";
import { createSocialPost, deleteSocialPost, setSocialStatus, updateSocialPost } from "@/lib/server/social";
import { addSuppressed, removeSuppressed } from "@/lib/server/suppression";
import { createPost, deletePost, updatePost } from "@/lib/server/posts";
import { saveLegalPage, saveSettings } from "@/lib/server/settings";
import { saveSmtp } from "@/lib/server/smtp";
import { revokeGrant } from "@/lib/server/oauth";
import { createTask, deleteTask, updateTask } from "@/lib/server/tasks";
import { deleteForever, restoreFromTrash } from "@/lib/server/trash";
import { createToken, revokeToken } from "@/lib/server/tokens";

// Every action re-checks the session itself: the form can be posted without ever loading the page.

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const on = (fd: FormData, k: string) => fd.get(k) === "on";

/** Echo the submitted form back so a validation error does not wipe what was typed. */
function echo(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of new Set(fd.keys())) {
    if (k.startsWith("$ACTION")) continue;
    out[k] = fd
      .getAll(k)
      .filter((v): v is string => typeof v === "string")
      .join("\u0000");
  }
  return out;
}

const fail = (fd: FormData, message: string, errors?: Record<string, string>): ActionState => ({
  ok: false,
  message,
  errors,
  values: echo(fd),
});
// refresh(): re-render the page so forms show what was just saved (and lists show the new item).
const done = (message: string): ActionState => {
  refresh();
  return { ok: true, message };
};

// --- session ---------------------------------------------------------------

export async function loginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const r = await login(str(fd, "password"));
  if (!r.ok) return { ok: false, message: r.error };
  redirect("/admin");
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

// --- posts -----------------------------------------------------------------

function postFields(fd: FormData) {
  return {
    title: str(fd, "title"),
    slug: str(fd, "slug").trim() || undefined,
    excerpt: str(fd, "excerpt"),
    content: str(fd, "content"),
    takeaways: parseLines(str(fd, "takeaways")),
    faq: parseQa(str(fd, "faq")),
    tags: str(fd, "tags")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    coverImage: str(fd, "coverImage"),
    coverAlt: str(fd, "coverAlt"),
    seoTitle: str(fd, "seoTitle"),
    seoDescription: str(fd, "seoDescription"),
    canonical: str(fd, "canonical"),
    ogImage: str(fd, "ogImage"),
    noindex: on(fd, "noindex"),
    commentsEnabled: on(fd, "commentsEnabled"),
    status: ["published", "scheduled"].includes(str(fd, "status")) ? str(fd, "status") : "draft",
    publishedAt: str(fd, "publishedAt"),
  };
}

export async function savePostAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const fields = postFields(fd);
  const r = id ? await updatePost(id, fields) : await createPost(fields);
  if (!r.ok) return fail(fd, r.error, r.fields);
  if (!id) redirect(`/admin/posts/${r.post.id}?created=1`);
  return done(r.post.status === "published" ? "Saved and live on the site." : "Saved as a draft.");
}

export async function setPostStatusAction(fd: FormData) {
  await requireAdmin();
  await updatePost(str(fd, "id"), { status: str(fd, "status") === "published" ? "published" : "draft" });
  redirect("/admin/posts");
}

export async function deletePostAction(fd: FormData) {
  await requireAdmin();
  await deletePost(str(fd, "id"));
  redirect("/admin/posts");
}

// --- SEO / AEO / booking -----------------------------------------------------

export async function saveSeoAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await saveSettings("seo", {
    siteName: str(fd, "siteName"),
    titleTemplate: str(fd, "titleTemplate"),
    homeTitle: str(fd, "homeTitle"),
    homeDescription: str(fd, "homeDescription"),
    ogImage: str(fd, "ogImage"),
    twitterHandle: str(fd, "twitterHandle"),
    googleVerification: str(fd, "googleVerification"),
    bingVerification: str(fd, "bingVerification"),
    indexing: (["auto", "on", "off"] as const).find((v) => v === str(fd, "indexing")) ?? "auto",
    extraDisallow: parseLines(str(fd, "extraDisallow")),
  });
  return r.ok ? done("SEO settings saved. The site is updated.") : fail(fd, r.error, r.fields);
}

export async function saveAeoAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const blocked = fd.getAll("blocked").filter((v): v is CrawlerId => AI_CRAWLERS.some((c) => c.id === v));
  const r = await saveSettings("aeo", {
    summary: str(fd, "summary"),
    facts: parseLines(str(fd, "facts")),
    faqs: parseQa(str(fd, "faqs")),
    llmsExtra: str(fd, "llmsExtra"),
    includePostsInLlms: on(fd, "includePostsInLlms"),
    blockedCrawlers: blocked,
  });
  return r.ok ? done("Saved. llms.txt, the FAQ and the structured data are updated.") : fail(fd, r.error, r.fields);
}

export async function saveBookingAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await saveSettings("booking", { enabled: on(fd, "enabled"), url: str(fd, "url"), label: str(fd, "label") });
  return r.ok ? done(r.value.enabled && r.value.url ? "Saved. The booking link is live on the site." : "Saved. The booking link is hidden.") : fail(fd, r.error, r.fields);
}

export async function savePopupAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const delay = Number(str(fd, "delaySeconds"));
  const r = await saveSettings("popup", {
    enabled: on(fd, "enabled"),
    delaySeconds: Number.isFinite(delay) ? Math.round(delay) : 5,
    title: str(fd, "title"),
    text: str(fd, "text"),
    button: str(fd, "button"),
  });
  return r.ok ? done(r.value.enabled ? "Saved. The popup is on." : "Saved. The popup is off.") : fail(fd, r.error, r.fields);
}

export async function saveLegalAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const which = str(fd, "page") === "terms" ? "terms" : "privacy";
  const body = str(fd, which).replace(/\r\n/g, "\n");
  const r = await saveLegalPage(which, body);
  return r.ok ? done(body ? "Saved. The page is updated." : "Saved. The page uses the suggested text.") : fail(fd, r.error, r.fields);
}

// --- SMTP and email ----------------------------------------------------------

export async function saveSmtpAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await saveSmtp({
    host: str(fd, "host"),
    port: str(fd, "port"),
    secure: on(fd, "secure"),
    user: str(fd, "user"),
    pass: str(fd, "pass"),
    clearPass: on(fd, "clearPass"),
    from: str(fd, "from"),
    notifyTo: str(fd, "notifyTo"),
    signature: str(fd, "signature"),
    imapHost: str(fd, "imapHost"),
    imapPort: str(fd, "imapPort"),
    outreachFooter: str(fd, "outreachFooter"),
    autoReplies: on(fd, "autoReplies"),
    autoOutreach: on(fd, "autoOutreach"),
  });
  // Never echo the password back.
  if (!r.ok) return { ...fail(fd, r.error), values: { ...echo(fd), pass: "" } };
  return done("SMTP settings saved. Use “Check connection” to make sure they work.");
}

export async function verifySmtpAction(): Promise<ActionState> {
  await requireAdmin();
  const r = await verifySmtp();
  return r.ok ? done("Connected and signed in. The server accepted these settings.") : { ok: false, message: `Could not connect: ${r.error}` };
}

export async function verifyImapAction(): Promise<ActionState> {
  await requireAdmin();
  const r = await verifyImap();
  return r.ok ? done(`Connected and signed in to the mailbox. ${r.unread} unread message${r.unread === 1 ? "" : "s"} in the inbox.`) : { ok: false, message: `Could not read the mailbox: ${r.error}` };
}

export async function testEmailAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await sendTestEmail(str(fd, "to").trim() || undefined);
  return r.ok ? done(`Test email sent to ${r.entry.to[0]}.`) : { ok: false, message: r.error };
}

const addresses = (s: string) =>
  s
    .split(/[,;\s]+/)
    .map((a) => a.trim())
    .filter(Boolean);

export async function sendEmailAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const leadId = str(fd, "leadId") || undefined;
  const r = await sendEmail(
    { to: addresses(str(fd, "to")), cc: addresses(str(fd, "cc")), subject: str(fd, "subject"), body: str(fd, "body"), leadId },
    "admin",
  );
  if (!r.ok) return fail(fd, r.error);
  return done(`Sent to ${r.entry.to.join(", ")}.`);
}

export async function deleteSentMailAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const ids = fd.getAll("ids").filter((v): v is string => typeof v === "string");
  if (!ids.length) return { ok: false, message: "Tick at least one message first." };
  const moved = await deleteSentMail(ids);
  return moved ? done(`Moved ${moved} message(s) to the Trash.`) : { ok: false, message: "Nothing deleted." };
}

// --- approval queue and do-not-contact -------------------------------------------

export async function approveQueuedAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await approveQueued(str(fd, "id"), { subject: str(fd, "subject"), body: str(fd, "body") });
  return r.ok ? done(`Sent to ${r.to.join(", ")}.`) : { ok: false, message: r.error };
}

/** The buttons on the Outreach list. Each one submits "do" as "<action>:<email id>". */
export async function outreachRowAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const [what, id = ""] = str(fd, "do").split(":");
  switch (what) {
    case "send": {
      const r = await approveQueued(id);
      if (r.ok) return done(`Sent to ${r.to.join(", ")}.`);
      refresh(); // the row now shows why it failed
      return { ok: false, message: r.error };
    }
    case "up":
    case "down":
      await moveOutreach(id, what === "up" ? -1 : 1);
      return done("Sending order changed.");
    case "archive":
      await archiveQueued(id);
      return done("Archived. You can restore it from the Archived tab.");
    case "restore":
      await restoreQueued(id);
      return done("Restored.");
    case "delete":
      await deleteQueued(id);
      return done("Moved to the Trash.");
    default:
      return { ok: false, message: "Unknown action." };
  }
}

export async function sendAllOutreachAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { sent, failed, left, stopped } = await sendAllOutreach(fd.getAll("ids").map(String));
  refresh();
  const parts = [`Sent ${sent.length}.`];
  if (failed.length) parts.push(`${failed.length} failed; the reason is next to each one in the list.`);
  if (left) parts.push(`${left} still waiting. ${stopped === "time" ? "This is taking a while: press Send all again for the rest." : (stopped ?? "")}`);
  return { ok: !failed.length && !left && sent.length > 0, message: parts.join(" ").trim() };
}

/** The page of one outreach email: save the text, or save it and send. */
export async function outreachEditAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const saved = await editQueued(id, { subject: str(fd, "subject"), body: str(fd, "body") });
  if (!saved.ok) return fail(fd, saved.error);
  if (str(fd, "do") !== "send") return done("Saved. Not sent.");
  const r = await approveQueued(id);
  return r.ok ? done(`Sent to ${r.to.join(", ")}.`) : fail(fd, r.error);
}

export async function discardQueuedAction(fd: FormData) {
  await requireAdmin();
  await discardQueued(str(fd, "id"));
  redirect("/admin/email");
}

export async function addSuppressedAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await addSuppressed(str(fd, "email"), str(fd, "reason"));
  return r.ok ? done(`${r.email} will not be emailed again.`) : fail(fd, r.error);
}

export async function removeSuppressedAction(fd: FormData) {
  await requireAdmin();
  await removeSuppressed(str(fd, "email"));
  redirect("/admin/email");
}

// --- comments ----------------------------------------------------------------

export async function setCommentStatusAction(fd: FormData) {
  await requireAdmin();
  const status = COMMENT_STATUSES.find((s) => s === str(fd, "status"));
  if (status) await setCommentStatus(str(fd, "id"), status);
  refresh();
}

export async function deleteCommentAction(fd: FormData) {
  await requireAdmin();
  await deleteComment(str(fd, "id"));
  refresh();
}

export async function replyCommentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await replyAsAdmin(str(fd, "id"), str(fd, "body"));
  return r.ok ? done("Reply published.") : fail(fd, r.error);
}

export async function saveCommentSettingsAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await saveSettings("comments", { moderation: str(fd, "moderation") === "auto" ? "auto" : "hold" });
  return r.ok ? done("Saved.") : fail(fd, r.error, r.fields);
}

// --- tasks -------------------------------------------------------------------

const taskFields = (fd: FormData) => ({
  title: str(fd, "title"),
  details: str(fd, "details"),
  dueOn: str(fd, "dueOn"),
  priority: str(fd, "priority"),
  status: str(fd, "status"),
});

export async function createTaskAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await createTask(taskFields(fd));
  return r.ok ? done("Task saved.") : fail(fd, r.error, r.fields);
}

export async function updateTaskAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await updateTask(str(fd, "id"), taskFields(fd));
  return r.ok ? done("Saved.") : fail(fd, r.error, r.fields);
}

export async function setTaskStatusAction(fd: FormData) {
  await requireAdmin();
  const status = TASK_STATUSES.find((s) => s === str(fd, "status"));
  if (status) await updateTask(str(fd, "id"), { status });
  refresh();
}

export async function deleteTaskAction(fd: FormData) {
  await requireAdmin();
  await deleteTask(str(fd, "id"));
  refresh();
}

// --- social media ------------------------------------------------------------

const socialFields = (fd: FormData) => ({
  platform: str(fd, "platform"),
  kind: str(fd, "kind") || "other",
  title: str(fd, "title"),
  body: str(fd, "body"),
  link: str(fd, "link"),
});

export async function createSocialAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await createSocialPost(socialFields(fd));
  if (!r.ok) return fail(fd, r.error, r.fields);
  refresh();
  return done(`Saved (${r.chars} of ${r.limit} characters). It is in the list, ready to copy.`);
}

export async function updateSocialAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await updateSocialPost(str(fd, "id"), socialFields(fd));
  if (!r.ok) return fail(fd, r.error, r.fields);
  refresh();
  return done(`Saved (${r.chars} of ${r.limit} characters).`);
}

export async function setSocialStatusAction(fd: FormData) {
  await requireAdmin();
  const status = SOCIAL_STATUSES.find((s) => s === str(fd, "status"));
  if (status) await setSocialStatus(str(fd, "id"), status);
  refresh();
}

export async function deleteSocialAction(fd: FormData) {
  await requireAdmin();
  await deleteSocialPost(str(fd, "id"));
  refresh();
}

// --- images ------------------------------------------------------------------

export async function updateMediaAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await updateMedia(str(fd, "id"), { alt: str(fd, "alt"), note: str(fd, "note") });
  return r.ok ? done("Saved.") : fail(fd, r.error);
}

export async function deleteMediaAction(fd: FormData) {
  await requireAdmin();
  const r = await deleteMedia(str(fd, "id"));
  redirect(r.ok ? "/admin/media" : `/admin/media?error=${encodeURIComponent(r.error)}`);
}

// --- image prompts -----------------------------------------------------------

const imagePromptFields = (fd: FormData) => ({
  title: str(fd, "title"),
  prompt: str(fd, "prompt"),
  use: str(fd, "use"),
  size: str(fd, "size").trim() || undefined,
  alt: str(fd, "alt"),
  note: str(fd, "note"),
  references: str(fd, "references"),
  postId: str(fd, "postId"),
});
const openStatus = (fd: FormData) => OPEN_STATUSES.find((s) => s === str(fd, "status"));

export async function createImagePromptAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await createImagePrompt(imagePromptFields(fd), openStatus(fd) ?? "draft");
  return r.ok ? done(r.prompt.status === "queue" ? "Saved to the queue." : "Saved as a draft.") : fail(fd, r.error, r.fields);
}

export async function updateImagePromptAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await updateImagePrompt(str(fd, "id"), imagePromptFields(fd));
  return r.ok ? done("Saved.") : fail(fd, r.error, r.fields);
}

export async function setImagePromptStatusAction(fd: FormData) {
  await requireAdmin();
  const status = openStatus(fd);
  if (status) await setImagePromptStatus(str(fd, "id"), status);
  refresh();
}

export async function deleteImagePromptAction(fd: FormData) {
  await requireAdmin();
  await deleteImagePrompt(str(fd, "id"));
  refresh();
}

export async function deleteReferenceAction(fd: FormData) {
  await requireAdmin();
  await deleteReference(str(fd, "id"));
  refresh();
}

// --- leads -------------------------------------------------------------------

export async function setLeadStatusAction(fd: FormData) {
  await requireAdmin();
  const status = str(fd, "status") as LeadStatus;
  if (LEAD_STATUSES.includes(status)) await setLeadStatus(str(fd, "id"), status);
  redirect(`/admin/leads/${str(fd, "id")}`);
}

export async function setFollowUpAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await setFollowUp(str(fd, "id"), str(fd, "date").trim() || null);
  return r.ok ? done(str(fd, "date") ? "Follow-up date saved." : "Follow-up cleared.") : fail(fd, r.error);
}

export async function addNoteAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await addLeadNote(str(fd, "id"), str(fd, "text"));
  return r.ok ? done("Note added.") : fail(fd, r.error);
}

export async function deleteLeadAction(fd: FormData) {
  await requireAdmin();
  await deleteLead(str(fd, "id"));
  redirect("/admin/leads");
}

export async function createLeadAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const r = await createLead({
    name: str(fd, "name"),
    email: str(fd, "email"),
    goal: str(fd, "goal"),
    types: fd.getAll("types").length ? fd.getAll("types").filter((v): v is string => typeof v === "string") : undefined,
    budget: str(fd, "budget") || undefined,
    when: str(fd, "when") || undefined,
    link: str(fd, "link") || undefined,
    source: str(fd, "source") || undefined,
    status: str(fd, "status") || "new",
  });
  if (!r.ok) return fail(fd, r.error);
  redirect(`/admin/leads/${r.lead.id}`);
}

// --- Trash -------------------------------------------------------------------

/** The buttons on the Trash page. Each one submits "do" as "restore:<type>:<id>" or "forever:<type>:<id>". */
export async function trashRowAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const [what, typeId, ...id] = str(fd, "do").split(":");
  const type = TRASH_TYPE_IDS.find((t) => t === typeId);
  if (!type || (what !== "restore" && what !== "forever")) return { ok: false, message: "Unknown action." };
  const r = await (what === "restore" ? restoreFromTrash : deleteForever)(type, id.join(":"));
  return r.ok ? done(r.message) : { ok: false, message: r.error };
}

// --- MCP tokens --------------------------------------------------------------

export async function createTokenAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { token } = await createToken(str(fd, "name"));
  return { ok: true, message: "Token created. Copy it now: it will not be shown again.", secret: token };
}

export async function revokeTokenAction(fd: FormData) {
  await requireAdmin();
  await revokeToken(str(fd, "id"));
  redirect("/admin/tokens");
}

export async function revokeGrantAction(fd: FormData) {
  await requireAdmin();
  await revokeGrant(str(fd, "family"));
  redirect("/admin/tokens");
}

// --- database ----------------------------------------------------------------

export async function importLegacyAction(): Promise<ActionState> {
  await requireSession();
  try {
    const r = await importLegacyFiles();
    const parts = Object.entries(r).map(([k, v]) => `${k}: ${v.imported} imported, ${v.skipped} already there`);
    return done(parts.length ? `Import finished. ${parts.join(" · ")}.` : "Nothing to import.");
  } catch (e) {
    return { ok: false, message: `Import failed: ${e instanceof Error ? e.message : "unknown error"}` };
  }
}
