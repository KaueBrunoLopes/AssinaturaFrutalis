// GET /api/config: pacotes, preços e dias de entrega para o site público
import { json, handle } from '../_lib/util.js';
import { getCfg, publicCfg } from '../_lib/db.js';

export const onRequestGet = handle(async ({ env }) => {
  const cfg = await getCfg(env);
  return json({ ok: true, cfg: publicCfg(cfg) }, 200, { 'cache-control': 'public, max-age=60' });
});
