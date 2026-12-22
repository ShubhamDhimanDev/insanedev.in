import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHead, Pager } from "../../_components/bits";
import { TrashList } from "./TrashList";
import { requireAdmin } from "@/lib/server/auth";
import { listTrash, trashCounts } from "@/lib/server/trash";
import { TRASH_TYPE_IDS, TRASH_TYPES } from "@/lib/trash-types";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const PER_PAGE = 25;

export default async function Trash({ searchParams }: PageProps<"/admin/trash">) {
  await requireAdmin();
  const sp = await searchParams;
  const type = TRASH_TYPE_IDS.find((t) => t === sp.type);
  const href = (n = 1) => {
    const q = new URLSearchParams();
    if (type) q.set("type", type);
    if (n > 1) q.set("page", String(n));
    return `/admin/trash${q.size ? `?${q}` : ""}`;
  };
  const counts = await trashCounts();
  const total = counts[type ?? "all"];
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const asked = Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10);
  const page = Number.isFinite(asked) && asked >= 1 ? asked : 1;
  // Handling the last item on a page can leave you past the end: go to the last page.
  if (page > pages) redirect(href(pages));
  const rows = await listTrash(type, PER_PAGE, (page - 1) * PER_PAGE);

  return (
    <>
      <PageHead title="Trash">Everything you or Claude deleted. Restore an item to put it back as it was, or delete it forever. Nothing here is removed by itself.</PageHead>

      <nav className="adm-tabs" aria-label="Filter by type">
        <Link href="/admin/trash" aria-current={type ? undefined : "page"}>
          All <span className="opacity-70">{counts.all}</span>
        </Link>
        {TRASH_TYPE_IDS.filter((t) => counts[t] || t === type).map((t) => (
          <Link key={t} href={`/admin/trash?type=${t}`} aria-current={t === type ? "page" : undefined}>
            {TRASH_TYPES[t].many} <span className="opacity-70">{counts[t]}</span>
          </Link>
        ))}
      </nav>

      <div className="adm-card adm-list">
        {rows.length === 0 ? (
          <p className="text-muted">The Trash is empty.</p>
        ) : (
          <>
            <TrashList key={`${type}-${page}`} rows={rows} />
            <Pager page={page} pages={pages} total={total} perPage={PER_PAGE} href={href} />
          </>
        )}
      </div>
    </>
  );
}
