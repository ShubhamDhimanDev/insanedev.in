import { createTokenAction, revokeGrantAction, revokeTokenAction } from "../../actions";
import { day, PageHead } from "../../_components/bits";
import { AdminForm, SubmitButton, TextField } from "../../_components/ui";
import { TokenReveal } from "./TokenReveal";
import { requireAdmin } from "@/lib/server/auth";
import { listGrants } from "@/lib/server/oauth";
import { listTokens } from "@/lib/server/tokens";
import { SITE } from "@/lib/site";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function TokensPage() {
  await requireAdmin();
  const [tokens, grants] = await Promise.all([listTokens(), listGrants()]);
  const url = `${SITE.url}/api/mcp`;
  return (
    <>
      <PageHead title="Claude (MCP)">
        Let Claude manage blog posts, SEO, AEO, the booking link, leads and email through the MCP endpoint. It cannot see or change SMTP settings or tokens.
      </PageHead>

      <div className="adm-cols">
      <div className="adm-col">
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

      <div className="adm-card adm-scroll">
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
                      <button className="adm-row-btn">Revoke</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="adm-card adm-scroll">
        <h2>Connected apps (OAuth)</h2>
        <p className="adm-hint">Apps you approved through the login page, such as claude.ai. Revoking one cuts it off at once; it has to ask you again.</p>
        {grants.length === 0 ? (
          <p className="text-muted">None yet.</p>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>App</th>
                <th>Connected</th>
                <th>Last used</th>
                <th>Expires if unused</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {grants.map((g) => (
                <tr key={g.familyId}>
                  <td>{g.clientName}</td>
                  <td className="text-muted">{day(g.connectedAt)}</td>
                  <td className="text-muted">{g.lastUsedAt ? day(g.lastUsedAt) : "never"}</td>
                  <td className="text-muted">{day(g.expiresAt)}</td>
                  <td>
                    <form action={revokeGrantAction}>
                      <input type="hidden" name="family" value={g.familyId} />
                      <button className="adm-row-btn">Revoke</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      </div>
      <div className="adm-col">
      <div className="adm-card">
        <h2>Connect with OAuth (claude.ai, Claude Code)</h2>
        <p className="mb-3 text-muted">
          No token needed. In claude.ai add a custom connector with the address below; in Claude Code run the command, then use /mcp to sign in. Both open a page on this site
          where you enter your admin password to approve.
        </p>
        <pre className="adm-code">{`${url}`}</pre>
        <pre className="adm-code mt-3">{`claude mcp add --transport http insanedev ${url}`}</pre>
      </div>

      <div className="adm-card">
        <h2>Connect Claude Code with a token instead</h2>
        <p className="mb-3 text-muted">Run this once in a terminal (replace YOUR_TOKEN). For local development use http://localhost:3000/api/mcp.</p>
        <pre className="adm-code">{`claude mcp add --transport http insanedev ${url} \\\n  --header "Authorization: Bearer YOUR_TOKEN"`}</pre>
        <p className="mt-4 text-muted">Then ask things like “draft a post about multi-tenant SaaS and run an SEO check”, or “show new leads and reply to the first one”.</p>
      </div>
      </div>
      </div>
    </>
  );
}
