"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import type { PublicComment } from "@/lib/comments-types";
import { LocalTime } from "./LocalTime";

type Errors = Partial<Record<"name" | "email" | "body", string>>;

function CommentForm({ slug, parentId, onClose, label }: { slug: string; parentId?: string; onClose?: () => void; label: string }) {
  const router = useRouter();
  const openedAt = useRef<number | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState<"" | "approved" | "pending">("");
  const id = parentId ? `r-${parentId}` : "c-top";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    setBusy(true);
    setErrors({});
    setError("");
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          parentId,
          name: String(fd.get("name") ?? ""),
          email: String(fd.get("email") ?? ""),
          body: String(fd.get("body") ?? ""),
          website: String(fd.get("website") ?? ""),
          elapsed: openedAt.current ? Date.now() - openedAt.current : undefined,
        }),
      });
      const data: { ok?: boolean; status?: "approved" | "pending"; fields?: Errors; message?: string } = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        form.reset();
        setDone(data.status ?? "pending");
        if (data.status === "approved") router.refresh(); // show it straight away
      } else if (res.status === 400 && data.fields) {
        setErrors(data.fields);
        form.querySelector<HTMLElement>(`[name="${(["name", "email", "body"] as const).find((k) => data.fields?.[k]) ?? "body"}"]`)?.focus();
      } else {
        setError(res.status === 429 ? "You are commenting very fast. Please wait a few minutes." : (data.message ?? "Something went wrong. Please try again."));
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
      statusRef.current?.focus();
    }
  }

  if (done) {
    return (
      <div ref={statusRef} tabIndex={-1} role="status" className="rounded-2xl border border-line bg-surface p-5 outline-none">
        <p className="font-semibold text-ok">{done === "approved" ? "Thanks, your comment is live." : "Thanks! Your comment will appear once it has been approved."}</p>
        <button type="button" className="link mt-2 text-base" onClick={() => (onClose ? onClose() : setDone(""))}>
          {onClose ? "Close" : "Write another comment"}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-label={label}
      onFocus={() => {
        openedAt.current ??= Date.now();
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <div>
        <label className="field-label" htmlFor={`${id}-name`}>
          Name
        </label>
        <input id={`${id}-name`} name="name" className="field" autoComplete="name" required maxLength={60} aria-invalid={errors.name ? true : undefined} />
        {errors.name ? <p className="field-error">{errors.name}</p> : null}
      </div>
      <div>
        <label className="field-label" htmlFor={`${id}-email`}>
          Email <span className="font-normal text-muted">(optional, never shown)</span>
        </label>
        <input id={`${id}-email`} name="email" type="email" className="field" autoComplete="email" maxLength={200} aria-invalid={errors.email ? true : undefined} />
        {errors.email ? <p className="field-error">{errors.email}</p> : null}
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor={`${id}-body`}>
          {parentId ? "Your reply" : "Comment"}
        </label>
        <textarea id={`${id}-body`} name="body" className="field" required maxLength={2000} rows={parentId ? 4 : 5} aria-invalid={errors.body ? true : undefined} />
        {errors.body ? <p className="field-error">{errors.body}</p> : null}
      </div>
      {/* Honeypot: hidden from people and assistive tech; bots fill it. */}
      <div className="visually-hidden" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? "Sending…" : parentId ? "Post reply" : "Post comment"}
        </button>
        {onClose ? (
          <button type="button" className="link text-base" onClick={onClose}>
            Cancel
          </button>
        ) : null}
        <p ref={statusRef} tabIndex={-1} role="status" aria-live="polite" className="text-base font-medium text-error outline-none">
          {error}
        </p>
      </div>
      <p className="text-sm text-muted sm:col-span-2">
        Your email is never shown. Comments are checked before they appear. See the{" "}
        <a href="/privacy" className="link">
          privacy policy
        </a>
        .
      </p>
    </form>
  );
}

function Item({ c, replies, slug, open, replyTo, setReplyTo }: { c: PublicComment; replies: PublicComment[]; slug: string; open: boolean; replyTo: string | null; setReplyTo: (id: string | null) => void }) {
  const one = (x: PublicComment, top: boolean) => (
    <article key={x.id} id={`comment-${x.id}`} className={top ? "" : "mt-6 border-l-2 border-line pl-5"} aria-label={`Comment by ${x.name}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="font-semibold">{x.name}</p>
        {x.isAdmin ? <span className="tag-pill">Author</span> : null}
        <LocalTime iso={x.createdAt} withTime className="text-base text-muted" />
      </header>
      <p className="mt-2 break-words whitespace-pre-line text-text-2">{x.body}</p>
      {open ? (
        <p className="mt-2">
          <button type="button" className="link text-base" aria-expanded={replyTo === x.id} onClick={() => setReplyTo(replyTo === x.id ? null : x.id)}>
            Reply
          </button>
        </p>
      ) : null}
      {replyTo === x.id ? (
        <div className="mt-4">
          <CommentForm slug={slug} parentId={x.id} label={`Reply to ${x.name}`} onClose={() => setReplyTo(null)} />
        </div>
      ) : null}
    </article>
  );
  return (
    <li className="border-b border-line py-6 first:pt-0 last:border-b-0">
      {one(c, true)}
      {replies.map((r) => one(r, false))}
    </li>
  );
}

/** Comment list, reply boxes and the new-comment form. The text is in the server-rendered HTML, so readers and crawlers see it. */
export function CommentsSection({ slug, comments, open }: { slug: string; comments: PublicComment[]; open: boolean }) {
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const tops = comments.filter((c) => !c.parentId);
  const topIds = new Set(tops.map((c) => c.id));
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);
  const shown = tops.length + comments.filter((c) => c.parentId && topIds.has(c.parentId)).length;

  if (!open && shown === 0) return null;
  return (
    <section id="comments" aria-labelledby="comments-h" className="mt-14">
      <h2 id="comments-h" className="text-2xl font-bold tracking-tight">
        {shown ? `Comments (${shown})` : "Comments"}
      </h2>
      {tops.length ? (
        <ol className="mt-4 flex flex-col">
          {tops.map((c) => (
            <Item key={c.id} c={c} replies={repliesOf(c.id)} slug={slug} open={open} replyTo={replyTo} setReplyTo={setReplyTo} />
          ))}
        </ol>
      ) : open ? (
        <p className="mt-3 text-text-2">No comments yet. Be the first.</p>
      ) : null}
      {open ? (
        <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
          <h3 className="mb-4 text-xl font-bold tracking-tight">Leave a comment</h3>
          <CommentForm slug={slug} label="Leave a comment" />
          <p className="mt-4 text-sm text-muted">Comments are checked before they appear. Your email is only used if I need to reach you and is never shown.</p>
        </div>
      ) : (
        <p className="mt-6 rounded-2xl border border-line bg-surface p-5 text-text-2">Comments are closed on this post.</p>
      )}
    </section>
  );
}
