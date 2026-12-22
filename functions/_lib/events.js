// Processamento dos eventos do Asaas
import { now, todayBR, addDaysISO } from './util.js';
import { getCfg, findSub, getSub, saveSub, audit } from './db.js';
import { asaas } from './asaas.js';

const PAID = ['CONFIRMED', 'RECEIVED', 'RECEIVED_IN_CASH'];

async function subFor(env, { externalReference, subscription, customer, checkout }) {
  return (externalReference && await getSub(env, externalReference))
    || await findSub(env, 'asaas_subscription', subscription)
    || await findSub(env, 'asaas_checkout', checkout)
    || await findSub(env, 'asaas_customer', customer);
}

async function activate(env, s) {
  if (s.kind === 'avulsa') {
    if (s.status === 'pendente' || s.status === 'erro') { s.status = 'ativa'; s.activatedAt = now(); await audit(env, 'asaas', 'caixa-avulsa-paga', s.id); }
    return;
  }
  if (s.status === 'pendente' || s.status === 'erro') {
    const cfg = await getCfg(env);
    s.status = 'ativa';
    s.start = addDaysISO(todayBR(), +cfg.lead || 2);
    s.activatedAt = now();
    await audit(env, 'asaas', 'assinatura-ativada', s.id);
  }
}

// Cupom de 1ª cobrança: depois que ela é paga, as próximas voltam ao valor cheio.
async function endFirstDiscount(env, s) {
  const c = s.coupon;
  if (s.kind === 'avulsa' || !c || c.aplica !== 'primeira' || c.ended || !s.asaas?.subscription) return;
  try {
    await asaas(env, 'PUT', `/subscriptions/${s.asaas.subscription}`, { value: c.full, updatePendingPayments: true });
    s.value = c.full; c.ended = todayBR();
    await audit(env, 'sistema', 'cupom-primeira-encerrado', s.id, { code: c.code, value: c.full });
  } catch (e) {
    await audit(env, 'sistema', 'cupom-primeira-erro', s.id, { code: c.code, error: String(e.message || e).slice(0, 300) });
  }
}

export async function handleEvent(env, ev) {
  const type = ev.event || '';

  if (type.startsWith('PAYMENT_') && ev.payment) {
    const p = ev.payment;
    const s = await subFor(env, { externalReference: p.externalReference, subscription: p.subscription, customer: p.customer });
    await env.DB.prepare(`INSERT INTO payments (id, sub_id, status, value, due_date, paid_at, invoice_url, data, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET sub_id = COALESCE(excluded.sub_id, payments.sub_id), status = excluded.status, value = excluded.value,
        due_date = excluded.due_date, paid_at = COALESCE(excluded.paid_at, payments.paid_at), invoice_url = excluded.invoice_url,
        data = excluded.data, updated_at = excluded.updated_at`)
      .bind(p.id, s?.id || null, p.status || null, +p.value || 0, p.dueDate || null, p.paymentDate || p.confirmedDate || p.clientPaymentDate || null,
        p.invoiceUrl || null, JSON.stringify(p).slice(0, 20000), now()).run();
    if (!s) return;
    if (p.subscription && !s.asaas?.subscription) s.asaas = { ...s.asaas, subscription: p.subscription };
    if (PAID.includes(p.status) || type === 'PAYMENT_CONFIRMED' || type === 'PAYMENT_RECEIVED') {
      s.payStatus = s.kind === 'avulsa' ? 'pago' : 'em dia'; s.lastPaid = todayBR();
      await activate(env, s);
      await endFirstDiscount(env, s);
    } else if (type === 'PAYMENT_OVERDUE' || p.status === 'OVERDUE') {
      s.payStatus = 'atrasado'; s.payUrl = p.invoiceUrl || s.payUrl;
    } else if (type === 'PAYMENT_CREATED' || p.status === 'PENDING') {
      s.payUrl = p.invoiceUrl || s.payUrl;
      if (s.status === 'ativa' && s.payStatus !== 'atrasado' && s.kind !== 'avulsa') s.payStatus = 'em dia';
    } else if (['PAYMENT_REFUNDED', 'PAYMENT_CHARGEBACK_REQUESTED', 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED', 'PAYMENT_REPROVED_BY_RISK_ANALYSIS'].includes(type)) {
      s.payStatus = 'atrasado';
      if (s.kind === 'avulsa' && type === 'PAYMENT_REFUNDED') { s.status = 'cancelada'; s.payStatus = 'estornado'; }
      await audit(env, 'asaas', type.toLowerCase(), s.id, { payment: p.id });
    } else if (type === 'PAYMENT_DELETED' && s.kind === 'avulsa' && s.status === 'pendente') {
      s.status = 'abandonada';
    }
    await saveSub(env, s);
    return;
  }

  if (type.startsWith('SUBSCRIPTION_') && ev.subscription) {
    const a = ev.subscription;
    const s = await subFor(env, { externalReference: a.externalReference, subscription: a.id, customer: a.customer });
    if (!s) return;
    s.asaas = { ...s.asaas, subscription: a.id };
    if (type === 'SUBSCRIPTION_DELETED' || (type === 'SUBSCRIPTION_INACTIVATED' && s.status !== 'pausada')) {
      if (s.status !== 'cancelada') { s.status = 'cancelada'; s.pauseFrom = todayBR(); await audit(env, 'asaas', 'assinatura-encerrada', s.id, { type }); }
    }
    await saveSub(env, s);
    return;
  }

  if (type.startsWith('CHECKOUT_') && ev.checkout) {
    const c = ev.checkout;
    const s = await findSub(env, 'asaas_checkout', c.id) || await findSub(env, 'asaas_customer', c.customer);
    if (!s) return;
    if (type === 'CHECKOUT_PAID') { s.payStatus = 'em dia'; await activate(env, s); }
    if ((type === 'CHECKOUT_EXPIRED' || type === 'CHECKOUT_CANCELED') && s.status === 'pendente') s.status = 'abandonada';
    await saveSub(env, s);
    return;
  }

  if (type.startsWith('PIX_AUTOMATIC_RECURRING_AUTHORIZATION_')) {
    const au = ev.pixAutomaticRecurringAuthorization || ev.authorization || {};
    const s = await findSub(env, 'asaas_subscription', au.subscriptionId || au.subscription) || await findSub(env, 'asaas_customer', au.customerId || au.customer);
    if (!s) return;
    s.pixAuto = type.endsWith('_ACTIVATED') ? 'ativo' : type.endsWith('_CREATED') ? 'aguardando' : 'inativo';
    await saveSub(env, s);
  }
}
