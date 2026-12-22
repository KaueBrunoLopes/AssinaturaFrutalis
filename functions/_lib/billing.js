// Criação da cobrança recorrente no Asaas (usada pelo site e pelo painel)
import { HttpError, todayBR } from './util.js';
import { audit } from './db.js';
import { asaas, CYCLE, describe } from './asaas.js';

export async function startBilling(env, request, cfg, s, value) {
  const site = (env.SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
  const back = `${site}/?conta=${s.token}`;
  s.asaas = s.asaas || {};

  if (!s.asaas.customer) {
    const customer = await asaas(env, 'POST', '/customers', {
      name: s.name, cpfCnpj: s.cpf, email: s.email || undefined, mobilePhone: s.phone,
      address: s.addr, province: s.bairro, externalReference: s.id
    });
    s.asaas.customer = customer.id;
  }

  if (s.pay === 'pix') {
    const base = {
      customer: s.asaas.customer, billingType: 'PIX', value, nextDueDate: todayBR(), cycle: CYCLE,
      description: describe(cfg, s), externalReference: s.id,
      callback: { successUrl: back, autoRedirect: true }
    };
    let sub;
    try { sub = await asaas(env, 'POST', '/subscriptions', { ...base, pixAutomaticAuthorizationMode: env.PIX_AUTO_MODE || 'REQUIRED' }); }
    catch (e) {
      if (e.asaasStatus !== 400) throw e;
      // Conta ainda sem Pix Automático liberado: cria a assinatura Pix comum,
      // e o Asaas oferece o automático no QR Code quando estiver disponível.
      await audit(env, 'sistema', 'pix-automatico-indisponivel', s.id, e.asaas);
      sub = await asaas(env, 'POST', '/subscriptions', base);
    }
    s.asaas.subscription = sub.id;
    s.pixAutoMode = sub.pixAutomaticAuthorizationMode || null;
    const pays = await asaas(env, 'GET', `/subscriptions/${sub.id}/payments`);
    const first = (pays.data || []).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))[0];
    if (!first?.invoiceUrl) throw new HttpError(502, 'O Asaas não devolveu o link de pagamento');
    s.payUrl = first.invoiceUrl;
    return s.payUrl;
  }

  const ck = await asaas(env, 'POST', '/checkouts', {
    billingTypes: ['CREDIT_CARD'], chargeTypes: ['RECURRENT'], minutesToExpire: 1440,
    callback: { successUrl: back, cancelUrl: `${site}/#assinar`, expiredUrl: `${site}/#assinar` },
    items: [{ name: cfg.plans[s.plan].name.slice(0, 60), description: describe(cfg, s), quantity: 1, value }],
    subscription: { cycle: CYCLE, nextDueDate: `${todayBR()} 23:59:00` },
    customer: s.asaas.customer
  });
  s.asaas.checkout = ck.id;
  s.payUrl = `https://asaas.com/checkoutSession/show?id=${encodeURIComponent(ck.id)}`;
  return s.payUrl;
}

// Caixa avulsa: cobrança única (Pix ou cartão). O cliente paga na fatura do Asaas.
export async function startOneTime(env, request, cfg, s, value) {
  const site = (env.SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
  s.asaas = s.asaas || {};
  if (!s.asaas.customer) {
    const customer = await asaas(env, 'POST', '/customers', {
      name: s.name, cpfCnpj: s.cpf, email: s.email || undefined, mobilePhone: s.phone,
      address: s.addr, province: s.bairro, externalReference: s.id
    });
    s.asaas.customer = customer.id;
  }
  const pay = await asaas(env, 'POST', '/payments', {
    customer: s.asaas.customer, billingType: s.pay === 'cartao' ? 'CREDIT_CARD' : 'PIX', value,
    dueDate: todayBR(), externalReference: s.id,
    description: `Caixa avulsa ${cfg.plans[s.plan].name} · entrega em ${s.date.split('-').reverse().join('/')}`.slice(0, 480),
    callback: { successUrl: `${site}/?conta=${s.token}`, autoRedirect: true }
  });
  if (!pay.invoiceUrl) throw new HttpError(502, 'O Asaas não devolveu o link de pagamento');
  s.asaas.payment = pay.id;
  s.payUrl = pay.invoiceUrl;
  return s.payUrl;
}
