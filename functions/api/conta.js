// /api/conta: área do assinante, acessada pelo link pessoal (?conta=TOKEN) enviado no WhatsApp
import { json, body, handle, HttpError, todayBR, addDaysISO } from '../_lib/util.js';
import { getCfg, publicCfg, findSub, saveSub, listPayments, audit } from '../_lib/db.js';

const view = s => ({
  id: s.id, kind: s.kind || 'assinatura', date: s.date || null, name: s.name, plan: s.plan, freq: s.freq, day: s.day, addr: s.addr, bairro: s.bairro, phone: s.phone,
  status: s.status, payStatus: s.payStatus, pay: s.pay, start: s.start, pauseFrom: s.pauseFrom, skips: s.skips || [],
  value: s.value, payUrl: s.payStatus === 'atrasado' || s.status === 'pendente' ? s.payUrl : null, pixAuto: s.pixAuto || null
});

async function load(env, t) {
  if (!t || String(t).length < 20) throw new HttpError(404, 'Link inválido');
  const s = await findSub(env, 'token', String(t));
  if (!s) throw new HttpError(404, 'Não encontramos essa assinatura. Peça um novo link no WhatsApp.');
  return s;
}

export const onRequestGet = handle(async ({ request, env }) => {
  const s = await load(env, new URL(request.url).searchParams.get('t'));
  const cfg = await getCfg(env);
  const pays = (await listPayments(env, s.id)).slice(0, 6).map(p => ({ status: p.status, value: p.value, dueDate: p.dueDate, invoiceUrl: p.invoiceUrl }));
  return json({ ok: true, sub: view(s), payments: pays, cfg: publicCfg(cfg) });
});

// Pular ou desfazer o pulo de uma entrega (com pelo menos 1 dia de antecedência)
export const onRequestPost = handle(async ({ request, env }) => {
  const b = await body(request, 5000);
  const s = await load(env, b.t);
  if (b.action !== 'skip' || s.kind === 'avulsa') throw new HttpError(400, 'Ação não permitida');
  const d = String(b.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < addDaysISO(todayBR(), 1)) throw new HttpError(400, 'Essa entrega já está sendo preparada e não pode mais ser pulada.');
  s.skips = s.skips || [];
  s.skips = s.skips.includes(d) ? s.skips.filter(x => x !== d) : [...s.skips, d].slice(-60);
  await saveSub(env, s);
  await audit(env, 'assinante', 'pular-entrega', s.id, { date: d, skipped: s.skips.includes(d) });
  return json({ ok: true, sub: view(s) });
});
