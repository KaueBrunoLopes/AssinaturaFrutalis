// POST /api/asaas/webhook: recebe os eventos do Asaas e mantém assinaturas e cobranças em dia.
// Cada evento é gravado na tabela events e processado uma única vez.
import { json, fail, safeEqual, now } from '../../_lib/util.js';
import { handleEvent } from '../../_lib/events.js';

export async function onRequestPost({ request, env }) {
  if (!safeEqual(request.headers.get('asaas-access-token'), env.ASAAS_WEBHOOK_TOKEN)) return fail(401, 'token inválido');
  let ev;
  try { ev = await request.json(); } catch { return fail(400, 'JSON inválido'); }
  const id = String(ev.id || `${ev.event}:${ev.payment?.id || ev.subscription?.id || ev.checkout?.id || ''}:${ev.dateCreated || ''}`);

  const ins = await env.DB.prepare('INSERT OR IGNORE INTO events (id, type, payload, received_at) VALUES (?, ?, ?, ?)')
    .bind(id, ev.event || '', JSON.stringify(ev).slice(0, 60000), now()).run();
  if (!ins.meta.changes) return json({ ok: true, duplicate: true });

  try {
    await handleEvent(env, ev);
    return json({ ok: true });
  } catch (e) {
    console.error(e && e.stack || e);
    await env.DB.prepare('UPDATE events SET error = ? WHERE id = ?').bind(String(e.message || e).slice(0, 500), id).run();
    // Responde 200 para o Asaas não pausar a fila; o erro fica registrado e pode ser reprocessado pelo painel.
    return json({ ok: false, logged: true });
  }
}
