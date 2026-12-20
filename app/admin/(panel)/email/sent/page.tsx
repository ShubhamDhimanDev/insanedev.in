import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHead, Pager } from "../../../_components/bits";
import { SentList } from "../SentList";
import { requireAdmin } from "@/lib/server/auth";
import { countSentMail, listSentMail } from "@/lib/server/mail";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const PER_PAGE = 20;

export default async function SentMailPage({ searchParams }: PageProps<"/admin/email/sent">) {
  await requireAdmin();
  const sp = await searchParams;
  const total = await countSentMail();
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const asked = Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10);
  const page = Number.isFinite(asked) && asked >= 1 ? asked : 1;
  // Deleting the last item on a page can leave you past the end: go to the last page.
  if (page > pages) redirect(pages === 1 ? "/admin/email/sent" : `/admin/email/sent?page=${pages}`);
  const rows = await listSentMail(PER_PAGE, (page - 1) * PER_PAGE);
  return (
    <>
      <PageHead
        title="Sent mail"
        actions={
          <Link href="/admin/email" className="btn btn-outline btn-sm">
            ← Back to Email
          </Link>
        }
      >
        Everything sent from this panel or by Claude, newest first. Click a subject to read the message.
      </PageHead>
      <div className="adm-card">
        {rows.length === 0 ? (
          <p className="text-muted">Nothing sent yet.</p>
        ) : (
          <>
            <SentList key={page} rows={rows} />
            <Pager page={page} pages={pages} total={total} perPage={PER_PAGE} href={(n) => (n === 1 ? "/admin/email/sent" : `/admin/email/sent?page=${n}`)} />
          </>
        )}
      </div>
    </>
  );
}
