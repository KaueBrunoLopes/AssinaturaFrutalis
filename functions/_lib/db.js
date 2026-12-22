// Acesso ao banco D1
import { DEFAULT_CFG } from './defaults.js';
import { now, round2, HttpError } from './util.js';

export async function getCfg(env) {
  const row = await env.DB.prepare('SELECT value FROM kv WHERE key = ?').bind('cfg').first();
  if (!row) return structuredClone(DEFAULT_CFG);
  try { return { ...structuredClone(DEFAULT_CFG), ...JSON.parse(row.value) }; } catch { return structuredClone(DEFAULT_CFG); }
}
export async function putCfg(env, cfg) {
  await env.DB.prepare('INSERT INTO kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at')
    .bind('cfg', JSON.stringify(cfg), now()).run();
}

// Configuração que o site público pode ver
export const publicCfg = c => ({ zap: c.zap, plans: c.plans, freq: c.freq, days: c.days, lead: c.lead, bairros: c.bairros, avulsa: c.avulsa });

export function boxValue(cfg, plan) {
  const p = cfg.plans?.[plan];
  if (!p) throw new HttpError(400, 'Pacote inválido');
  return round2(+p.price * (1 + (+cfg.avulsa?.acrescimo || 0) / 100));
}

// Valor de um registro: mensal para assinatura, valor único para caixa avulsa
export function monthlyValue(cfg, plan, freq) {
  if (freq === 'avulsa') return boxValue(cfg, plan);
  const p = cfg.plans?.[plan], f = cfg.freq?.[freq];
  if (!p || !f) throw new HttpError(400, 'Pacote ou frequência inválidos');
  return round2(+p.price * (1 - (+f.disc || 0) / 100) * (+f.perMonth || 1));
}

const rowToSub = r => { if (!r) return null; const s = JSON.parse(r.data); s.id = r.id; return s; };

export async function getSub(env, id) {
  return rowToSub(await env.DB.prepare('SELECT id, data FROM subs WHERE id = ?').bind(id).first());
}
export async function findSub(env, col, value) {
  if (!value || !['token', 'asaas_customer', 'asaas_subscription', 'asaas_checkout'].includes(col)) return null;
  return rowToSub(await env.DB.prepare(`SELECT id, data FROM subs WHERE ${col} = ? ORDER BY created_at DESC LIMIT 1`).bind(value).first());
}
export async function listSubs(env) {
  const { results } = await env.DB.prepare('SELECT id, data FROM subs ORDER BY created_at DESC').all();
  return results.map(rowToSub);
}

export function subStmt(env, s) {
  const t = now();
  s.updatedAt = t;
  return env.DB.prepare(`INSERT INTO subs (id, data, status, phone, token, asaas_customer, asaas_subscription, asaas_checkout, created_at, updated_at)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, status = excluded.status, phone = excluded.phone, token = excluded.token,
      asaas_customer = excluded.asaas_customer, asaas_subscription = excluded.asaas_subscription, asaas_checkout = excluded.asaas_checkout,
      updated_at = excluded.updated_at`)
    .bind(s.id, JSON.stringify(s), s.status || 'pendente', s.phone || null, s.token || null,
      s.asaas?.customer || null, s.asaas?.subscription || null, s.asaas?.checkout || null, s.createdAt || t);
}
export const saveSub = (env, s) => subStmt(env, s).run();

export async function deleteSub(env, id) {
  await env.DB.prepare('DELETE FROM subs WHERE id = ?').bind(id).run();
}

export async function listPayments(env, subId) {
  const q = subId
    ? env.DB.prepare('SELECT * FROM payments WHERE sub_id = ? ORDER BY due_date DESC LIMIT 24').bind(subId)
    : env.DB.prepare('SELECT * FROM payments ORDER BY due_date DESC LIMIT 2000');
  const { results } = await q.all();
  return results.map(p => ({ id: p.id, subId: p.sub_id, status: p.status, value: p.value, dueDate: p.due_date, paidAt: p.paid_at, invoiceUrl: p.invoice_url }));
}

export async function getMarks(env) {
  const { results } = await env.DB.prepare('SELECT kind, id, value FROM marks').all();
  const out = { ost: {}, sent: {} };
  for (const r of results) if (out[r.kind]) out[r.kind][r.id] = JSON.parse(r.value);
  return out;
}

export function audit(env, who, action, ref, detail) {
  return env.DB.prepare('INSERT INTO audit (at, who, action, ref, detail) VALUES (?, ?, ?, ?, ?)')
    .bind(now(), who || null, action, ref || null, detail ? JSON.stringify(detail).slice(0, 4000) : null).run();
}
