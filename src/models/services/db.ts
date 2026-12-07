// MODEL (data source): the SQLite database on the phone (Lab 06 Part 3).
// It keeps the request changes that wait to be sent to Supabase (Lab 06 Part 6).
// Only sync.ts uses it; screens and ViewModels never write SQL.
import * as SQLite from 'expo-sqlite';
import { RequestRow } from '@/models/repositories/requestsRepository';

// One row per request that has changes to send.
//   fields     the changed columns, as JSON (only what changed, not the whole request)
//   is_new     1 = the request was made on this phone and is not in Supabase yet
//   updated_at the time of the newest change in fields
//   synced     0 = waiting, 1 = Supabase has it
export const dbPromise = SQLite.openDatabaseAsync('fixit.db').then(async (db) => {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS pending_changes (
      id TEXT PRIMARY KEY NOT NULL,
      is_new INTEGER NOT NULL DEFAULT 0,
      fields TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0
    );
  `);
  return db;
});

type PendingRow = { id: string; is_new: number; fields: string; updated_at: string; synced: number };

export type PendingChange = {
  id: string;
  isNew: boolean;
  fields: Partial<RequestRow>;
  updatedAt: string;
};

// Keep a change on the phone. If an older change of the same request still waits,
// the two are joined, so the request is sent once with every changed column.
export async function queueChange(change: PendingChange) {
  const db = await dbPromise;
  const old = await db.getFirstAsync<PendingRow>('SELECT * FROM pending_changes WHERE id = ? AND synced = 0', change.id);
  const fields = old ? { ...JSON.parse(old.fields), ...change.fields } : change.fields;
  const isNew = change.isNew || old?.is_new === 1;
  await db.runAsync(
    'INSERT OR REPLACE INTO pending_changes (id, is_new, fields, updated_at, synced) VALUES (?, ?, ?, ?, 0)',
    change.id,
    isNew ? 1 : 0,
    JSON.stringify(fields),
    change.updatedAt,
  );
}

// The changes that wait, oldest first.
export async function loadWaiting(): Promise<PendingChange[]> {
  const db = await dbPromise;
  const rows = await db.getAllAsync<PendingRow>('SELECT * FROM pending_changes WHERE synced = 0 ORDER BY updated_at');
  return rows.map((row) => ({
    id: row.id,
    isNew: row.is_new === 1,
    fields: JSON.parse(row.fields),
    updatedAt: row.updated_at,
  }));
}

// How many changes wait to be sent (shown on the dashboard).
export async function countWaiting() {
  const db = await dbPromise;
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM pending_changes WHERE synced = 0');
  return row?.n ?? 0;
}

// Mark a change as sent, but only if it did not change again while it was being sent:
// a newer change has a newer updated_at, so this UPDATE skips it and it stays waiting.
export async function markSynced(id: string, updatedAt: string) {
  const db = await dbPromise;
  await db.runAsync('UPDATE pending_changes SET synced = 1 WHERE id = ? AND updated_at = ?', id, updatedAt);
}

// Log out: forget every change of the signed-in user.
export async function clearQueue() {
  const db = await dbPromise;
  await db.runAsync('DELETE FROM pending_changes');
}
