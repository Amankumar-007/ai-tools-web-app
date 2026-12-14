import 'server-only';

import fs from 'node:fs';
import path from 'node:path';
import { devFallbackAllowed, serviceDb } from './service-db';

/**
 * Audit trail of admin activity: sign-ins (good and bad), lockouts and every change made from the dashboard.
 *
 * Stored in the Supabase table `admin_audit_log` (supabase-community.sql) when the service role is set,
 * in .data/admin-audit-dev.json during local development, and otherwise only in the server log.
 * A failure to write the audit row never blocks the action itself, but it is logged loudly.
 */

export interface AuditEntry {
  id?: string | number;
  at: string;
  actor: string;
  action: string;
  target: string | null;
  ip: string | null;
  details: Record<string, unknown> | null;
}

const DEV_FILE = path.join(process.cwd(), '.data', 'admin-audit-dev.json');
const g = globalThis as unknown as { __tomatoAudit?: AuditEntry[] };

function devRead(): AuditEntry[] {
  if (g.__tomatoAudit) return g.__tomatoAudit;
  try { g.__tomatoAudit = JSON.parse(fs.readFileSync(DEV_FILE, 'utf8')) as AuditEntry[]; } catch { g.__tomatoAudit = []; }
  return g.__tomatoAudit;
}

function devWrite(list: AuditEntry[]) {
  g.__tomatoAudit = list.slice(0, 1000);
  try {
    fs.mkdirSync(path.dirname(DEV_FILE), { recursive: true });
    fs.writeFileSync(DEV_FILE, JSON.stringify(g.__tomatoAudit));
  } catch { /* read-only file system: memory only */ }
}

export async function audit(entry: Omit<AuditEntry, 'at' | 'id'>): Promise<void> {
  const row: AuditEntry = {
    at: new Date().toISOString(),
    actor: entry.actor.slice(0, 254),
    action: entry.action.slice(0, 64),
    target: entry.target ? entry.target.slice(0, 254) : null,
    ip: entry.ip ? entry.ip.slice(0, 64) : null,
    details: entry.details ?? null,
  };
  console.info(`[admin-audit] ${JSON.stringify(row)}`);
  const db = serviceDb();
  if (db) {
    const { error } = await db.from('admin_audit_log').insert({ actor: row.actor, action: row.action, target: row.target, ip: row.ip, details: row.details });
    if (error) console.error('[admin-audit] could not store audit row (run supabase-community.sql):', error.message);
    return;
  }
  if (devFallbackAllowed()) devWrite([{ ...row, id: Date.now() }, ...devRead()]);
}

export async function recentAudit(limit = 200, action?: string): Promise<{ entries: AuditEntry[]; store: 'supabase' | 'dev-file' | 'none'; error?: string }> {
  const db = serviceDb();
  if (db) {
    let query = db.from('admin_audit_log').select('id, at, actor, action, target, ip, details').order('at', { ascending: false }).limit(limit);
    if (action) query = query.eq('action', action);
    const { data, error } = await query;
    if (error) return { entries: [], store: 'supabase', error: error.message };
    return { entries: (data ?? []) as AuditEntry[], store: 'supabase' };
  }
  if (devFallbackAllowed()) {
    const list = devRead().filter((e) => !action || e.action === action);
    return { entries: list.slice(0, limit), store: 'dev-file' };
  }
  return { entries: [], store: 'none' };
}
