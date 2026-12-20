import Link from "next/link";
import { createSocialAction, deleteSocialAction, setSocialStatusAction, updateSocialAction } from "../../actions";
import { Badge, PageHead, Pager, when } from "../../_components/bits";
import { AdminForm, Confirm, SelectField, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { CopyButton } from "@/components/CopyButton";
import { requireAdmin } from "@/lib/server/auth";
import { listSocialPosts, shareLinks, socialCounts } from "@/lib/server/social";
import { countFor, finalText, KINDS, kindLabel, PLATFORMS, platformOf, SOCIAL_STATUSES, tagLink, type SocialPost, type SocialStatus } from "@/lib/social-types";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const PER_PAGE = 15;

const EXAMPLES = [
  "Write an X post and a LinkedIn post for my newest blog post and save them in Social media.",
  "Write a short message I can send to a possible client about who I am and what I do, with my booking link. Save it in Social media.",
  "Write three different X posts inviting people to book a free 30-minute call. Save them in Social media.",
];

function Post({ p }: { p: SocialPost }) {
  const plat = platformOf(p.platform);
  const text = finalText(p.body, p.link);
  const chars = countFor(p.platform, text);
  const over = chars > plat.limit;
  return (
    <div className="adm-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Badge>{plat.label}</Badge>
        <Badge>{kindLabel(p.kind)}</Badge>
        {p.status === "posted" ? <Badge kind="published">posted</Badge> : null}
        <b className="min-w-0 break-words">{p.title}</b>
      </div>
      <p className="mt-1 text-sm text-muted">
        {p.status === "posted" && p.postedAt ? <>Posted {when(p.postedAt)} UTC</> : <>Saved {when(p.createdAt)} UTC</>}
      </p>

      <p className="adm-pre adm-social-text mt-3">{text}</p>
      <p className={`mt-2 text-sm ${over ? "text-error" : "text-muted"}`}>
        {chars} of {plat.limit} characters{over ? ": too long for " + plat.label : ""}
      </p>

      <div className="adm-actions mt-4">
        <CopyButton text={text} label="Copy text" doneLabel="Copied" className="btn btn-primary btn-sm adm-copy" />
        {plat.intent ? (
          <a className="btn btn-outline btn-sm" href={plat.intent(text)} target="_blank" rel="noopener noreferrer">
            Open in {plat.label} ↗
          </a>
        ) : null}
        <form action={setSocialStatusAction}>
          <input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="status" value={p.status === "posted" ? "draft" : "posted"} />
          <button className="btn btn-outline btn-sm">{p.status === "posted" ? "Back to ready" : "Mark as posted"}</button>
        </form>
        <details className="adm-confirm">
          <summary className="btn btn-outline btn-sm">Edit</summary>
          <div className="adm-confirm-body" style={{ borderColor: "var(--line)" }}>
            <AdminForm action={updateSocialAction}>
              <input type="hidden" name="id" value={p.id} />
              <Fields p={p} />
              <div>
                <SubmitButton>Save changes</SubmitButton>
              </div>
            </AdminForm>
          </div>
        </details>
        <Confirm label="Delete…">
          <p>Deletes this saved text for good. Nothing on any social site is touched.</p>
          <form action={deleteSocialAction}>
            <input type="hidden" name="id" value={p.id} />
            <button className="btn btn-sm adm-btn-danger">Yes, delete</button>
          </form>
        </Confirm>
      </div>
    </div>
  );
}

/** The same fields for a new post and for editing one. */
function Fields({ p }: { p?: SocialPost }) {
  return (
    <>
      <SelectField name="platform" label="Where will you post it?" defaultValue={p?.platform ?? "x"} options={PLATFORMS.map((x) => ({ value: x.id, label: `${x.label} (${x.limit.toLocaleString("en")} characters)` }))} />
      <SelectField name="kind" label="What is it about?" defaultValue={p?.kind ?? "other"} options={KINDS.map((k) => ({ value: k.id, label: k.label }))} />
      <TextField name="title" label="Label (only you see it)" defaultValue={p?.title ?? ""} placeholder="New post: why a fast site pays for itself" maxLength={100} />
      <TextArea name="body" label="Text to post" rows={p ? 7 : 6} defaultValue={p?.body ?? ""} hint="Plain text, exactly as it should appear. Write {link} where the link goes; without it the link is added on a new line at the end." />
      <TextField name="link" label="Link (optional)" type="url" defaultValue={p?.link ?? ""} placeholder="https://" hint="Links to this site get tracking tags added, so Analytics shows which platform brought visitors." />
    </>
  );
}

function Row({ label, value, extra }: { label: string; value: string; extra?: { label: string; text: string; title: string } }) {
  return (
    <div className={`adm-copyrow ${extra ? "adm-copyrow-stack" : ""}`}>
      <div className="min-w-0">
        <p className={`text-sm ${extra ? "font-semibold text-text-2" : "text-muted"}`}>{label}</p>
        <p className="adm-mono truncate">{value}</p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <CopyButton text={value} label="Copy" className="btn btn-outline btn-sm adm-copy" />
        {extra ? <CopyButton text={extra.text} label={extra.label} title={extra.title} className="btn btn-outline btn-sm adm-copy" /> : null}
      </div>
    </div>
  );
}

export default async function SocialPage({ searchParams }: PageProps<"/admin/social">) {
  await requireAdmin();
  const sp = await searchParams;
  const [counts, links] = await Promise.all([socialCounts(), shareLinks()]);

  const asked = typeof sp.status === "string" ? sp.status : undefined;
  const status: SocialStatus | undefined = asked === "all" ? undefined : SOCIAL_STATUSES.find((s) => s === asked) ?? (counts.draft > 0 || counts.all === 0 ? "draft" : undefined);
  const platform = typeof sp.platform === "string" && PLATFORMS.some((x) => x.id === sp.platform) ? (sp.platform as string) : undefined;
  const askedPage = Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10);
  const page = Number.isFinite(askedPage) && askedPage >= 1 ? askedPage : 1;
  const { rows, total } = await listSocialPosts({ status, platform, limit: PER_PAGE, offset: (page - 1) * PER_PAGE });
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  const href = (o: { status?: string; platform?: string | null; page?: number }) => {
    const q = new URLSearchParams();
    q.set("status", o.status ?? status ?? "all");
    const pl = o.platform === undefined ? platform : o.platform;
    if (pl) q.set("platform", pl);
    if (o.page && o.page > 1) q.set("page", String(o.page));
    return `/admin/social?${q}`;
  };
  const tab = (key: string, label: string, n: number, active: boolean) => (
    <Link key={key} href={href({ status: key, page: 1 })} aria-current={active ? "page" : undefined}>
      {label} <span className="opacity-70">{n}</span>
    </Link>
  );

  return (
    <>
      <PageHead title="Social media">
        Text that is ready to paste into X, LinkedIn and the rest: new blog posts, a line about you, your booking link. Ask Claude to write it (it saves here), or write your own. Nothing is posted for you: you copy it and post it yourself.
      </PageHead>

      <div className="adm-cols">
        <div className="adm-col">
          <nav className="adm-tabs" aria-label="Filter by status">
            {tab("draft", "Ready to post", counts.draft, status === "draft")}
            {tab("posted", "Posted", counts.posted, status === "posted")}
            {tab("all", "All", counts.all, !status)}
          </nav>
          <nav className="adm-tabs" aria-label="Filter by platform">
            <Link href={href({ platform: null, page: 1 })} aria-current={!platform ? "page" : undefined}>
              Any platform
            </Link>
            {PLATFORMS.map((x) => (
              <Link key={x.id} href={href({ platform: x.id, page: 1 })} aria-current={platform === x.id ? "page" : undefined}>
                {x.label}
              </Link>
            ))}
          </nav>

          {rows.length === 0 ? (
            <div className="adm-card">
              <p className="text-muted">
                {counts.all === 0 ? "Nothing saved yet. Ask Claude to write a post for your newest blog post, or add one on the right." : "Nothing here with these filters."}
              </p>
            </div>
          ) : (
            rows.map((p) => <Post key={p.id} p={p} />)
          )}
          {pages > 1 ? (
            <div className="adm-card">
              <Pager page={page} pages={pages} total={total} perPage={PER_PAGE} href={(n) => href({ page: n })} />
            </div>
          ) : null}
        </div>

        <div className="adm-col">
          <div className="adm-card">
            <h2>Quick copy</h2>
            <Row label="Website" value={links.site} />
            {links.booking ? <Row label={`Booking link (${links.booking.label})`} value={links.booking.url} /> : <p className="adm-hint">No booking link yet. Add one on the Booking link page.</p>}
            <Row label="Email" value={links.email} />
            <Row label="LinkedIn profile" value={links.linkedin} />
            <Row label="GitHub" value={links.github} />
          </div>

          <div className="adm-card">
            <h2>Latest blog posts</h2>
            {links.posts.length === 0 ? (
              <p className="text-muted">No published posts yet.</p>
            ) : (
              links.posts.map((p) => (
                <Row
                  key={p.id}
                  label={p.title}
                  value={p.url}
                  extra={{ label: "With tracking", text: tagLink(p.url, "social", "blog"), title: "Copy the link with tracking tags (utm_source=social), so Analytics counts the visits" }}
                />
              ))
            )}
          </div>

          <div className="adm-card">
            <h2>Write one yourself</h2>
            <AdminForm action={createSocialAction}>
              <Fields />
              <div>
                <SubmitButton>Save to the list</SubmitButton>
              </div>
            </AdminForm>
          </div>

          <div className="adm-card">
            <h2>Ask Claude</h2>
            <p className="adm-hint">Claude can read your blog posts, about text and booking link, write the text and save it here. Copy a request:</p>
            <div className="mt-3 flex flex-col gap-3">
              {EXAMPLES.map((t) => (
                <div key={t} className="adm-copyrow">
                  <p className="min-w-0 text-sm text-text-2">{t}</p>
                  <CopyButton text={t} label="Copy" className="btn btn-outline btn-sm adm-copy shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
