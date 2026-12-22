// Porteiro do pré-lançamento. Com PRELANCAMENTO = "1", quem não fez o login do painel só vê a
// página da lista: qualquer outro endereço (plataforma, painel, arquivos, preços) volta para ela.
import { fail } from './_lib/util.js';
import { requireAdmin } from './_lib/auth.js';

// A lista e o aviso do Asaas são públicos (o Asaas confere o próprio token); /api/admin confere o login sozinha
const LIVRE = /^\/(api\/(lista|asaas\/webhook|admin\/.+)|img\/lista_[\w.]+|logo\.png|robots\.txt)$/;

export async function onRequest({ request, env, next }) {
  if (env.PRELANCAMENTO !== '1') return next();
  const u = new URL(request.url);
  if (LIVRE.test(u.pathname)) return next();
  const inicio = u.pathname === '/';
  if (!inicio || u.searchParams.has('plataforma') || u.searchParams.has('conta')) {
    try { await requireAdmin(request, env); return next(); } catch { /* sem login: segue como visitante */ }
  }
  if (inicio) return env.ASSETS.fetch(new Request(new URL('/em-breve/', u), request));
  if (u.pathname.startsWith('/api/')) return fail(404, 'Não encontrado');
  return new Response(null, { status: 302, headers: { location: '/', 'cache-control': 'no-store' } });
}
