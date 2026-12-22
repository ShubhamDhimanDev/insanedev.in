"use client";

import { trashRowAction } from "../../actions";
import { when } from "../../_components/bits";
import { AdminForm, RowButton } from "../../_components/ui";
import { TRASH_TYPES, type TrashItem } from "@/lib/trash-types";

export function TrashList({ rows }: { rows: TrashItem[] }) {
  return (
    <AdminForm action={trashRowAction}>
      <div className="adm-scroll">
        <table className="adm-table adm-table-stack">
          <thead>
            <tr>
              <th>Item</th>
              <th>Type</th>
              <th>Deleted</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const key = `${r.type}:${r.id}`;
              return (
                <tr key={key}>
                  <td data-label="Item">
                    <div>
                      <span className="adm-clip">{r.title || "(no title)"}</span>
                      {r.detail ? <small className="adm-clip text-muted">{r.detail}</small> : null}
                    </div>
                  </td>
                  <td data-label="Type">{TRASH_TYPES[r.type].one}</td>
                  <td data-label="Deleted" className="text-muted">
                    {when(r.deletedAt)} UTC
                  </td>
                  <td data-label="Actions">
                    <span className="flex gap-2">
                      <RowButton act={`restore:${key}`} busyLabel="Restoring…" className="adm-row-btn adm-row-btn-primary" aria-label={`Restore “${r.title}”`}>
                        Restore
                      </RowButton>
                      <RowButton
                        act={`forever:${key}`}
                        ask={`Delete “${r.title}” forever? This cannot be undone.${r.type === "leads" ? " Its notes and the emails sent to it are deleted too." : ""}`}
                        busyLabel="Deleting…"
                        className="adm-row-btn adm-row-btn-danger"
                        aria-label={`Delete “${r.title}” forever`}
                      >
                        Delete forever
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
