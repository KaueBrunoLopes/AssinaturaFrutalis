// PUT /api/admin/config: salva pacotes, preços, dias, bairros e mensagens
import { json, body, handle, HttpError } from '../../_lib/util.js';
import { getCfg, putCfg, audit } from '../../_lib/db.js';
import { normCode } from '../../_lib/cupons.js';

export const onRequestPut = handle(async ({ request, env, data }) => {
  const { cfg } = await body(request, 100_000);
  if (!cfg || typeof cfg !== 'object' || !cfg.plans || !cfg.freq || !Array.isArray(cfg.days)) throw new HttpError(400, 'Configuração inválida');
  for (const [k, p] of Object.entries(cfg.plans)) if (!(+p.price > 0) || !p.name) throw new HttpError(400, `Preço ou nome inválido no pacote ${k}`);
  if (cfg.cupons !== undefined) {
    if (!Array.isArray(cfg.cupons) || cfg.cupons.length > 200) throw new HttpError(400, 'Lista de cupons inválida');
    const seen = new Set();
    cfg.cupons = cfg.cupons.map(c => {
      const code = normCode(c.code);
      if (!code) throw new HttpError(400, 'Cupom sem código');
      if (seen.has(code)) throw new HttpError(400, `Cupom repetido: ${code}`);
      seen.add(code);
      const tipo = c.tipo === 'valor' ? 'valor' : 'pct', valor = Math.round((+c.valor || 0) * 100) / 100;
      if (!(valor > 0) || (tipo === 'pct' && valor > 100)) throw new HttpError(400, `Desconto inválido no cupom ${code}`);
      return {
        code, tipo, valor, aplica: c.aplica === 'todas' ? 'todas' : 'primeira',
        alcance: ['assinatura', 'avulsa'].includes(c.alcance) ? c.alcance : 'todos',
        validade: /^\d{4}-\d{2}-\d{2}$/.test(c.validade || '') ? c.validade : '',
        limite: Math.max(0, Math.floor(+c.limite || 0)), ativo: c.ativo !== false, nota: String(c.nota || '').slice(0, 140)
      };
    });
  }
  if (cfg.avulsa !== undefined) cfg.avulsa = { ativo: cfg.avulsa?.ativo !== false, acrescimo: Math.max(-50, Math.min(100, +cfg.avulsa?.acrescimo || 0)) };
  const prev = await getCfg(env);
  const next = { ...prev, ...cfg, gateway: 'asaas' };
  await putCfg(env, next);
  const changed = Object.keys(next.plans).filter(k => +prev.plans?.[k]?.price !== +next.plans[k].price);
  await audit(env, data.admin, 'config', null, { pricesChanged: changed });
  return json({ ok: true, cfg: next, note: changed.length ? 'Novos preços valem para novas assinaturas. As atuais mantêm o valor até você editar cada uma.' : null });
});
