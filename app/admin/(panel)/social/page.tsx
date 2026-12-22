import Link from "next/link";
import { createSocialAction, deleteSocialAction, setSocialStatusAction, updateSocialAction } from "../../actions";
import { AskClaude } from "../../_components/AskClaude";
import { ActionButton, Popup } from "../../_components/Popup";
import { Badge, day, PageHead, Pager, when } from "../../_components/bits";
import { AdminForm, SelectField, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { CopyButton } from "@/components/CopyButton";
import { requireAdmin } from "@/lib/server/auth";
import { listSocialPosts, shareLinks, socialCounts } from "@/lib/server/social";
import { countFor, finalText, KINDS, kindLabel, PLATFORMS, platformOf, SOCIAL_STATUSES, tagLink, type SocialPost, type SocialStatus } from "@/lib/social-types";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const PER_PAGE = 25;

const EXAMPLES = [
  "Write an X post and a LinkedIn post for my newest blog post and save them in Social media.",
  "Write a short message I can send to a possible client about who I am and what I do, with my booking link. Save it in Social media.",
  "Write three different X posts inviting people to book a free 30-minute call. Save them in Social media.",
];

/** Every action for one saved text. In the row and again at the bottom of its popup. */
function Actions({ p, text }: { p: SocialPost; text: string }) {
  const plat = platformOf(p.platform);
  return (
    <>
      <CopyButton text={text} label="Copy" title="Copy the text" className={`adm-row-btn adm-copy ${p.status === "posted" ? "" : "adm-row-btn-primary"}`} />
      {plat.intent ? (
        <a className="adm-row-btn" href={plat.intent(text)} target="_blank" rel="noopener noreferrer">
          Open in {plat.label} ↗
        </a>
      ) : null}
      <ActionButton action={setSocialStatusAction} fields={{ id: p.id, status: p.status === "posted" ? "draft" : "posted" }}>
        {p.status === "posted" ? "Back to ready" : "Mark as posted"}
      </ActionButton>
      <Popup label="Edit" title={`Edit: ${p.title}`} ariaLabel={`Edit “${p.title}”`}>
        <AdminForm action={updateSocialAction}>
          <input type="hidden" name="id" value={p.id} />
          <Fields p={p} />
          <div>
            <SubmitButton>Save changes</SubmitButton>
          </div>
        </AdminForm>
      </Popup>
      <ActionButton action={deleteSocialAction} fields={{ id: p.id }} ask={`Delete “${p.title}”? It goes to the Trash. Nothing on any social site is touched.`} className="adm-row-btn adm-row-btn-danger">
        Delete
      </ActionButton>
    </>
  );
}

function PostRow({ p, showStatus }: { p: SocialPost; showStatus: boolean }) {
  const plat = platformOf(p.platform);
  const text = finalText(p.body, p.link);
  const chars = countFor(p.platform, text);
  const over = chars > plat.limit;
  const status = p.status === "posted" ? <Badge kind="published">posted</Badge> : <Badge kind="waiting">ready</Badge>;
  return (
    <tr>
      <td>
        <div className="adm-row-title">
          <div>
            <b>{p.title}</b>
            <small>
              {plat.label} · {kindLabel(p.kind)}
              {over ? <span className="text-error"> · too long ({chars} of {plat.limit})</span> : null}
            </small>
          </div>
        </div>
      </td>
      {showStatus ? <td data-label="Status">{status}</td> : null}
      <td data-label={p.postedAt ? "Posted" : "Saved"} className="whitespace-nowrap text-muted">
        {day(p.postedAt ?? p.createdAt)}
      </td>
      <td className="adm-row-end">
        <div className="adm-row-actions">
          <Popup label="View" title={p.title} ariaLabel={`View “${p.title}”`}>
            <dl className="adm-facts">
              <dt>Status</dt>
              <dd>{status}</dd>
              <dt>For</dt>
              <dd>
                {plat.label} · {kindLabel(p.kind)}
              </dd>
              <dt>{p.postedAt ? "Posted" : "Saved"}</dt>
              <dd>{when(p.postedAt ?? p.createdAt)} UTC</dd>
              <dt>Length</dt>
              <dd className={over ? "text-error" : undefined}>
                {chars} of {plat.limit} characters{over ? `: too long for ${plat.label}` : ""}
              </dd>
            </dl>
            <p className="adm-pre adm-social-text">{text}</p>
            <div className="adm-row-actions">
              <Actions p={p} text={text} />
            </div>
          </Popup>
          <Actions p={p} text={text} />
        </div>
      </td>
    </tr>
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
        <CopyButton text={value} label="Copy" className="adm-row-btn adm-copy" />
        {extra ? <CopyButton text={extra.text} label={extra.label} title={extra.title} className="adm-row-btn adm-copy" /> : null}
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
      <PageHead
        title="Social media"
        actions={
          <>
            <Popup label="Quick links" title="Quick links" className="btn btn-outline btn-sm">
              <div>
            <Row label="Website" value={links.site} />
            {links.booking ? <Row label={`Booking link (${links.booking.label})`} value={links.booking.url} /> : <p className="adm-hint">No booking link yet. Add one on the Booking link page.</p>}
            <Row label="Email" value={links.email} />
            <Row label="LinkedIn profile" value={links.linkedin} />
            <Row label="GitHub" value={links.github} />
              </div>
              <h3 className="font-semibold">Latest blog posts</h3>
              <div>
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
            </Popup>
            <AskClaude intro="Claude can read your blog posts, about text and booking link, write the text and save it here." examples={EXAMPLES} />
            <Popup label="New text" title="New social text" className="btn btn-primary btn-sm">
              <AdminForm action={createSocialAction}>
                <Fields />
                <div>
                  <SubmitButton>Save to the list</SubmitButton>
                </div>
              </AdminForm>
            </Popup>
          </>
        }
      >
        Text that is ready to paste into X, LinkedIn and the rest. Nothing is posted for you: copy it and post it yourself.
      </PageHead>

      <div className="adm-filters">
        <nav className="adm-tabs" aria-label="Filter by status">
          {tab("draft", "Ready to post", counts.draft, status === "draft")}
          {tab("posted", "Posted", counts.posted, status === "posted")}
          {tab("all", "All", counts.all, !status)}
        </nav>
        <nav className="adm-tabs adm-tabs-sub" aria-label="Filter by platform">
          <Link href={href({ platform: null, page: 1 })} aria-current={!platform ? "page" : undefined}>
            Any platform
          </Link>
          {PLATFORMS.map((x) => (
            <Link key={x.id} href={href({ platform: x.id, page: 1 })} aria-current={platform === x.id ? "page" : undefined}>
              {x.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="adm-card adm-list">
        {rows.length === 0 ? (
          <p className="text-muted">{counts.all === 0 ? "Nothing saved yet. Ask Claude to write a post for your newest blog post, or add one with New text." : "Nothing here with these filters."}</p>
        ) : (
          <table className="adm-table adm-table-stack">
            <thead>
              <tr>
                <th>Text</th>
                {status ? null : <th>Status</th>}
                <th>{status === "posted" ? "Posted" : status ? "Saved" : "Date"}</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <PostRow key={p.id} p={p} showStatus={!status} />
              ))}
            </tbody>
          </table>
        )}
        {pages > 1 ? <Pager page={page} pages={pages} total={total} perPage={PER_PAGE} href={(n) => href({ page: n })} /> : null}
      </div>
    </>
  );
}
