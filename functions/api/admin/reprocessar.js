// POST /api/admin/reprocessar: tenta de novo os eventos do Asaas que deram erro
import { json, handle } from '../../_lib/util.js';
import { handleEvent } from '../../_lib/events.js';

export const onRequestPost = handle(async ({ env }) => {
  const { results } = await env.DB.prepare('SELECT id, payload FROM events WHERE error IS NOT NULL ORDER BY received_at LIMIT 100').all();
  let ok = 0, fail = 0;
  for (const r of results) {
    try { await handleEvent(env, JSON.parse(r.payload)); await env.DB.prepare('UPDATE events SET error = NULL WHERE id = ?').bind(r.id).run(); ok++; }
    catch (e) { await env.DB.prepare('UPDATE events SET error = ? WHERE id = ?').bind(String(e.message || e).slice(0, 500), r.id).run(); fail++; }
  }
  return json({ ok: true, reprocessed: ok, failed: fail });
});
