// POST /api/admin/subs: cria, altera ou apaga assinantes pelo painel.
// Quando a assinatura tem cobrança no Asaas, as mudanças de pacote, frequência,
// pausa e cancelamento são repassadas ao Asaas.
import { json, body, handle, HttpError, rid, token, digits, str, todayBR, now, addDaysISO } from '../../_lib/util.js';
import { getCfg, getSub, saveSub, deleteSub, monthlyValue, audit } from '../../_lib/db.js';
import { asaas, describe } from '../../_lib/asaas.js';
import { discounted } from '../../_lib/cupons.js';

const STATUS = ['ativa', 'pausada', 'cancelada', 'pendente', 'erro', 'abandonada'];

function clean(u, cfg) {
  const o = {};
  if ('name' in u) o.name = str(u.name, 120);
  if ('phone' in u) o.phone = digits(u.phone).slice(-11);
  if ('email' in u) o.email = str(u.email, 160);
  if ('cpf' in u) o.cpf = digits(u.cpf).slice(0, 14);
  if ('addr' in u) o.addr = str(u.addr, 240);
  if ('bairro' in u) o.bairro = str(u.bairro, 80);
  if ('obs' in u) o.obs = str(u.obs, 500);
  if ('plan' in u && cfg.plans[u.plan]) o.plan = u.plan;
  if ('freq' in u && cfg.freq[u.freq]) o.freq = u.freq;
  if ('day' in u && +u.day >= 0 && +u.day <= 6) o.day = +u.day;
  if ('start' in u && /^\d{4}-\d{2}-\d{2}$/.test(u.start || '')) o.start = u.start;
  if ('status' in u && STATUS.includes(u.status)) o.status = u.status;
  if ('pauseFrom' in u) o.pauseFrom = /^\d{4}-\d{2}-\d{2}$/.test(u.pauseFrom || '') ? u.pauseFrom : null;
  if ('payStatus' in u) o.payStatus = str(u.payStatus, 30);
  if ('pay' in u) o.pay = u.pay === 'cartao' ? 'cartao' : u.pay === 'manual' ? 'manual' : 'pix';
  if ('skips' in u && Array.isArray(u.skips)) o.skips = u.skips.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-60);
  if ('created' in u && /^\d{4}-\d{2}-\d{2}$/.test(u.created || '')) o.created = u.created;
  if ('date' in u && /^\d{4}-\d{2}-\d{2}$/.test(u.date || '')) { o.date = u.date; o.start = u.date; o.day = new Date(u.date + 'T12:00:00Z').getUTCDay(); }
  return o;
}

async function pushToAsaas(env, cfg, prev, next, warn) {
  if (prev.kind === 'avulsa') {
    // Caixa avulsa cancelada antes do pagamento: apaga a cobrança no Asaas
    if (next.status === 'cancelada' && prev.status !== 'cancelada' && prev.asaas?.payment && prev.payStatus !== 'pago') {
      try { await asaas(env, 'DELETE', `/payments/${prev.asaas.payment}`); }
      catch (e) { warn.push(`${next.name}: não consegui apagar a cobrança no Asaas (${e.message}).`); }
    }
    return;
  }
  const id = prev.asaas?.subscription;
  if (!id || prev.asaasClosed) return;
  try {
    if (next.status === 'cancelada' && prev.status !== 'cancelada') {
      await asaas(env, 'DELETE', `/subscriptions/${id}`);
      next.asaasClosed = true;
      return;
    }
    const upd = {};
    if (next.plan !== prev.plan || next.freq !== prev.freq) {
      next.value = monthlyValue(cfg, next.plan, next.freq);
      Object.assign(upd, { value: next.value, description: describe(cfg, next), updatePendingPayments: true });
    }
    if (next.status === 'pausada' && prev.status !== 'pausada') upd.status = 'INACTIVE';
    if (next.status === 'ativa' && prev.status === 'pausada') upd.status = 'ACTIVE';
    if (Object.keys(upd).length) await asaas(env, 'PUT', `/subscriptions/${id}`, upd);
  } catch (e) {
    warn.push(`${next.name}: o Asaas não aceitou a mudança (${e.message}). Confira no painel do Asaas.`);
  }
}

export const onRequestPost = handle(async ({ request, env, data }) => {
  const b = await body(request, 500_000);
  const cfg = await getCfg(env), warn = [], out = [], removed = [];

  for (const u of (b.upserts || []).slice(0, 500)) {
    if (!u || typeof u !== 'object') continue;
    const prev = u.id ? await getSub(env, String(u.id)) : null;
    if (!prev) {
      const s = {
        id: u.id && /^[a-z0-9]{4,20}$/i.test(u.id) ? u.id : rid(10), status: 'ativa', payStatus: 'em dia', skips: [],
        pauseFrom: null, created: todayBR(), createdAt: now(), token: token(), asaas: {}, origin: 'painel', pay: 'manual',
        start: addDaysISO(todayBR(), +cfg.lead || 0),
        ...clean(u, cfg)
      };
      if (u.kind === 'avulsa') { s.kind = 'avulsa'; s.freq = 'avulsa'; s.payStatus = 'aguardando'; if (!s.date) { warn.push(`${s.name}: informe a data da caixa avulsa.`); continue; } }
      if (!s.name || !s.plan || !s.freq) { warn.push('Assinante sem nome, pacote ou frequência não foi salvo.'); continue; }
      s.value = monthlyValue(cfg, s.plan, s.freq);
      await saveSub(env, s);
      await audit(env, data.admin, 'assinante-criado', s.id, { plan: s.plan });
      out.push(s);
      continue;
    }
    const next = { ...prev, ...clean(u, cfg) };
    if (JSON.stringify(next) === JSON.stringify(prev)) continue;
    if (!next.value || next.plan !== prev.plan || next.freq !== prev.freq) {
      const full = monthlyValue(cfg, next.plan, next.freq);
      // Cupom "todas as cobranças" continua valendo na troca de pacote/frequência
      if (next.coupon && (next.coupon.aplica === 'todas' || next.kind === 'avulsa')) { next.coupon = { ...next.coupon, full }; next.value = discounted(full, next.coupon); }
      else next.value = full;
    }
    await pushToAsaas(env, cfg, prev, next, warn);
    await saveSub(env, next);
    await audit(env, data.admin, 'assinante-alterado', next.id, Object.fromEntries(Object.keys(next).filter(k => JSON.stringify(next[k]) !== JSON.stringify(prev[k]) && k !== 'updatedAt').map(k => [k, next[k]])));
    out.push(next);
  }

  for (const id of (b.deletes || []).slice(0, 200)) {
    const s = await getSub(env, String(id));
    if (!s) { removed.push(String(id)); continue; }
    if ((s.asaas?.subscription && !s.asaasClosed && s.status !== 'cancelada') || (s.kind === 'avulsa' && s.asaas?.payment && s.payStatus === 'aguardando' && s.status !== 'cancelada')) {
      warn.push(`${s.name} tem cobrança ativa no Asaas. Cancele a assinatura antes de excluir.`);
      out.push(s);
      continue;
    }
    await audit(env, data.admin, 'assinante-excluido', s.id, s);
    await deleteSub(env, s.id);
    removed.push(s.id);
  }
  return json({ ok: true, subs: out, removed, warnings: warn });
});
