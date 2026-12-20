// Login do painel: Cloudflare Access (código por e-mail) protege /admin e /api/admin.
// Aqui conferimos a assinatura do token que o Access envia, para que ninguém
// consiga chamar a API do painel pelo endereço *.pages.dev sem passar pelo login.
import { HttpError } from './util.js';

let certCache = { at: 0, keys: null, team: '' };

const b64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const jdec = s => JSON.parse(new TextDecoder().decode(b64url(s)));

async function keys(team) {
  if (certCache.keys && certCache.team === team && Date.now() - certCache.at < 3600e3) return certCache.keys;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new HttpError(503, 'Não foi possível validar o login agora');
  const { keys: k } = await r.json();
  certCache = { at: Date.now(), keys: k, team };
  return k;
}

export async function requireAdmin(request, env) {
  if (env.DEV_ADMIN === '1') return 'dev@local';
  const team = env.ACCESS_TEAM_DOMAIN, aud = env.ACCESS_AUD;
  if (!team || !aud) throw new HttpError(503, 'Login do painel ainda não configurado');
  const jwt = request.headers.get('cf-access-jwt-assertion') || (request.headers.get('cookie') || '').match(/CF_Authorization=([^;]+)/)?.[1];
  if (!jwt) throw new HttpError(401, 'Faça login para acessar o painel');
  const [h, p, sig] = jwt.split('.');
  if (!h || !p || !sig) throw new HttpError(401, 'Login inválido');
  const header = jdec(h), payload = jdec(p);
  const jwk = (await keys(team)).find(k => k.kid === header.kid);
  if (!jwk) throw new HttpError(401, 'Login inválido');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(sig), new TextEncoder().encode(`${h}.${p}`));
  const auds = [].concat(payload.aud || []);
  if (!ok || !auds.includes(aud) || payload.iss !== `https://${team}` || (payload.exp || 0) * 1000 < Date.now())
    throw new HttpError(401, 'Sessão expirada. Entre de novo.');
  return payload.email || 'admin';
}
