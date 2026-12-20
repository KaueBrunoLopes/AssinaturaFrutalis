// Backup diário: copia o banco D1 inteiro para o R2 (pasta diario/) e guarda 90 dias.
// Além disso, o D1 guarda sozinho 30 dias de histórico (Time Travel), e o Asaas mantém clientes e assinaturas.
import { dumpAll } from '../../functions/_lib/backup.js';

const KEEP_DAYS = 90;

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(run(env));
  },
  // GET /run?key=... permite disparar um backup manual para testar
  async fetch(request, env) {
    const u = new URL(request.url);
    if (u.pathname === '/run' && env.RUN_KEY && u.searchParams.get('key') === env.RUN_KEY) return Response.json(await run(env));
    return new Response('ok');
  }
};

async function run(env) {
  const dump = await dumpAll(env);
  const day = dump.at.slice(0, 10);
  const body = JSON.stringify(dump);
  await env.BACKUPS.put(`diario/${day}.json`, body, { httpMetadata: { contentType: 'application/json' } });
  if (new Date(dump.at).getUTCDay() === 0) await env.BACKUPS.put(`semanal/${day}.json`, body);
  const limit = new Date(Date.now() - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
  let cursor, removed = 0;
  do {
    const list = await env.BACKUPS.list({ prefix: 'diario/', cursor });
    const old = list.objects.filter(o => o.key.slice(7, 17) < limit).map(o => o.key);
    if (old.length) { await env.BACKUPS.delete(old); removed += old.length; }
    cursor = list.truncated ? list.cursor : undefined;
  } while (cursor);
  return { ok: true, saved: `diario/${day}.json`, bytes: body.length, subs: dump.tables.subs.length, removed };
}
