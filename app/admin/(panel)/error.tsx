"use client";

import Link from "next/link";

export default function PanelError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="adm-card">
      <h2>Something went wrong</h2>
      <p className="mb-4 text-muted">
        Most often this means the database is unreachable. Check the connection on the Database page; the exact error is in the server log.
      </p>
      <div className="adm-actions">
        <Link href="/admin/setup" className="btn btn-primary btn-sm">
          Check the database
        </Link>
        <button onClick={reset} className="btn btn-outline btn-sm">
          Try again
        </button>
      </div>
    </div>
  );
}
