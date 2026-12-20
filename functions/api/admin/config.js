// PUT /api/admin/config: salva pacotes, preços, dias, bairros e mensagens
import { json, body, handle, HttpError } from '../../_lib/util.js';
import { getCfg, putCfg, audit } from '../../_lib/db.js';

export const onRequestPut = handle(async ({ request, env, data }) => {
  const { cfg } = await body(request, 100_000);
  if (!cfg || typeof cfg !== 'object' || !cfg.plans || !cfg.freq || !Array.isArray(cfg.days)) throw new HttpError(400, 'Configuração inválida');
  for (const [k, p] of Object.entries(cfg.plans)) if (!(+p.price > 0) || !p.name) throw new HttpError(400, `Preço ou nome inválido no pacote ${k}`);
  const prev = await getCfg(env);
  const next = { ...prev, ...cfg, gateway: 'asaas' };
  await putCfg(env, next);
  const changed = Object.keys(next.plans).filter(k => +prev.plans?.[k]?.price !== +next.plans[k].price);
  await audit(env, data.admin, 'config', null, { pricesChanged: changed });
  return json({ ok: true, cfg: next, note: changed.length ? 'Novos preços valem para novas assinaturas. As atuais mantêm o valor até você editar cada uma.' : null });
});
