// POST /api/assinar: cria o assinante, o cliente no Asaas e a cobrança recorrente.
// Devolve a URL de pagamento do Asaas (Pix Automático ou cartão). Dados de cartão nunca passam por aqui.
import { json, body, handle, HttpError, rid, token, digits, str, validCPF, todayBR, now } from '../_lib/util.js';
import { getCfg, monthlyValue, saveSub, audit } from '../_lib/db.js';
import { startBilling } from '../_lib/billing.js';
import { findCoupon, discounted } from '../_lib/cupons.js';

export const onRequestPost = handle(async ({ request, env }) => {
  const b = await body(request, 20_000);
  if (b.site) throw new HttpError(400, 'Requisição inválida'); // campo isca contra robôs
  const cfg = await getCfg(env);

  const s = {
    id: rid(10),
    name: str(b.name, 120), phone: digits(b.phone).slice(-11), email: str(b.email, 160).toLowerCase(),
    cpf: digits(b.cpf), addr: str(b.addr, 240), bairro: str(b.bairro, 80), obs: str(b.obs, 500),
    plan: str(b.plan, 30), freq: str(b.freq, 30), day: +b.day, pay: b.pay === 'cartao' ? 'cartao' : 'pix',
    status: 'pendente', payStatus: 'aguardando', pauseFrom: null, skips: [], start: null,
    created: todayBR(), createdAt: now(), token: token(), asaas: {}, origin: 'site'
  };
  const miss = [];
  if (s.name.length < 3) miss.push('nome');
  if (s.phone.length < 10) miss.push('WhatsApp com DDD');
  if (!validCPF(s.cpf)) miss.push('CPF válido');
  if (s.addr.length < 5) miss.push('endereço');
  if (s.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.email)) miss.push('e-mail válido');
  if (!cfg.days.includes(s.day)) miss.push('dia de entrega');
  if (miss.length) throw new HttpError(400, 'Confira: ' + miss.join(', '));

  const full = monthlyValue(cfg, s.plan, s.freq);
  const cup = await findCoupon(env, cfg, b.cupom, 'assinatura');
  const value = discounted(full, cup);
  s.value = value;
  // "primeira": só a 1ª cobrança tem desconto; depois do pagamento o valor volta ao cheio (events.js)
  if (cup) s.coupon = { ...cup, full, off: value };
  await saveSub(env, s);

  try {
    const url = await startBilling(env, request, cfg, s, value);
    await saveSub(env, s);
    await audit(env, 'site', 'assinatura-criada', s.id, { plan: s.plan, freq: s.freq, pay: s.pay, value, cupom: cup?.code });
    return json({ ok: true, url, token: s.token });
  } catch (e) {
    s.status = 'erro'; s.error = String(e.message || e).slice(0, 300);
    await saveSub(env, s);
    await audit(env, 'site', 'assinatura-erro', s.id, { error: s.error, asaas: e.asaas });
    if (e instanceof HttpError && e.status === 400) throw new HttpError(400, 'O Asaas recusou os dados: ' + e.message);
    throw e;
  }
});
