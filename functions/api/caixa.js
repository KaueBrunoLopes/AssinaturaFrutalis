// POST /api/caixa: caixa avulsa (caixa de teste). Compra única, sem assinatura.
// O pedido entra na mesma esteira de entregas: aparece em Pedidos, Calendário e Produção na data escolhida.
import { json, body, handle, HttpError, rid, token, digits, str, validCPF, todayBR, addDaysISO, dowISO, now } from '../_lib/util.js';
import { getCfg, boxValue, saveSub, audit } from '../_lib/db.js';
import { startOneTime } from '../_lib/billing.js';
import { findCoupon, discounted } from '../_lib/cupons.js';

export const onRequestPost = handle(async ({ request, env }) => {
  const b = await body(request, 20_000);
  if (b.site) throw new HttpError(400, 'Requisição inválida');
  const cfg = await getCfg(env);
  if (cfg.avulsa?.ativo === false) throw new HttpError(400, 'A caixa avulsa não está disponível no momento.');

  const s = {
    id: rid(10), kind: 'avulsa', freq: 'avulsa',
    name: str(b.name, 120), phone: digits(b.phone).slice(-11), email: str(b.email, 160).toLowerCase(),
    cpf: digits(b.cpf), addr: str(b.addr, 240), bairro: str(b.bairro, 80), obs: str(b.obs, 500),
    plan: str(b.plan, 30), date: str(b.date, 10), pay: b.pay === 'cartao' ? 'cartao' : 'pix',
    status: 'pendente', payStatus: 'aguardando', pauseFrom: null, skips: [],
    created: todayBR(), createdAt: now(), token: token(), asaas: {}, origin: 'site'
  };
  const miss = [];
  if (!cfg.plans[s.plan]) miss.push('pacote');
  if (s.name.length < 3) miss.push('nome');
  if (s.phone.length < 10) miss.push('WhatsApp com DDD');
  if (!validCPF(s.cpf)) miss.push('CPF válido');
  if (s.addr.length < 5) miss.push('endereço');
  if (s.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.email)) miss.push('e-mail válido');
  const first = addDaysISO(todayBR(), +cfg.lead || 0), last = addDaysISO(todayBR(), 45);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || s.date < first || s.date > last || !cfg.days.includes(dowISO(s.date))) miss.push('data de entrega');
  if (miss.length) throw new HttpError(400, 'Confira: ' + miss.join(', '));

  s.day = dowISO(s.date);
  s.start = s.date;
  const full = boxValue(cfg, s.plan);
  const cup = await findCoupon(env, cfg, b.cupom, 'avulsa');
  s.value = discounted(full, cup);
  if (cup) s.coupon = { ...cup, aplica: 'todas', full, off: s.value };
  await saveSub(env, s);
  try {
    const url = await startOneTime(env, request, cfg, s, s.value);
    await saveSub(env, s);
    await audit(env, 'site', 'caixa-avulsa-criada', s.id, { plan: s.plan, date: s.date, pay: s.pay, value: s.value, cupom: cup?.code });
    return json({ ok: true, url, token: s.token });
  } catch (e) {
    s.status = 'erro'; s.error = String(e.message || e).slice(0, 300);
    await saveSub(env, s);
    await audit(env, 'site', 'caixa-avulsa-erro', s.id, { error: s.error, asaas: e.asaas });
    if (e instanceof HttpError && e.status === 400) throw new HttpError(400, 'O Asaas recusou os dados: ' + e.message);
    throw e;
  }
});
