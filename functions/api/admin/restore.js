// POST /api/admin/restore: restaura um backup JSON (substitui todos os dados)
import { json, body, handle, HttpError } from '../../_lib/util.js';
import { restoreAll, dumpAll } from '../../_lib/backup.js';
import { audit } from '../../_lib/db.js';

export const onRequestPost = handle(async ({ request, env, data }) => {
  const b = await body(request, 50_000_000);
  if (b.confirm !== 'RESTAURAR') throw new HttpError(400, 'Digite RESTAURAR para confirmar');
  if (!b.dump || b.dump.app !== 'frutalis') throw new HttpError(400, 'Arquivo de backup inválido');
  const before = await dumpAll(env);
  if (env.BACKUPS) await env.BACKUPS.put(`antes-de-restaurar/${before.at}.json`, JSON.stringify(before));
  const n = await restoreAll(env, b.dump);
  await audit(env, data.admin, 'backup-restaurado', null, { from: b.dump.at, rows: n });
  return json({ ok: true, rows: n });
});
