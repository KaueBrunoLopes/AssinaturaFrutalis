// Toda rota /api/admin exige login do painel (Cloudflare Access)
import { fail } from '../../_lib/util.js';
import { requireAdmin } from '../../_lib/auth.js';

export async function onRequest(ctx) {
  try { ctx.data.admin = await requireAdmin(ctx.request, ctx.env); }
  catch (e) { return fail(e.status || 401, e.status ? e.message : 'Login inválido. Entre de novo.', { login: '/admin/' }); }
  return ctx.next();
}
