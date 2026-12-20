// GET /api/admin/backup: baixa uma cópia completa do banco em JSON
import { handle } from '../../_lib/util.js';
import { dumpAll } from '../../_lib/backup.js';

export const onRequestGet = handle(async ({ env }) => {
  const dump = await dumpAll(env);
  const name = `frutalis-backup-${dump.at.slice(0, 19).replace(/[:T]/g, '-')}.json`;
  return new Response(JSON.stringify(dump), {
    headers: { 'content-type': 'application/json', 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'no-store' }
  });
});
