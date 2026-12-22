import { importLegacyAction } from "../../actions";
import { PageHead } from "../../_components/bits";
import { AdminForm, SubmitButton } from "../../_components/ui";
import { requireSession } from "@/lib/server/auth";
import { dbConfigured, describeDb, query } from "@/lib/server/db";
import { legacyFilesPresent } from "@/lib/server/legacy-import";

export const instant = false;

const TABLES = ["leads", "lead_notes", "posts", "settings", "sent_mail", "mcp_tokens", "events", "comments", "social_posts", "tasks"] as const;

export default async function SetupPage() {
  await requireSession(); // works before the database exists
  const info = describeDb();
  let version = "";
  let counts: Record<string, number> = {};
  let error = "";
  if (dbConfigured()) {
    try {
      version = String((await query("SELECT VERSION() AS v"))[0]?.v ?? "");
      for (const t of TABLES) counts[t] = Number((await query(`SELECT COUNT(*) AS n FROM ${t}`))[0]?.n ?? 0);
    } catch (e) {
      counts = {};
      const err = e as { code?: string; message?: string };
      error = `${err.code ? err.code + ": " : ""}${err.message ?? "unknown error"}`;
    }
  }
  const legacy = !error && info ? await legacyFilesPresent() : false;

  return (
    <>
      <PageHead title="Database">Leads, blog posts, settings, sent mail and Claude tokens are stored in MySQL (or MariaDB). Tables are created automatically.</PageHead>

      {!info ? (
        <div className="adm-card">
          <h2>Not connected</h2>
          <p className="mb-3">Add one of these to <code>.env.local</code> (and to your host’s environment variables), then restart the server:</p>
          <pre className="adm-code">{`DATABASE_URL=mysql://USER:PASSWORD@127.0.0.1:3306/DATABASE\n\n# or, separately:\nMYSQL_HOST=127.0.0.1\nMYSQL_PORT=3306\nMYSQL_USER=...\nMYSQL_PASSWORD=...\nMYSQL_DATABASE=...`}</pre>
          <p className="adm-hint mt-3">Use 127.0.0.1, not “localhost”: it can resolve to IPv6, which not every database user is allowed on. Special characters in the password must be URL-encoded in DATABASE_URL.</p>
        </div>
      ) : (
        <div className="adm-card">
          <h2>{error ? "Cannot connect" : "Connected"}</h2>
          <p className="text-muted">
            {info.user}@{info.host}:{info.port}/{info.database} · from {info.via}
            {version ? ` · server ${version}` : ""}
          </p>
          {error ? <p className="adm-msg adm-msg-err mt-4">{error}</p> : null}
          {!error ? (
            <table className="adm-table mt-4">
              <tbody>
                {TABLES.map((t) => (
                  <tr key={t}>
                    <td className="adm-mono">{t}</td>
                    <td>{counts[t]} rows</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>
      )}

      {legacy ? (
        <div className="adm-card mt-6">
          <h2>Import the old files</h2>
          <p className="mb-3 text-muted">
            Found data from before the database (leads, posts, settings in the data folder). Importing copies it into MySQL; rows that are already there are skipped and the files stay untouched.
          </p>
          <AdminForm action={importLegacyAction}>
            <div>
              <SubmitButton pending="Importing…">Import into MySQL</SubmitButton>
            </div>
          </AdminForm>
        </div>
      ) : null}
    </>
  );
}
