import { createTokenAction, revokeTokenAction } from "../../actions";
import { day, PageHead } from "../../_components/bits";
import { AdminForm, SubmitButton, TextField } from "../../_components/ui";
import { TokenReveal } from "./TokenReveal";
import { requireAdmin } from "@/lib/server/auth";
import { listTokens } from "@/lib/server/tokens";
import { SITE } from "@/lib/site";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function TokensPage() {
  await requireAdmin();
  const tokens = await listTokens();
  const url = `${SITE.url}/api/mcp`;
  return (
    <>
      <PageHead title="Claude (MCP)">
        Let Claude manage blog posts, SEO, AEO, the booking link, leads and email through the MCP endpoint. It cannot see or change SMTP settings or tokens.
      </PageHead>

      <div className="adm-card">
        <h2>Create a token</h2>
        <AdminForm action={createTokenAction}>
          <div className="flex flex-wrap items-end gap-3">
            <TextField name="name" label="Name" defaultValue="Claude Code" />
            <SubmitButton pending="Creating…">Create token</SubmitButton>
          </div>
          <TokenReveal />
        </AdminForm>
      </div>

      <div className="adm-card adm-scroll mt-6">
        <h2>Active tokens</h2>
        {tokens.length === 0 ? (
          <p className="text-muted">None yet.</p>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Created</th>
                <th>Last used</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {tokens.map((t) => (
                <tr key={t.id}>
                  <td>{t.name}</td>
                  <td className="text-muted">{day(t.createdAt)}</td>
                  <td className="text-muted">{t.lastUsedAt ? day(t.lastUsedAt) : "never"}</td>
                  <td>
                    <form action={revokeTokenAction}>
                      <input type="hidden" name="id" value={t.id} />
                      <button className="btn btn-outline btn-sm">Revoke</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="adm-card mt-6">
        <h2>Connect Claude Code</h2>
        <p className="mb-3 text-muted">Run this once in a terminal (replace YOUR_TOKEN). For local development use http://localhost:3000/api/mcp.</p>
        <pre className="adm-code">{`claude mcp add --transport http insanedev ${url} \\\n  --header "Authorization: Bearer YOUR_TOKEN"`}</pre>
        <p className="mt-4 text-muted">Then ask things like “draft a post about multi-tenant SaaS and run an SEO check”, or “show new leads and reply to the first one”.</p>
      </div>
    </>
  );
}
