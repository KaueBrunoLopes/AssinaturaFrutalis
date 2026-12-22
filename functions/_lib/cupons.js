// Cupons de desconto. Ficam na configuração (cfg.cupons), editados no painel.
// Os usos são contados a partir dos próprios pedidos (campo coupon.code), então não há contador para dessincronizar.
import { HttpError, todayBR, round2 } from './util.js';

export const MIN_CHARGE = 5; // menor cobrança aceita pelo Asaas
export const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30);

export async function countUses(env, code) {
  const r = await env.DB.prepare(`SELECT COUNT(*) AS n FROM subs WHERE json_extract(data, '$.coupon.code') = ? AND status NOT IN ('erro', 'abandonada')`).bind(code).first();
  return +r?.n || 0;
}

// Confere o cupom para um tipo de pedido ('assinatura' ou 'avulsa'). Erros vão direto para o cliente.
export async function findCoupon(env, cfg, raw, kind) {
  const code = normCode(raw);
  if (!code) return null;
  const c = (cfg.cupons || []).find(x => normCode(x.code) === code);
  const bad = msg => { throw new HttpError(400, msg); };
  if (!c || c.ativo === false) bad('Cupom não encontrado.');
  if (c.validade && todayBR() > c.validade) bad('Este cupom expirou.');
  if (c.alcance && c.alcance !== 'todos' && c.alcance !== kind) bad(kind === 'avulsa' ? 'Este cupom vale só para assinaturas.' : 'Este cupom vale só para a caixa avulsa.');
  if (+c.limite > 0 && await countUses(env, code) >= +c.limite) bad('Este cupom já atingiu o limite de usos.');
  return { code, tipo: c.tipo === 'valor' ? 'valor' : 'pct', valor: +c.valor || 0, aplica: c.aplica === 'todas' ? 'todas' : 'primeira' };
}

export function discounted(value, c) {
  if (!c) return round2(value);
  const v = c.tipo === 'valor' ? value - c.valor : value * (1 - c.valor / 100);
  return round2(Math.max(MIN_CHARGE, Math.min(value, v)));
}

export const label = c => c.tipo === 'valor' ? `R$ ${c.valor.toFixed(2).replace('.', ',')} de desconto` : `${c.valor}% de desconto`;
