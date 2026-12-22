// Teste da lista de pré-lançamento contra `wrangler pages dev` (porta 8788, com DEV_ADMIN=1)
import { FECHA, listaAberta } from '../functions/_lib/leads.js';
const B = process.env.BASE || 'http://127.0.0.1:8788';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const post = async b => { const r = await fetch(B + '/api/lista', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { s: r.status, d: await r.json() }; };
const page = async p => (await fetch(B + p)).text();
const leads = async () => (await (await fetch(B + '/api/admin/lista')).json()).leads;

ok((await page('/')).includes('id="lista"'), 'domínio abre a página de pré-lançamento');
ok(!/assinatura|pacote|pitaya|framboesa/i.test(await page('/')), 'página não revela o produto');
ok((await page('/?plataforma')).includes('frutalis-mode'), '?plataforma abre a plataforma');
ok((await page('/?conta=abc')).includes('frutalis-mode'), 'link do assinante abre a plataforma');

ok((await page('/')).includes(`FECHA = Date.parse('${FECHA}')`), 'página e servidor usam a mesma data de fechamento');
ok(listaAberta(Date.parse('2027-01-31T23:59:59-04:00')) && !listaAberta(Date.parse('2027-02-01T00:00:00-04:00')), 'lista fecha depois de 31/01/2027 às 23h59');

const n = String(Date.now()).slice(-8), f = { name: 'Ana Teste', email: 'Ana@Exemplo.com', phone: `+55 (67) 9${n.slice(0, 4)}-${n.slice(4)}`, consent: true, source: 'instagram' };
ok((await post({ ...f, email: 'ana' })).s === 400, 'recusa e-mail inválido');
ok((await post({ ...f, phone: '9999' })).s === 400, 'recusa WhatsApp sem DDD');
ok((await post({ ...f, consent: false })).s === 400, 'exige o aceite');
ok((await post({ ...f, site: 'x' })).s === 400, 'recusa robô (campo isca)');
ok((await post(f)).s === 200, 'aceita cadastro válido');
let mine = (await leads()).filter(l => l.phone === '679' + n);
ok(mine.length === 1 && mine[0].email === 'ana@exemplo.com' && mine[0].source === 'instagram', 'grava com telefone e e-mail normalizados');
await post({ ...f, name: '=1+1 "Ana"' });
mine = (await leads()).filter(l => l.phone === '679' + n);
ok(mine.length === 1 && mine[0].name.startsWith('=1+1'), 'repetir o WhatsApp corrige o cadastro sem duplicar');
ok((await page('/api/admin/lista?csv=1')).includes(`"'=1+1 ""Ana"""`), 'planilha neutraliza fórmulas');
ok((await (await fetch(B + '/api/admin/backup')).json()).tables.leads.some(l => l.phone === '679' + n), 'lista entra no backup');
await fetch(B + '/api/admin/lista?id=' + mine[0].id, { method: 'DELETE' });
ok(!(await leads()).some(l => l.phone === '679' + n), 'apaga inscrito');

console.log(fails ? `\n${fails} falha(s)` : '\nTudo certo');
process.exit(fails ? 1 : 0);
