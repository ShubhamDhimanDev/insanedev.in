"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteSentMailAction } from "../../actions";
import { Badge, when } from "../../_components/bits";
import { AdminForm, SubmitButton } from "../../_components/ui";
import type { SentMail } from "@/lib/server/mail";

const via = (v: string) => (v === "mcp" ? "Claude" : v === "outreach" ? "Claude (first contact)" : v);

/** One page of sent mail with checkboxes and a "delete selected" button. Click a subject to read the message. */
export function SentList({ rows }: { rows: SentMail[] }) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const all = rows.length > 0 && picked.size === rows.length;
  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (!n.delete(id)) n.add(id);
      return n;
    });

  return (
    <AdminForm action={deleteSentMailAction}>
      <div className="adm-bulk">
        <SubmitButton
          pending="Deleting…"
          className="btn btn-sm adm-btn-danger"
          disabled={picked.size === 0}
          onClick={(e) => {
            if (!confirm(`Remove ${picked.size} message(s) from this list? The emails were already delivered; this only clears your record of them.`)) e.preventDefault();
          }}
        >
          Delete selected{picked.size ? ` (${picked.size})` : ""}
        </SubmitButton>
        <span className="adm-hint">Only removes the entry here. Delivered email stays in the recipient’s inbox.</span>
      </div>
      <div className="adm-scroll">
        <table className="adm-table adm-table-stack">
          <thead>
            <tr>
              <th className="adm-col-check">
                <input type="checkbox" aria-label="Select all on this page" checked={all} onChange={() => setPicked(all ? new Set() : new Set(rows.map((r) => r.id)))} />
              </th>
              <th>Message</th>
              <th>To</th>
              <th>When (UTC)</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td className="adm-col-check">
                  <input type="checkbox" name="ids" value={m.id} checked={picked.has(m.id)} onChange={() => toggle(m.id)} aria-label={`Select “${m.subject}”`} />
                </td>
                <td className="adm-mail">
                  <details>
                    <summary>{m.subject}</summary>
                    <p className="adm-mail-body">{m.body}</p>
                    {m.leadId ? (
                      <p className="mt-2 text-sm">
                        <Link className="link" href={`/admin/leads/${m.leadId}`}>
                          Open lead
                        </Link>
                      </p>
                    ) : null}
                  </details>
                </td>
                <td data-label="To">
                  {m.to.join(", ")}
                  <br />
                  <small className="text-muted">via {via(m.via)}</small>
                </td>
                <td data-label="When" className="text-muted">
                  {when(m.at)}
                </td>
                <td data-label="Result">
                  <Badge kind={m.status}>{m.status}</Badge>
                  {m.error ? <small className="block text-muted">{m.error}</small> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminForm>
  );
}
