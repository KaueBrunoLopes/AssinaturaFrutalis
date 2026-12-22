// GET /api/cupom?c=CODIGO&tipo=assinatura|avulsa: confere um cupom antes de pagar (o valor final é recalculado no pedido).
import { json, handle } from '../_lib/util.js';
import { getCfg } from '../_lib/db.js';
import { findCoupon, label } from '../_lib/cupons.js';

export const onRequestGet = handle(async ({ request, env }) => {
  const q = new URL(request.url).searchParams;
  const cfg = await getCfg(env);
  const c = await findCoupon(env, cfg, q.get('c'), q.get('tipo') === 'avulsa' ? 'avulsa' : 'assinatura');
  if (!c) return json({ ok: false, error: 'Digite o código do cupom.' }, 400);
  return json({ ok: true, cupom: { ...c, label: label(c) } }, 200, { 'cache-control': 'no-store' });
});
