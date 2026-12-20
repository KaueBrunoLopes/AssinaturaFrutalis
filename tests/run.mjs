// Teste de ponta a ponta contra `wrangler pages dev` (porta 8788) e o Asaas falso (porta 8789)
const B = process.env.BASE || 'http://127.0.0.1:8788';
const WH = 'whtok_local_test_123456';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const j = async (path, opt = {}) => {
  const r = await fetch(B + path, { ...opt, headers: { 'content-type': 'application/json', ...(opt.headers || {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined });
  let d = null; try { d = await r.json(); } catch { }
  return { s: r.status, d };
};
const hook = (ev, tok = WH) => j('/api/asaas/webhook', { method: 'POST', body: ev, headers: { 'asaas-access-token': tok } });
const mlog = async () => (await fetch('http://127.0.0.1:8789/__log')).json();
const state = async () => (await j('/api/admin/state')).d;

const c = await j('/api/config');
ok(c.s === 200 && c.d.cfg.plans.framboesa, 'config pública');
ok(!('tpl' in c.d.cfg), 'config pública não expõe modelos internos');

const form = { name: 'Maria Teste', phone: '(67) 99280-1111', email: 'maria@exemplo.com', cpf: '529.982.247-25', addr: 'Rua A, 10', bairro: 'Centro', obs: '', plan: 'framboesa', freq: 'quinzenal', day: 4, pay: 'pix' };
let r = await j('/api/assinar', { method: 'POST', body: { ...form, cpf: '111.111.111-11' } });
ok(r.s === 400 && /CPF/.test(r.d.error), 'recusa CPF inválido');
r = await j('/api/assinar', { method: 'POST', body: { ...form, site: 'spam' } });
ok(r.s === 400, 'recusa robô (campo isca)');

r = await j('/api/assinar', { method: 'POST', body: form });
ok(r.s === 200 && r.d.url.includes('asaas.com/i/sub_'), 'assinatura Pix devolve link de pagamento');
const tokPix = r.d.token;
let log = await mlog();
const subReq = log.filter(x => x.url === '/v3/subscriptions').at(-1).body;
ok(subReq.billingType === 'PIX' && subReq.cycle === 'MONTHLY', 'Asaas: Pix mensal');
ok(subReq.value === 303.81, `Asaas: valor mensal correto (159,90 x 0,95 x 2) recebido ${subReq.value}`);
ok(subReq.pixAutomaticAuthorizationMode === 'REQUIRED', 'Asaas: Pix Automático exigido');
ok(log.every(x => x.url === '/__log' || x.ua === 'frutalis-assinaturas/1.0'), 'Asaas: user-agent enviado');

let st = await state();
let s = st.subs.find(x => x.token === tokPix);
ok(s && s.status === 'pendente' && s.asaas.subscription, 'assinante gravado como pendente');

r = await hook({ id: 'evt_x', event: 'PAYMENT_RECEIVED', payment: { id: 'p1', subscription: s.asaas.subscription, status: 'RECEIVED', value: 303.81 } }, 'errado');
ok(r.s === 401, 'webhook recusa token errado');
r = await hook({ id: 'evt_1', event: 'PAYMENT_CREATED', payment: { id: 'pay_1', customer: s.asaas.customer, subscription: s.asaas.subscription, externalReference: s.id, status: 'PENDING', value: 303.81, dueDate: '2026-12-20', invoiceUrl: 'https://www.asaas.com/i/x' } });
ok(r.s === 200 && r.d.ok, 'webhook PAYMENT_CREATED');
r = await hook({ id: 'evt_2', event: 'PAYMENT_RECEIVED', payment: { id: 'pay_1', customer: s.asaas.customer, subscription: s.asaas.subscription, externalReference: s.id, status: 'RECEIVED', value: 303.81, dueDate: '2026-12-20', paymentDate: '2026-12-20' } });
ok(r.s === 200 && r.d.ok, 'webhook PAYMENT_RECEIVED');
r = await hook({ id: 'evt_2', event: 'PAYMENT_RECEIVED', payment: { id: 'pay_1' } });
ok(r.d.duplicate === true, 'evento repetido é ignorado');
st = await state();
s = st.subs.find(x => x.token === tokPix);
ok(s.status === 'ativa' && s.payStatus === 'em dia' && s.start, 'pagamento ativa a assinatura e agenda início');
ok(st.payments.some(p => p.id === 'pay_1' && p.status === 'RECEIVED'), 'cobrança registrada');

r = await hook({ id: 'evt_3', event: 'PAYMENT_OVERDUE', payment: { id: 'pay_2', subscription: s.asaas.subscription, status: 'OVERDUE', value: 303.81, dueDate: '2027-01-20', invoiceUrl: 'https://www.asaas.com/i/late' } });
st = await state(); s = st.subs.find(x => x.token === tokPix);
ok(s.payStatus === 'atrasado' && s.payUrl.endsWith('/late'), 'cobrança vencida marca atraso e guarda link');

// área do assinante
r = await j('/api/conta?t=' + tokPix);
ok(r.s === 200 && r.d.sub.name === 'Maria Teste' && !('cpf' in r.d.sub) && !('token' in r.d.sub), 'área do assinante sem dados sensíveis');
r = await j('/api/conta?t=tokeninvalido_tokeninvalido');
ok(r.s === 404, 'link inválido dá 404');
const far = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
r = await j('/api/conta', { method: 'POST', body: { t: tokPix, action: 'skip', date: far } });
ok(r.s === 200 && r.d.sub.skips.includes(far), 'assinante pula entrega futura');
r = await j('/api/conta', { method: 'POST', body: { t: tokPix, action: 'skip', date: '2020-01-01' } });
ok(r.s === 400, 'não pula entrega passada');
r = await j('/api/conta', { method: 'POST', body: { t: tokPix, action: 'cancelar' } });
ok(r.s === 400, 'assinante não cancela pela API');

// cartão via checkout
r = await j('/api/assinar', { method: 'POST', body: { ...form, name: 'João Cartão', cpf: '168.995.350-09', pay: 'cartao', plan: 'morango', freq: 'semanal', day: 2 } });
ok(r.s === 200 && r.d.url.startsWith('https://asaas.com/checkoutSession/show?id=chk-'), 'assinatura no cartão devolve checkout do Asaas');
log = await mlog();
const ck = log.filter(x => x.url === '/v3/checkouts').at(-1).body;
ok(ck.billingTypes.join() === 'CREDIT_CARD' && ck.chargeTypes.join() === 'RECURRENT' && ck.subscription.cycle === 'MONTHLY' && ck.items[0].value === 179.64 && ck.customer, 'checkout recorrente correto (R$ 179,64)');
st = await state(); let sc = st.subs.find(x => x.name === 'João Cartão');
r = await hook({ id: 'evt_4', event: 'SUBSCRIPTION_CREATED', subscription: { id: 'sub_999', customer: sc.asaas.customer, value: 179.64 } });
r = await hook({ id: 'evt_5', event: 'CHECKOUT_PAID', checkout: { id: sc.asaas.checkout, customer: sc.asaas.customer } });
st = await state(); sc = st.subs.find(x => x.name === 'João Cartão');
ok(sc.status === 'ativa' && sc.asaas.subscription === 'sub_999', 'checkout pago ativa e liga a assinatura do Asaas');

// painel: trocar pacote e cancelar repassam ao Asaas
r = await j('/api/admin/subs', { method: 'POST', body: { upserts: [{ ...sc, plan: 'pitaya' }] } });
log = await mlog();
const put = log.filter(x => x.method === 'PUT' && x.url === '/v3/subscriptions/sub_999').at(-1);
ok(r.s === 200 && put && put.body.value === 323.64 && put.body.updatePendingPayments === true, 'troca de pacote atualiza valor no Asaas');
r = await j('/api/admin/subs', { method: 'POST', body: { upserts: [{ id: sc.id, status: 'pausada' }] } });
log = await mlog();
ok(log.filter(x => x.method === 'PUT').at(-1).body.status === 'INACTIVE', 'pausa inativa no Asaas');
r = await j('/api/admin/subs', { method: 'POST', body: { deletes: [sc.id] } });
ok(r.d.warnings.length === 1, 'não exclui assinante com cobrança ativa');
r = await j('/api/admin/subs', { method: 'POST', body: { upserts: [{ id: sc.id, status: 'cancelada' }] } });
log = await mlog();
ok(log.some(x => x.method === 'DELETE' && x.url === '/v3/subscriptions/sub_999'), 'cancelamento remove a assinatura no Asaas');
r = await hook({ id: 'evt_6', event: 'SUBSCRIPTION_DELETED', subscription: { id: 'sub_999', customer: sc.asaas.customer } });
r = await j('/api/admin/subs', { method: 'POST', body: { deletes: [sc.id] } });
ok(r.d.removed.includes(sc.id), 'exclui depois de cancelado');

// assinante manual + gerar cobrança
r = await j('/api/admin/subs', { method: 'POST', body: { upserts: [{ id: 'manual01', name: 'Cliente Balcão', phone: '67992800000', cpf: '52998224725', plan: 'morango', freq: 'mensal', day: 6, addr: 'Rua B, 5', bairro: 'Lapa' }] } });
ok(r.d.subs[0]?.id === 'manual01' && r.d.subs[0].pay === 'manual', 'cria assinante manual pelo painel');
r = await j('/api/admin/cobrar', { method: 'POST', body: { id: 'manual01', pay: 'pix' } });
ok(r.s === 200 && r.d.url.includes('asaas.com/i/'), 'gera cobrança Pix para assinante do painel');

// marcações, configuração, backup e restauração
r = await j('/api/admin/marks', { method: 'POST', body: { ost: { 'a|2026-12-22': 'separado' }, sent: { 'a|lembrete': 123 } } });
st = await state();
ok(st.ost['a|2026-12-22'] === 'separado' && st.sent['a|lembrete'] === 123, 'marcações do painel');
const cfg = st.cfg; cfg.plans.morango.price = 52.9;
r = await j('/api/admin/config', { method: 'PUT', body: { cfg } });
ok(r.s === 200 && r.d.note, 'salva configuração e avisa sobre preços');
ok((await j('/api/config')).d.cfg.plans.morango.price === 52.9, 'site recebe preço novo');
const bk = await fetch(B + '/api/admin/backup');
const dump = await bk.json();
ok(bk.headers.get('content-disposition')?.includes('frutalis-backup-') && dump.tables.subs.length >= 2, 'backup baixa todas as tabelas');
await j('/api/admin/subs', { method: 'POST', body: { upserts: [{ id: 'temp01', name: 'Vai sumir', plan: 'morango', freq: 'mensal', day: 2 }] } });
r = await j('/api/admin/restore', { method: 'POST', body: { confirm: 'nao', dump } });
ok(r.s === 400, 'restauração exige confirmação');
r = await j('/api/admin/restore', { method: 'POST', body: { confirm: 'RESTAURAR', dump } });
st = await state();
ok(r.s === 200 && !st.subs.some(x => x.id === 'temp01') && st.subs.length === dump.tables.subs.length, 'restauração volta ao estado do backup');

console.log(fails ? `\n${fails} falha(s)` : '\nTudo certo');
process.exit(fails ? 1 : 0);
