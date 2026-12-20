// POST /api/admin/marks: status dos pedidos (ost) e mensagens marcadas como enviadas (sent)
import { json, body, handle, now } from '../../_lib/util.js';

export const onRequestPost = handle(async ({ request, env }) => {
  const b = await body(request, 200_000);
  const st = [], t = now();
  for (const kind of ['ost', 'sent']) {
    for (const [id, v] of Object.entries(b[kind] || {}).slice(0, 2000)) {
      if (v === null || v === undefined || v === false) st.push(env.DB.prepare('DELETE FROM marks WHERE kind = ? AND id = ?').bind(kind, String(id).slice(0, 120)));
      else st.push(env.DB.prepare('INSERT INTO marks (kind, id, value, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(kind, id) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at')
        .bind(kind, String(id).slice(0, 120), JSON.stringify(v).slice(0, 2000), t));
    }
  }
  if (st.length) await env.DB.batch(st);
  return json({ ok: true, saved: st.length });
});
