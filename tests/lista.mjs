// Teste do site da lista contra `npm run dev:lista` (porta 8790)
import { FECHA, listaAberta } from '../lista/src/leads.js';
import { onRequest as porteiro } from '../lista/src/porteiro.js';
const B = process.env.BASE_LISTA || 'http://127.0.0.1:8790';
const login = (s, u = 'frutalis') => ({ authorization: 'Basic ' + Buffer.from(`${u}:${s}`).toString('base64') });
const EU = login('senha-de-teste-123');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const post = async b => { const r = await fetch(B + '/api/lista', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { s: r.status, d: await r.json() }; };
const abre = (p, headers = {}, method = 'GET') => fetch(B + p, { headers, method });
const page = async (p, h) => (await abre(p, h)).text();
const leads = async () => (await (await abre('/inscritos/dados', EU)).json()).leads;

const home = await page('/');
ok(home.includes('id="lista"'), 'a raiz abre a página da lista');
ok(!/assinatura|pacote|pitaya|framboesa/i.test(home), 'página não revela o produto');
ok(home.includes(`FECHA = Date.parse('${FECHA}')`), 'página e servidor usam a mesma data de fechamento');
ok(listaAberta(Date.parse('2027-01-31T23:59:59-04:00')) && !listaAberta(Date.parse('2027-02-01T00:00:00-04:00')), 'lista fecha depois de 31/01/2027 às 23h59');
ok(!home.includes('ENDERECO') && home.includes(`og:image" content="${B}/img/lista_capa.jpg`), 'imagem de compartilhamento usa o endereço do site');
ok((await abre('/')).headers.get('x-content-type-options') === 'nosniff' && (await abre('/qualquer')).status === 404, 'cabeçalhos de segurança e 404');
for (const p of ['/admin', '/admin/', '/app.js', '/api/config', '/qualquer', '/?plataforma']) {
  const t = await page(p);
  ok(!/pacote|pitaya|framboesa|frutalis-mode/i.test(t), `${p} não mostra nada da plataforma`);
}

for (const [nome, h] of [['sem login', {}], ['senha errada', login('errada-errada-1')], ['usuário errado', login('senha-de-teste-123', 'x')], ['cabeçalho inválido', { authorization: 'Basic ***' }]])
  ok((await Promise.all([abre('/inscritos', h), abre('/inscritos/', h), abre('/inscritos/index.html', h), abre('/inscritos/dados', h), abre('/inscritos/dados?csv=1', h), abre('/inscritos/dados?id=x', h, 'DELETE')])).every(r => r.status === 401), `inscritos fechados: ${nome}`);
for (const s of [undefined, '', 'curta'])
  ok((await porteiro({ env: { SENHA_INSCRITOS: s }, request: new Request('https://x/inscritos/', { headers: login(s ?? '') }), next: () => { throw Error('entrou'); } })).status === 503, `sem senha forte configurada ninguém entra (${s ?? 'ausente'})`);
ok((await page('/inscritos/', EU)).includes('id="rows"'), 'com a senha certa a página abre');

const n = String(Date.now()).slice(-8), f = { name: 'Ana Teste', email: 'Ana@Exemplo.com', phone: `+55 (67) 9${n.slice(0, 4)}-${n.slice(4)}`, consent: true, source: 'instagram' };
ok((await post({ ...f, email: 'ana' })).s === 400, 'recusa e-mail inválido');
ok((await post({ ...f, phone: '9999' })).s === 400, 'recusa WhatsApp sem DDD');
ok((await post({ ...f, consent: false })).s === 400, 'exige o aceite');
ok((await post({ ...f, site: 'x' })).s === 400, 'recusa robô (campo isca)');
ok((await post(null)).s === 400, 'recusa corpo vazio');
ok((await post(f)).s === 200, 'aceita cadastro válido');
let mine = (await leads()).filter(l => l.phone === '679' + n);
ok(mine.length === 1 && mine[0].email === 'ana@exemplo.com' && mine[0].source === 'instagram', 'grava com telefone e e-mail normalizados');
await post({ ...f, name: '=1+1 "Ana"' });
mine = (await leads()).filter(l => l.phone === '679' + n);
ok(mine.length === 1 && mine[0].name.startsWith('=1+1'), 'repetir o WhatsApp corrige o cadastro sem duplicar');
ok((await page('/inscritos/dados?csv=1', EU)).includes(`"'=1+1 ""Ana"""`), 'planilha neutraliza fórmulas');
await abre('/inscritos/dados?id=' + mine[0].id, EU, 'DELETE');
ok(!(await leads()).some(l => l.phone === '679' + n), 'apaga inscrito');

console.log(fails ? `\n${fails} falha(s)` : '\nTudo certo');
process.exit(fails ? 1 : 0);
