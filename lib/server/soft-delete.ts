import "server-only";
import { sqlTime, transaction } from "./db";
import type { SOFT_DELETE_TABLES } from "./schema";

/**
 * Soft delete, as in Laravel: deleting an item only fills in deleted_at, which puts it in the Trash
 * (lib/server/trash.ts restores it or removes it for good). Every query for normal use must therefore
 * say "deleted_at IS NULL".
 */

export type SoftTable = (typeof SOFT_DELETE_TABLES)[number];

export const idColumn = (table: SoftTable) => (table === "suppressed" ? "email" : "id");

/**
 * Rows that go to the Trash and come back together with their parent. They get the same deleted_at, which
 * is how a restore knows them from rows that had been deleted before on their own.
 */
export const CHILDREN: Partial<Record<SoftTable, { table: SoftTable; column: string }>> = {
  posts: { table: "comments", column: "post_id" },
  comments: { table: "comments", column: "parent_id" },
  image_prompts: { table: "image_prompt_refs", column: "prompt_id" },
};

/** Returns how many of these items were moved (their children are not counted). */
export async function moveManyToTrash(table: SoftTable, ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  const now = sqlTime();
  const child = CHILDREN[table];
  return transaction(async (run) => {
    const { affectedRows } = await run(`UPDATE ${table} SET deleted_at = ? WHERE ${idColumn(table)} IN (?) AND deleted_at IS NULL`, [now, ids]);
    if (affectedRows && child) await run(`UPDATE ${child.table} SET deleted_at = ? WHERE ${child.column} IN (?) AND deleted_at IS NULL`, [now, ids]);
    return affectedRows;
  });
}

export const moveToTrash = async (table: SoftTable, id: string): Promise<boolean> => (await moveManyToTrash(table, [id])) > 0;
