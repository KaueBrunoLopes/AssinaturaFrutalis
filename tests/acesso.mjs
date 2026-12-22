// Quem consegue abrir o quê durante o pré-lançamento (não precisa de servidor)
import { onRequest } from '../functions/_middleware.js';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

// Login falso do Cloudflare Access, assinado com uma chave criada aqui
const b64 = x => Buffer.from(x).toString('base64url');
const par = async () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const certo = await par(), falso = await par();
globalThis.fetch = async () => Response.json({ keys: [{ ...(await crypto.subtle.exportKey('jwk', certo.publicKey)), kid: 'k' }] });
const jwt = async (chave, extra = {}) => {
  const t = `${b64(JSON.stringify({ alg: 'RS256', kid: 'k' }))}.${b64(JSON.stringify({ aud: ['aud'], iss: 'https://time.exemplo', email: 'dono@exemplo.com', exp: Date.now() / 1000 + 600, ...extra }))}`;
  return `${t}.${b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', chave.privateKey, new TextEncoder().encode(t))))}`;
};

const semAccess = { PRELANCAMENTO: '1', ASSETS: { fetch: async r => new Response(new URL(r.url).pathname === '/em-breve/' ? 'LISTA' : 'OUTRO') } };
const comAccess = { ...semAccess, ACCESS_TEAM_DOMAIN: 'time.exemplo', ACCESS_AUD: 'aud' };
const abrir = async (path, env, token) => {
  const r = await onRequest({ env, next: async () => new Response('PASSOU'), request: new Request('https://frutalis.com.br' + path, { headers: token ? { cookie: 'CF_Authorization=' + token } : {} }) });
  return r.status === 200 ? r.text() : `${r.status} ${r.headers.get('location') || ''}`.trim();
};

const fechados = ['/admin', '/admin/', '/admin/lista/', '/app.js', '/index.html', '/qualquer-coisa', '/models/lemon.json', '/img/foto_pitaya.webp', '/em-breve/../admin/'];
const ruim = await jwt(falso), velho = await jwt(certo, { exp: 1 }), bom = await jwt(certo);
for (const [nome, env, tk] of [['sem Access configurado', semAccess], ['sem login', comAccess], ['login com assinatura falsa', comAccess, ruim], ['login vencido', comAccess, velho]]) {
  ok((await Promise.all(['/', '/?plataforma', '/?conta=x'].map(p => abrir(p, env, tk)))).every(x => x === 'LISTA'), `${nome}: a raiz sempre abre a lista`);
  ok((await Promise.all(fechados.map(p => abrir(p, env, tk)))).every(x => x === '302 /'), `${nome}: os outros endereços voltam para a lista`);
  ok((await Promise.all(['/api/config', '/api/assinar', '/api/conta'].map(p => abrir(p, env, tk)))).every(x => x === '404'), `${nome}: preços e assinatura ficam fechados`);
}
ok((await Promise.all(['/?plataforma', '/admin/', '/admin/lista/', '/app.js', '/api/config'].map(p => abrir(p, comAccess, bom)))).every(x => x === 'PASSOU'), 'com login válido, a equipe vê a plataforma e o painel');
ok(await abrir('/', comAccess, bom) === 'LISTA', 'com login, a raiz continua mostrando a lista');
ok((await Promise.all(['/api/lista', '/api/asaas/webhook', '/api/admin/lista', '/img/lista_capa.jpg', '/logo.png'].map(p => abrir(p, comAccess)))).every(x => x === 'PASSOU'), 'o que a lista e o Asaas usam continua aberto');
ok(await abrir('/app.js', { ...semAccess, PRELANCAMENTO: '0' }) === 'PASSOU', 'depois do lançamento, tudo abre');

console.log(fails ? `\n${fails} falha(s)` : '\nTudo certo');
process.exit(fails ? 1 : 0);
