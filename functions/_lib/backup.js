// Cópia completa do banco e restauração
import { now } from './util.js';
import { ensureLeads } from './leads.js';

export const TABLES = ['subs', 'payments', 'marks', 'kv', 'events', 'audit', 'leads'];

export async function dumpAll(env) {
  await ensureLeads(env);
  const out = { app: 'frutalis', version: 1, at: now(), tables: {} };
  for (const t of TABLES) {
    const { results } = await env.DB.prepare(`SELECT * FROM ${t}`).all();
    out.tables[t] = results;
  }
  return out;
}

export async function restoreAll(env, dump) {
  await ensureLeads(env);
  const st = [];
  for (const t of TABLES) {
    const rows = dump.tables?.[t];
    if (!Array.isArray(rows)) continue;
    st.push(env.DB.prepare(`DELETE FROM ${t}`));
    for (const r of rows) {
      const cols = Object.keys(r).filter(c => /^[a-z_]+$/.test(c));
      if (!cols.length) continue;
      st.push(env.DB.prepare(`INSERT INTO ${t} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).bind(...cols.map(c => r[c])));
    }
  }
  for (let i = 0; i < st.length; i += 500) await env.DB.batch(st.slice(i, i + 500));
  return st.length;
}
