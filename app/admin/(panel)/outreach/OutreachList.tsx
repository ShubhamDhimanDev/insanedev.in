"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { outreachRowAction } from "../../actions";
import { when } from "../../_components/bits";
import { AdminForm } from "../../_components/ui";
import { OutreachStatus } from "./status";
import type { QueuedMail } from "@/lib/server/mailqueue";

/** One form holds the whole table, so the result message has a fixed place even when the row leaves the list. */
function RowButton({ act, ask, busyLabel, children, ...rest }: { act: string; ask?: string; busyLabel?: string } & ComponentProps<"button">) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("do") === act;
  return (
    <button
      type="submit"
      name="do"
      value={act}
      disabled={pending}
      className="adm-row-btn"
      onClick={(e) => {
        if (ask && !confirm(ask)) e.preventDefault();
      }}
      {...rest}
    >
      {mine && busyLabel ? busyLabel : children}
    </button>
  );
}

/** `first` is the place in the sending order of the first row; `waiting` is how many emails are in that order. */
export function OutreachList({ rows, first, waiting }: { rows: QueuedMail[]; first: number; waiting: number }) {
  return (
    <AdminForm action={outreachRowAction}>
      <div className="adm-scroll">
        <table className="adm-table adm-table-stack">
          <thead>
            <tr>
              <th>Order</th>
              <th>Email</th>
              <th>To</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m, i) => {
              const isWaiting = m.status === "pending" && !m.archivedAt;
              const archived = Boolean(m.archivedAt) || m.status === "discarded";
              const place = first + i;
              return (
                <tr key={m.id}>
                  <td data-label="Order">
                    {isWaiting ? (
                      <span className="adm-order">
                        <b>{place}</b>
                        <RowButton act={`up:${m.id}`} aria-label={`Send “${m.subject}” earlier`} title="Send earlier" className="adm-order-btn" {...(place === 1 ? { disabled: true } : {})}>
                          ↑
                        </RowButton>
                        <RowButton act={`down:${m.id}`} aria-label={`Send “${m.subject}” later`} title="Send later" className="adm-order-btn" {...(place === waiting ? { disabled: true } : {})}>
                          ↓
                        </RowButton>
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td data-label="Email">
                    <Link className="link" href={`/admin/outreach/${m.id}`}>
                      {m.subject}
                    </Link>
                  </td>
                  <td data-label="To">
                    <div>
                      {m.leadName}
                      <small className="block text-muted">{[...m.to, ...m.cc].join(", ")}</small>
                    </div>
                  </td>
                  <td data-label="Status">
                    <div>
                      <OutreachStatus mail={m} />
                      <small className="block text-muted">{when(m.status === "sent" && m.decidedAt ? m.decidedAt : m.createdAt)} UTC</small>
                      {isWaiting && m.error ? <small className="block text-muted">{m.error}</small> : null}
                    </div>
                  </td>
                  <td data-label="Actions">
                    <span className="flex gap-2">
                      <Link className="adm-row-btn" href={`/admin/outreach/${m.id}`} aria-label={`View “${m.subject}”`}>
                        View
                      </Link>
                      {isWaiting ? (
                        <RowButton act={`send:${m.id}`} ask={`Send “${m.subject}” to ${[...m.to, ...m.cc].join(", ")} now?`} busyLabel="Sending…" className="adm-row-btn adm-row-btn-primary">
                          Send
                        </RowButton>
                      ) : null}
                      {archived ? <RowButton act={`restore:${m.id}`}>Restore</RowButton> : <RowButton act={`archive:${m.id}`}>Archive</RowButton>}
                      <RowButton
                        act={`delete:${m.id}`}
                        ask={m.status === "sent" ? "Delete this entry? The email was already delivered and stays under Sent mail." : `Delete “${m.subject}” for good? It has not been sent.`}
                        className="adm-row-btn adm-row-btn-danger"
                      >
                        Delete
                      </RowButton>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AdminForm>
  );
}
