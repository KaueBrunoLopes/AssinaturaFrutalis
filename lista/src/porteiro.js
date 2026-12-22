// A página dos inscritos pede usuário e senha. A senha fica no segredo SENHA_INSCRITOS da Cloudflare.
// Sem o segredo, ou com menos de 12 caracteres, ninguém entra.
const hash = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

export async function onRequest({ request, env, next }) {
  const senha = env.SENHA_INSCRITOS || '';
  const texto = (t, status, headers = {}) => new Response(t, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...headers } });
  if (senha.length < 12) return texto('Crie o segredo SENHA_INSCRITOS na Cloudflare, com 12 caracteres ou mais, e publique de novo.', 503);

  let dada = '';
  const m = (request.headers.get('authorization') || '').match(/^Basic (.+)$/i);
  if (m) try { dada = new TextDecoder().decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0))); } catch { /* cabeçalho inválido */ }
  // Compara em tempo constante, "usuário:senha"
  const [a, b] = await Promise.all([hash(dada), hash('frutalis:' + senha)]);
  let dif = 0; for (let i = 0; i < a.length; i++) dif |= a[i] ^ b[i];
  if (dif) return texto('Usuário ou senha incorretos.', 401, { 'www-authenticate': 'Basic realm="Inscritos Frutalis", charset="UTF-8"' });

  const r = await next(), out = new Response(r.body, r);
  out.headers.set('cache-control', 'no-store');
  return out;
}
