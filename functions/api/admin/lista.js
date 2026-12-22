// GET /api/admin/lista: inscritos em JSON, ou em planilha com ?csv=1
// DELETE /api/admin/lista?id=...: apaga um inscrito (pedido de exclusão, LGPD)
import { json, handle, HttpError, todayBR } from '../../_lib/util.js';
import { listLeads } from '../../_lib/leads.js';
import { audit } from '../../_lib/db.js';

// Aspas em tudo, e apóstrofo na frente do que o Excel leria como fórmula
const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };

export const onRequestGet = handle(async ({ request, env }) => {
  const leads = await listLeads(env);
  if (!new URL(request.url).searchParams.has('csv')) return json({ ok: true, leads });
  const when = t => new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Campo_Grande' });
  const rows = [['Nome', 'E-mail', 'WhatsApp', 'Origem', 'Inscrito em'], ...leads.map(l => [l.name, l.email, l.phone, l.source, when(l.created_at)])];
  return new Response('\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n'), {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="frutalis-lista-${todayBR()}.csv"`, 'cache-control': 'no-store' }
  });
});

export const onRequestDelete = handle(async ({ request, env, data }) => {
  const id = new URL(request.url).searchParams.get('id');
  if (!id) throw new HttpError(400, 'Informe o inscrito');
  await env.DB.prepare('DELETE FROM leads WHERE id = ?').bind(id).run();
  await audit(env, data.admin, 'lista-excluido', id);
  return json({ ok: true });
});
