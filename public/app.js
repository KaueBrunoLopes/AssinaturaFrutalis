// Frutalis: site, assinatura e painel.
// Com <meta name="frutalis-mode" content="live"> os dados vêm da API (Cloudflare D1 + Asaas).
// Sem essa meta, funciona como protótipo, com dados de exemplo guardados no navegador.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = n => (+n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const DOW = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const fmt = d => d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
const fmtL = d => d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const digits = s => String(s || '').replace(/\D/g, '');
const uid = () => Math.random().toString(36).slice(2, 9);
const cls = s => String(s).normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase();

const ICON = {
  zap: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5"/></svg>',
  msg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16v12H8l-4 4z"/></svg>',
  cog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/></svg>'
};
const FOTO = k => `<img class="art" src="img/foto_${k}.webp" alt="" loading="lazy">`;
const ART = {
  morango: '<svg class="art" viewBox="0 0 200 200"><path d="M100 185c-40-20-70-60-62-100 5-25 30-35 62-35s57 10 62 35c8 40-22 80-62 100z" fill="#e3202b"/><g fill="#ffe07a">' +
    Array.from({ length: 22 }, (_, i) => `<ellipse cx="${60 + (i * 37) % 80}" cy="${75 + Math.floor(i / 4) * 18}" rx="3" ry="4.5"/>`).join('') +
    '</g><path d="M100 55c-20-5-38-20-42-30 18 2 30 8 42 18 12-10 24-16 42-18-4 10-22 25-42 30z" fill="#3e9a2b"/><path d="M100 45V18" stroke="#3e9a2b" stroke-width="6" stroke-linecap="round"/></svg>',
  pitaya: '<svg class="art" viewBox="0 0 200 200"><circle cx="100" cy="100" r="86" fill="#e0157c"/><circle cx="100" cy="100" r="74" fill="#fbf6f2"/><g fill="#141414">' +
    Array.from({ length: 70 }, (_, i) => { const a = i * 2.4, r = 8 + (i * 13) % 60; return `<ellipse cx="${(100 + Math.cos(a) * r).toFixed(1)}" cy="${(100 + Math.sin(a) * r).toFixed(1)}" rx="2.2" ry="1.5"/>`; }).join('') +
    '</g><g fill="#8fd14f"><path d="M100 14l12-12 2 18z"/><path d="M186 100l12 12-18 2z"/><path d="M14 100L2 88l18-2z"/><path d="M100 186l-12 12-2-18z"/></g></svg>',
  framboesa: '<svg class="art" viewBox="0 0 200 200">' +
    Array.from({ length: 34 }, (_, i) => { const row = Math.floor(i / 6), col = i % 6, w = 6 - Math.abs(row - 2.2) * 0.9; if (col >= w) return ''; const x = 100 + (col - (w - 1) / 2) * 22, y = 62 + row * 21; return `<circle cx="${x.toFixed(1)}" cy="${y}" r="13" fill="${(i % 3) ? '#d81e4f' : '#b5123f'}"/><circle cx="${(x - 4).toFixed(1)}" cy="${y - 4}" r="3.5" fill="#ff9ab3"/>`; }).join('') +
    '<path d="M100 52c-14-2-30-12-36-22 14 0 26 4 36 12 10-8 22-12 36-12-6 10-22 20-36 22z" fill="#3e9a2b"/><path d="M100 44V20" stroke="#3e9a2b" stroke-width="6" stroke-linecap="round"/></svg>'
};
const CL = { morango: 'm', pitaya: 'p', framboesa: 'f' }, BTN = { morango: 'red', pitaya: 'pit', framboesa: 'fram' };
const FRAMBOESA = { name: 'Pacote Framboesa', tier: 'Exclusivo', price: 159.9, desc: 'O mais completo: frutas, legumes e pré-prontos em maior quantidade.', items: ['Frutas nobres já picadas, em maior quantidade', 'Pacotes de legumes higienizados e picados', 'Itens pré-prontos para o dia a dia', 'A seleção de maior qualidade da safra', 'Prioridade máxima na rota de entrega'] };

/* ---------------- dados ---------------- */
const KEY = 'frutalis.v1';
const BAIRROS = ['Centro', 'Jardim Alvorada', 'Vila Nova', 'Santos Dumont', 'Jardim Primaveril', 'Interlagos', 'Lapa', 'Colinos', 'Jupiá', 'Vila Piloto', 'Jardim das Paineiras', 'Nova Três Lagoas'];
const TPL = [
  { id: 'boasvindas', nome: 'Boas-vindas', txt: 'Olá, {nome}! Seja muito bem-vindo(a) à Frutalis.\nSua assinatura do {plano} ({frequencia}) está confirmada.\nPrimeira entrega: {data}.\nQualquer dúvida é só chamar aqui.' },
  { id: 'lembrete', nome: 'Lembrete de entrega', txt: 'Oi, {nome}! Passando para lembrar que {data} tem entrega do seu {plano} Frutalis no endereço {endereco}.\nSe precisar pular essa entrega, é só responder esta mensagem.' },
  { id: 'rota', nome: 'Saiu para entrega', txt: '{nome}, seu {plano} acabou de sair para entrega e chega em breve. Bom apetite!' },
  { id: 'entregue', nome: 'Entregue', txt: 'Entregue! {nome}, seu {plano} chegou. Conta pra gente o que achou da seleção desta semana?' },
  { id: 'cobranca', nome: 'Pagamento pendente', txt: 'Olá, {nome}, tudo bem? O pagamento da sua assinatura {plano} ({valor}) ainda está pendente.\nPara não pausar suas entregas, regularize por aqui: {link}' },
  { id: 'pausa', nome: 'Assinatura pausada', txt: 'Oi, {nome}! Sentimos sua falta. Sua assinatura {plano} está pausada.\nQuer voltar a receber? A próxima data disponível é {data}.' }
];
function seed() {
  const t = today();
  const names = ['Ana Paula Ribeiro', 'Carlos Menezes', 'Juliana Souza', 'Rafael Antunes', 'Mariana Lopes', 'Bruno Carvalho', 'Fernanda Dias', 'Thiago Moreira', 'Patrícia Nogueira', 'Lucas Barbosa', 'Camila Freitas', 'Eduardo Pires', 'Beatriz Lima', 'Gustavo Rocha'];
  const subs = names.map((n, i) => ({
    id: uid(), name: n, phone: `6799${pad(10 + i * 7)}${pad(30 + i * 3)}${pad(i * 5 % 90)}`, email: '',
    addr: `Rua ${['das Flores', 'Paranaíba', 'Elmano Soares', 'João Carrato', 'Zuleide Perez', 'Rosário Congro', 'Egídio Thomé'][i % 7]}, ${100 + i * 37}`,
    bairro: BAIRROS[i % BAIRROS.length], plan: i % 4 === 1 ? 'pitaya' : i % 5 === 3 ? 'framboesa' : 'morango',
    freq: ['semanal', 'semanal', 'quinzenal', 'semanal', 'mensal'][i % 5], day: [2, 4, 6][i % 3],
    start: iso(addD(t, -60 + i * 3)), status: i === 9 ? 'pausada' : i === 12 ? 'pendente' : 'ativa',
    pauseFrom: i === 9 ? iso(addD(t, -10)) : null, payStatus: i === 4 || i === 11 ? 'atrasado' : 'em dia',
    pay: ['pix', 'cartao', 'pix'][i % 3], obs: i === 2 ? 'Sem kiwi, por favor' : '', skips: []
  }));
  { let d = addD(t, 2); while (![2, 4, 6].includes(d.getDay())) d = addD(d, 1);
    subs.push({ id: uid(), kind: 'avulsa', name: 'Carla Menezes', phone: '67992223344', email: '', addr: 'Rua Paranaíba, 512', bairro: BAIRROS[0], plan: 'pitaya', freq: 'avulsa',
      date: iso(d), start: iso(d), day: d.getDay(), status: 'ativa', pauseFrom: null, payStatus: 'pago', pay: 'pix', value: 89.9, obs: 'Caixa de teste', skips: [], created: iso(t) }); }
  return {
    v: 1, subs, ost: {}, sent: {},
    cfg: {
      zap: '6792809542', gateway: 'asaas', payLink: 'https://www.asaas.com/c/exemplo',
      plans: {
        morango: { name: 'Pacote Morango', tier: 'Standard', price: 49.9, desc: 'O essencial da Frutalis para o dia a dia.', items: ['Mix de frutas da estação picadas', 'Porções individuais higienizadas', 'Itens complementares a definir'] },
        pitaya: { name: 'Pacote Pitaya', tier: 'Premium', price: 89.9, desc: 'Seleção premium com frutas nobres e exóticas.', items: ['Frutas nobres e exóticas da estação', 'Porções maiores e embalagem especial', 'Itens premium a definir', 'Prioridade na rota de entrega'] },
        framboesa: { ...FRAMBOESA, items: [...FRAMBOESA.items] }
      },
      freq: { semanal: { label: 'Semanal', perMonth: 4, disc: 10 }, quinzenal: { label: 'Quinzenal', perMonth: 2, disc: 5 }, mensal: { label: 'Mensal', perMonth: 1, disc: 0 } },
      days: [2, 4, 6], lead: 2, bairros: BAIRROS, tpl: TPL,
      avulsa: { ativo: true, acrescimo: 0 },
      cupons: [{ code: 'TESTE10', tipo: 'pct', valor: 10, aplica: 'primeira', alcance: 'todos', validade: '', limite: 0, ativo: true, nota: 'Cupom de exemplo do protótipo' }]
    }
  };
}
const LIVE = document.querySelector('meta[name="frutalis-mode"]')?.content === 'live';
let db;
if (LIVE) { const c = seed().cfg; delete c.payLink; c.cupons = []; db = { v: 1, subs: [], ost: {}, sent: {}, cfg: c }; }
else { try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { } }
if (!db || !db.subs || !db.cfg) db = seed();
if (!db.cfg.zap) db.cfg.zap = '6792809542';
if (!db.cfg.avulsa) db.cfg.avulsa = { ativo: true, acrescimo: 0 };
if (!db.cfg.cupons) db.cfg.cupons = [];
(db.subs || []).forEach(x => { if (x.pay === 'boleto') x.pay = 'pix'; });
if (!db.cfg.plans.framboesa) db.cfg.plans.framboesa = { ...FRAMBOESA, items: [...FRAMBOESA.items] };
const save = () => { if (LIVE) return sync.later(); try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { } };

/* ---------------- sincronização com a API (modo live) ---------------- */
const api = async (path, opt = {}) => {
  const r = await fetch(path, { credentials: 'same-origin', ...opt, headers: { 'content-type': 'application/json', ...(opt.headers || {}) }, body: opt.body && typeof opt.body !== 'string' ? JSON.stringify(opt.body) : opt.body });
  let j = null; try { j = await r.json(); } catch (e) { }
  if (!r.ok || !j || j.ok === false) { const e = new Error(j?.error || (r.status === 401 || r.status === 403 || r.type === 'opaqueredirect' ? 'Faça login' : 'Sem conexão com o servidor')); e.status = r.status; e.login = j?.login; throw e; }
  return j;
};
const sync = {
  ready: false, me: '', snap: null, t: null, busy: false, again: false,
  take() { this.snap = { subs: Object.fromEntries(db.subs.map(s => [s.id, JSON.stringify(s)])), cfg: JSON.stringify(db.cfg), ost: { ...db.ost }, sent: { ...db.sent } }; },
  async load() {
    const j = await api('/api/admin/state');
    db.cfg = j.cfg; db.subs = j.subs; db.ost = j.ost || {}; db.sent = j.sent || {}; db.payments = j.payments || [];
    this.me = j.me; this.eventErrors = j.eventErrors; this.ready = true; this.take();
  },
  later() { if (!this.ready) return; clearTimeout(this.t); this.t = setTimeout(() => this.push(), 700); },
  async push() {
    if (!this.ready) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    try {
      const sn = this.snap, ids = new Set(db.subs.map(s => s.id));
      const upserts = db.subs.filter(s => sn.subs[s.id] !== JSON.stringify(s));
      const deletes = Object.keys(sn.subs).filter(id => !ids.has(id));
      const diff = (a, b) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) o[k] = b[k] ?? null; return o; };
      const ost = diff(sn.ost, db.ost), sent = diff(sn.sent, db.sent);
      const cfgChanged = sn.cfg !== JSON.stringify(db.cfg);
      this.take();
      if (upserts.length || deletes.length) {
        const j = await api('/api/admin/subs', { method: 'POST', body: { upserts, deletes } });
        for (const s of j.subs || []) { const i = db.subs.findIndex(x => x.id === s.id); if (i >= 0) db.subs[i] = s; else db.subs.unshift(s); }
        db.subs = db.subs.filter(s => !(j.removed || []).includes(s.id) || !deletes.includes(s.id));
        this.take();
        if (j.warnings?.length) modal(`<button class="btn sm ghost x" data-close>Fechar</button><h3>Atenção</h3>${j.warnings.map(w => `<p>${esc(w)}</p>`).join('')}`);
        if (j.subs?.length && ADM.some(a => a[0] === route())) renderRoute();
      }
      if (Object.keys(ost).length || Object.keys(sent).length) await api('/api/admin/marks', { method: 'POST', body: { ost, sent } });
      if (cfgChanged) { const j = await api('/api/admin/config', { method: 'PUT', body: { cfg: db.cfg } }); if (j.note) toast(j.note); }
      setSaved('Salvo');
    } catch (e) {
      setSaved('Não salvo', true); toast('Não foi possível salvar: ' + e.message);
      this.snap = null; try { await this.load(); renderRoute(); } catch (x) { }
    } finally { this.busy = false; if (this.again) { this.again = false; this.push(); } }
  }
};
function setSaved(t, bad) { const el = document.getElementById('savedTag'); if (el) { el.textContent = t; el.style.color = bad ? 'var(--cherry)' : ''; } }
save();

const P = () => db.cfg.plans, F = () => db.cfg.freq, PK = () => Object.keys(P());
const short = k => P()[k].name.replace('Pacote ', '');
const split = l => PK().map(k => `${l.filter(x => (x.s || x).plan === k).length} ${esc(short(k))}`).join(' · ');
const legend = () => `<div class="legend">${PK().map(k => `<span><i class="b${CL[k]}"></i>${esc(short(k))}</span>`).join('')}</div>`;
const AV = () => db.cfg.avulsa || { ativo: true, acrescimo: 0 };
const boxPrice = plan => Math.round(P()[plan].price * (1 + (+AV().acrescimo || 0) / 100) * 100) / 100;
const FQ = f => f === 'avulsa' ? { label: 'Caixa avulsa', perMonth: 1, disc: 0 } : F()[f] || { label: f, perMonth: 1, disc: 0 };
const perDelivery = (plan, freq) => freq === 'avulsa' ? boxPrice(plan) : P()[plan].price * (1 - F()[freq].disc / 100);
const monthly = (plan, freq) => perDelivery(plan, freq) * FQ(freq).perMonth;
const isBox = s => s && s.kind === 'avulsa';
const subVal = s => isBox(s) ? (s.value || boxPrice(s.plan)) : (s.value || monthly(s.plan, s.freq));
const cupOff = (v, c) => !c ? v : Math.round(Math.max(5, Math.min(v, c.tipo === 'valor' ? v - c.valor : v * (1 - c.valor / 100))) * 100) / 100;
const cupLabel = c => c.tipo === 'valor' ? `${brl(c.valor)} de desconto` : `${c.valor}% de desconto`;
const cupCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30);
const cupUses = code => db.subs.filter(s => s.coupon?.code === code && !['erro', 'abandonada'].includes(s.status)).length;
// Protótipo: confere o cupom com as mesmas regras do servidor (functions/_lib/cupons.js)
function cupLocal(raw, kind) {
  const code = cupCode(raw), c = (db.cfg.cupons || []).find(x => cupCode(x.code) === code);
  if (!code) throw new Error('Digite o código do cupom.');
  if (!c || c.ativo === false) throw new Error('Cupom não encontrado.');
  if (c.validade && iso(today()) > c.validade) throw new Error('Este cupom expirou.');
  if (c.alcance && c.alcance !== 'todos' && c.alcance !== kind) throw new Error(kind === 'avulsa' ? 'Este cupom vale só para assinaturas.' : 'Este cupom vale só para a caixa avulsa.');
  if (+c.limite > 0 && cupUses(code) >= +c.limite) throw new Error('Este cupom já atingiu o limite de usos.');
  return { code, tipo: c.tipo === 'valor' ? 'valor' : 'pct', valor: +c.valor || 0, aplica: c.aplica === 'todas' ? 'todas' : 'primeira' };
}
const maxDisc = () => Math.max(0, ...Object.values(F()).map(f => +f.disc || 0));
const stepOf = f => ({ semanal: 7, quinzenal: 14, mensal: 28 }[f] || 7);

// entregas de uma assinatura numa data
function firstDate(s) { let d = parse(s.start); while (d.getDay() !== +s.day) d = addD(d, 1); return d; }
function occurs(s, d) {
  if (isBox(s)) return s.status === 'ativa' && iso(d) === s.date;
  if (s.status === 'cancelada' && s.pauseFrom && iso(d) >= s.pauseFrom) return false;
  if (!['ativa', 'pausada', 'cancelada'].includes(s.status) || !s.start) return false;
  if (s.status === 'pausada' && s.pauseFrom && iso(d) >= s.pauseFrom) return false;
  if (d.getDay() !== +s.day) return false;
  const f = firstDate(s); if (d < f) return false;
  const diff = Math.round((d - f) / 864e5);
  return diff % stepOf(s.freq) === 0;
}
function ordersBetween(a, b) {
  const out = [], t = today();
  for (let d = new Date(a); d <= b; d = addD(d, 1)) {
    const k = iso(d);
    db.subs.forEach(s => {
      if (!occurs(s, d)) return;
      const id = s.id + '|' + k;
      const st = (s.skips || []).includes(k) ? 'pulado' : db.ost[id] || (d < t ? 'entregue' : 'agendado');
      out.push({ id, s, date: new Date(d), k, st });
    });
  }
  return out;
}
const nextDeliveries = (s, n = 4) => {
  const out = []; let d = today();
  for (let i = 0; i < 120 && out.length < n; i++, d = addD(d, 1)) if (occurs(s, d)) out.push(new Date(d));
  return out;
};
function firstAvailable(day) {
  let d = addD(today(), db.cfg.lead); while (d.getDay() !== +day) d = addD(d, 1); return d;
}

/* ---------------- WhatsApp ---------------- */
function fill(txt, s, date) {
  const nd = date || nextDeliveries(s, 1)[0] || firstAvailable(s.day);
  return txt.replace(/\{(\w+)\}/g, (m, k) => ({
    nome: s.name.split(' ')[0], plano: P()[s.plan].name, frequencia: FQ(s.freq).label.toLowerCase(),
    data: fmtL(nd), endereco: `${s.addr} (${s.bairro})`, valor: brl(subVal(s)) + (isBox(s) ? '' : '/mês'), link: s.payUrl || db.cfg.payLink || '', conta: s.token ? `${location.origin}/?conta=${s.token}` : ''
  }[k] ?? m));
}
function waLink(phone, msg) {
  let p = digits(phone); if (p && !p.startsWith('55')) p = '55' + p;
  return `https://wa.me/${p}?text=${encodeURIComponent(msg)}`;
}
function openZap(s, date, only) {
  const list = db.cfg.tpl.filter(t => !only || only.includes(t.id));
  modal(`<button class="btn sm ghost x" data-close>Fechar</button><h3>WhatsApp para ${esc(s.name)}</h3>
    <p class="note">${esc(s.phone)} · Escolha a mensagem e toque em abrir. O WhatsApp abre com o texto pronto.</p>
    <div class="zl">${list.map(t => { const m = fill(t.txt, s, date); return `<div class="m"><h4>${esc(t.nome)}<a class="btn sm zap" target="_blank" rel="noopener" href="${esc(waLink(s.phone, m))}" data-sent="${esc(s.id + '|' + t.id)}">${ICON.zap.replace('<svg', '<svg width="16" height="16"')}Abrir</a></h4><div class="bubble">${esc(m)}</div></div>`; }).join('')}</div>`);
}

/* ---------------- utilidades de UI ---------------- */
function modal(html) { $('#modalIn').innerHTML = html; $('#modal').classList.add('on'); $('#modalIn').querySelector('button,a,input')?.focus(); }
function closeModal() { $('#modal').classList.remove('on'); }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }
async function copy(txt) { try { await navigator.clipboard.writeText(txt); toast('Copiado'); } catch (e) { modal(`<button class="btn sm ghost x" data-close>Fechar</button><h3>Copie o texto</h3><textarea style="min-height:260px">${esc(txt)}</textarea>`); } }
document.addEventListener('click', e => {
  const s = e.target.closest('[data-sent]'); if (s) { db.sent[s.dataset.sent] = Date.now(); save(); }
  const cp = e.target.closest('[data-copy]'); if (cp) { e.preventDefault(); copy(cp.dataset.copy); }
  const g = e.target.closest('[data-go]'); if (g) { if (route() !== 'inicio') location.hash = 'inicio'; setTimeout(() => document.getElementById(g.dataset.go)?.scrollIntoView(), 30); }
});
const tag = (st) => `<span class="tag s-${cls(st)}">${esc(st)}</span>`;
const ptag = p => `<span class="tag t-${CL[p]}">${esc(short(p))}</span>`;

/* ---------------- site ---------------- */
let siteFreq = 'semanal';
function renderSite() {
  $('#freqSite').innerHTML = Object.entries(F()).map(([k, f]) => `<button type="button" data-f="${k}" class="${k === siteFreq ? 'on' : ''}">${esc(f.label)}${f.disc ? `<em>-${f.disc}%</em>` : ''}</button>`).join('');
  const LEAF = { morango: 'leaf_pachira', pitaya: 'leaf_calathea', framboesa: 'leaf_calathea2' };
  $('#plansSite').innerHTML = PK().map((k, i) => {
    const p = P()[k], f = F()[siteFreq];
    return `<article class="plan p-${k} reveal" style="--d:${0.08 * i}s">${k === 'framboesa' ? '<span class="top-badge"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z"/></svg>O mais completo</span>' : ''}
      <div class="vis"><img class="lf" src="img/${LEAF[k] || 'leaf_calathea'}.webp" alt="">${FOTO(k)}</div>
      <div class="body"><span class="tier">${esc(p.tier)}</span><h3>${esc(p.name)}</h3><p class="desc">${esc(p.desc)}</p>
      <div class="price" data-v="${monthly(k, siteFreq)}">${brl(monthly(k, siteFreq))}<small> /mês</small></div><span class="per">${f.perMonth} entrega${f.perMonth > 1 ? 's' : ''} por mês · ${brl(perDelivery(k, siteFreq))} cada</span>
      <hr><ul class="ticks">${p.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
      <a class="btn" href="#assinar" data-plan="${k}">Assinar ${esc(short(k))}</a></div></article>`;
  }).join('');
  $$('#tryBox, .ctas .try').forEach(x => x.hidden = AV().ativo === false);
  reveal();
  $('#zone').innerHTML = db.cfg.bairros.map(b => `<span>${esc(b)}</span>`).join('');
  $('#daysSite').innerHTML = db.cfg.days.map(d => `<span>${DOW[d]}</span>`).join('');
}
$('#freqSite').addEventListener('click', e => {
  const b = e.target.closest('[data-f]'); if (!b) return;
  const old = $$('#plansSite .price').map(x => +x.dataset.v);
  siteFreq = b.dataset.f; renderSite();
  $$('#plansSite .price').forEach((x, i) => countUp(x, old[i] || 0, +x.dataset.v));
  $$('#plansSite .plan').forEach(x => x.classList.add('seen'));
});
/* animações: entrada ao rolar, contagem de preço, inclinação dos cards e parallax */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rio = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('seen'); rio.unobserve(en.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;
function reveal() { $$('.reveal:not(.seen)').forEach(el => rio ? rio.observe(el) : el.classList.add('seen')); }
function countUp(el, from, to) {
  if (still || from === to) return;
  const t0 = performance.now(), dur = 650, small = el.querySelector('small').outerHTML;
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3; el.innerHTML = brl(from + (to - from) * e) + small; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
$('#plansSite').addEventListener('pointermove', e => {
  const c = e.target.closest('.plan'); if (!c || still || e.pointerType !== 'mouse') return;
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  c.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-6px)`;
});
$('#plansSite').addEventListener('pointerout', e => { const c = e.target.closest('.plan'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
addEventListener('scroll', () => {
  const im = document.getElementById('parallax'); if (!im || still) return;
  const r = im.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  im.style.transform = `translateY(${((r.top + r.height / 2) / innerHeight - 0.5) * -60 - 30}px)`;
}, { passive: true });
$('#plansSite').addEventListener('click', e => { const a = e.target.closest('[data-plan]'); if (a) { co.plan = a.dataset.plan; co.freq = siteFreq; } });

/* ---------------- assinatura (checkout) ---------------- */
const co = { plan: 'morango', freq: 'semanal', mode: 'sub', date: '', cupom: null, cupIn: '' };
// Datas disponíveis para a caixa avulsa: a partir do prazo de preparo, nos dias de entrega, até 45 dias
function boxDates(n = 10) {
  const out = []; let d = addD(today(), db.cfg.lead), end = addD(today(), 45);
  while (out.length < n && d <= end) { if (db.cfg.days.includes(d.getDay())) out.push(d); d = addD(d, 1); }
  return out;
}
function renderCo() {
  $('#coOk').hidden = true; $('#coForm').hidden = false;
  if (route() === 'caixa' && AV().ativo === false) { location.hash = 'assinar'; return; }
  const mode = route() === 'caixa' ? 'avulsa' : 'sub';
  if (mode !== co.mode) { co.mode = mode; co.cupom = null; }
  const box = co.mode === 'avulsa';
  $('#v-assinar').classList.toggle('box-mode', box);
  $('#coIntro').hidden = !box; $('#coIntro').textContent = 'Caixa de teste · compra única, sem assinatura';
  $('#coTitle').textContent = box ? 'Monte sua caixa de teste' : 'Monte sua assinatura';
  $('#coStep2').textContent = box ? 'Data da entrega' : 'Frequência e dia';
  $('#coStep4').textContent = box ? 'Pagamento único' : 'Pagamento recorrente';
  $('#pixT').textContent = box ? 'Pix' : 'Pix Automático'; $('#pixS').textContent = box ? 'QR Code, pagamento na hora' : 'Débito autorizado uma vez';
  $('#cardS').textContent = box ? 'Cobrança única' : 'Cobrança automática';
  const ds = boxDates();
  if (!ds.some(d => iso(d) === co.date)) co.date = ds[0] ? iso(ds[0]) : '';
  $('#coDates').innerHTML = ds.map(d => `<label><input type="radio" name="bdate" value="${iso(d)}" ${iso(d) === co.date ? 'checked' : ''}><small>${esc(DOW[d.getDay()].slice(0, 3))}</small><strong>${d.getDate()}</strong><small>${esc(d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''))}</small></label>`).join('') || '<p class="mute">Sem datas disponíveis no momento.</p>';
  $('#coPlan').innerHTML = PK().map(k => `<label class="p${CL[k]}"><input type="radio" name="plan" value="${k}" ${co.plan === k ? 'checked' : ''}><span><strong>${esc(P()[k].name)}</strong><small>${esc(P()[k].tier)} · ${box ? `${brl(boxPrice(k))} a caixa` : `a partir de ${brl(perDelivery(k, 'semanal'))}/entrega`}</small></span></label>`).join('');
  $('#coFreq').innerHTML = Object.entries(F()).map(([k, f]) => `<label><input type="radio" name="freq" value="${k}" ${co.freq === k ? 'checked' : ''}><span><strong>${esc(f.label)}</strong><small>${f.perMonth}x por mês${f.disc ? ` · ${f.disc}% off` : ''}</small></span></label>`).join('');
  const cur = $('#coDay').value;
  $('#coDay').innerHTML = db.cfg.days.map(d => `<option value="${d}">${DOW[d]}</option>`).join('');
  if (cur && db.cfg.days.includes(+cur)) $('#coDay').value = cur;
  const cb = $('#coBairro').value;
  $('#coBairro').innerHTML = db.cfg.bairros.map(b => `<option>${esc(b)}</option>`).join('') + '<option>Outro</option>';
  if (cb) $('#coBairro').value = cb;
  sumCo();
}
function cupBlock() {
  return co.cupom
    ? `<div class="cup on"><span><b>${esc(co.cupom.code)}</b> · ${esc(cupLabel(co.cupom))}${co.mode === 'sub' ? (co.cupom.aplica === 'todas' ? ' em todas as cobranças' : ' na 1ª cobrança') : ''}</span><button type="button" class="link" id="coCupX">Remover</button></div>`
    : `<div class="cup"><input id="coCup" placeholder="Cupom de desconto" value="${esc(co.cupIn)}" autocomplete="off" aria-label="Cupom de desconto"><button type="button" class="btn sm ghost" id="coCupBtn">Aplicar</button></div>`;
}
function sumCo() {
  const p = P()[co.plan], box = co.mode === 'avulsa';
  const head = `<div style="position:relative;min-height:120px">${FOTO(co.plan).replace('class="art"', 'class="art" style="width:110px;height:110px;object-fit:contain;right:-4px;top:-6px;position:absolute;filter:drop-shadow(0 10px 12px #0002)"')}
    <span class="tag t-${CL[co.plan]}">${esc(p.tier)}</span><h3 style="margin-top:10px;max-width:60%">${esc(p.name)}</h3></div>`;
  if (box) {
    const full = boxPrice(co.plan), tot = cupOff(full, co.cupom), sub = perDelivery(co.plan, 'semanal');
    $('#coSum').innerHTML = `${head}
    <div class="row"><span>Tipo</span><b>Caixa avulsa</b></div>
    <div class="row"><span>Entrega</span><b>${co.date ? esc(fmtL(parse(co.date))) : 'Escolha a data'}</b></div>
    <div class="row"><span>Valor da caixa</span><b>${brl(full)}</b></div>
    ${co.cupom ? `<div class="row disc"><span>Cupom ${esc(co.cupom.code)}</span><b>- ${brl(full - tot)}</b></div>` : ''}
    ${cupBlock()}
    <p style="margin:18px 0 4px" class="mute">Total, pagamento único</p><div class="tot">${brl(tot)}</div>
    <button class="btn red" style="width:100%;margin-top:20px" type="submit">Pagar e agendar a caixa</button>
    ${sub < tot ? `<div class="save-note">Gostou? Na assinatura semanal cada caixa sai por <b>${brl(sub)}</b>. <a href="#assinar" data-sub-plan="${co.plan}">Ver assinatura</a></div>` : ''}
    <p class="note" style="margin-top:12px">Sem assinatura e sem cobrança recorrente.</p>`;
    return;
  }
  const f = F()[co.freq], first = firstAvailable($('#coDay').value || db.cfg.days[0]);
  const full = monthly(co.plan, co.freq), tot = cupOff(full, co.cupom);
  const once = co.cupom && co.cupom.aplica !== 'todas';
  $('#coSum').innerHTML = `${head}
    <div class="row"><span>Frequência</span><b>${esc(f.label)}</b></div>
    <div class="row"><span>Valor por entrega</span><b>${brl(perDelivery(co.plan, co.freq))}</b></div>
    <div class="row"><span>Entregas por mês</span><b>${f.perMonth}</b></div>
    <div class="row"><span>Primeira entrega</span><b>${esc(fmt(first))}</b></div>
    ${co.cupom ? `<div class="row disc"><span>Cupom ${esc(co.cupom.code)}</span><b>- ${brl(full - tot)}${once ? ' na 1ª' : '/mês'}</b></div>` : ''}
    ${cupBlock()}
    <p style="margin:18px 0 4px" class="mute">${once ? 'Primeira cobrança' : 'Total mensal'}</p><div class="tot">${co.cupom ? `<s class="was">${brl(full)}</s>` : ''}${brl(tot)}</div>
    ${once ? `<p class="mute" style="margin:6px 0 0">Depois, ${brl(full)}/mês.</p>` : ''}
    <button class="btn red" style="width:100%;margin-top:20px" type="submit">Confirmar assinatura</button>
    <p class="note" style="margin-top:12px">Sem fidelidade. Pause, pule ou cancele quando quiser.</p>`;
}
async function applyCup() {
  const raw = $('#coCup')?.value || ''; co.cupIn = raw;
  const kind = co.mode === 'avulsa' ? 'avulsa' : 'assinatura', btn = $('#coCupBtn');
  if (!cupCode(raw)) { toast('Digite o código do cupom'); return; }
  try {
    if (btn) { btn.disabled = true; btn.textContent = '...'; }
    co.cupom = LIVE ? (await api(`/api/cupom?c=${encodeURIComponent(cupCode(raw))}&tipo=${kind}`)).cupom : cupLocal(raw, kind);
    co.cupIn = ''; toast('Cupom aplicado');
  } catch (e) { toast(e.message); }
  sumCo();
}
$('#coSum').addEventListener('click', e => {
  if (e.target.closest('#coCupBtn')) { e.preventDefault(); applyCup(); }
  if (e.target.closest('#coCupX')) { e.preventDefault(); co.cupom = null; sumCo(); }
  const a = e.target.closest('[data-sub-plan]'); if (a) co.plan = a.dataset.subPlan;
});
$('#coSum').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'coCup') { e.preventDefault(); applyCup(); } });
$('#coSum').addEventListener('input', e => { if (e.target.id === 'coCup') co.cupIn = e.target.value; });
$('#coForm').addEventListener('change', e => {
  if (e.target.name === 'plan') co.plan = e.target.value;
  if (e.target.name === 'freq') co.freq = e.target.value;
  if (e.target.name === 'bdate') co.date = e.target.value;
  // Só redesenha o resumo quando muda algo que aparece nele. Redesenhar ao sair de um campo de texto
  // trocava o botão de confirmar no meio do clique, e o clique se perdia.
  if (['plan', 'freq', 'bdate'].includes(e.target.name) || e.target.id === 'coDay') sumCo();
});
$('#coForm').addEventListener('submit', e => {
  e.preventDefault();
  const need = [['#coName', 'nome'], ['#coPhone', 'WhatsApp'], ['#coAddr', 'endereço']].filter(([s]) => !$(s).value.trim());
  if (digits($('#coPhone').value).length < 10 && !need.find(n => n[1] === 'WhatsApp')) need.push(['#coPhone', 'WhatsApp com DDD']);
  if (need.length) { toast('Preencha: ' + need.map(n => n[1]).join(', ')); $(need[0][0]).focus(); return; }
  const btn = $('#coSum button[type=submit]'), box = co.mode === 'avulsa', btnTxt = btn.textContent;
  if (box && !co.date) { toast('Escolha a data da entrega'); return; }
  if (LIVE) {
    const cpf = digits($('#coCpf').value);
    if (cpf.length !== 11 && cpf.length !== 14) { toast('Informe um CPF válido'); $('#coCpf').focus(); return; }
    btn.disabled = true; btn.textContent = 'Abrindo pagamento seguro...';
    api(box ? '/api/caixa' : '/api/assinar', { method: 'POST', body: {
      name: $('#coName').value.trim(), phone: $('#coPhone').value, email: $('#coEmail').value.trim(), cpf, addr: $('#coAddr').value.trim(),
      bairro: $('#coBairro').value, obs: $('#coObs').value.trim(), plan: co.plan,
      ...(box ? { date: co.date } : { freq: co.freq, day: +$('#coDay').value }), cupom: co.cupom?.code || '',
      pay: document.querySelector('input[name=pay]:checked').value, site: $('#coSite')?.value || ''
    } }).then(j => {
      try { localStorage.setItem('frutalis.conta', j.token); } catch (e) { }
      location.href = j.url;
    }).catch(err => { toast(err.message); modal(`<button class="btn sm ghost x" data-close>Fechar</button><h3>Não foi possível concluir</h3><p>${esc(err.message)}</p><p class="note">Se preferir, fale com a gente no WhatsApp.</p><a class="btn zap" target="_blank" rel="noopener" href="${esc(waLink(db.cfg.zap, 'Olá, Frutalis! Tive um problema para assinar pelo site.'))}">Falar no WhatsApp</a>`); btn.disabled = false; btn.textContent = btnTxt; });
    return;
  }
  btn.disabled = true; btn.textContent = 'Processando pagamento...';
  setTimeout(() => {
    btn.disabled = false; btn.textContent = btnTxt;
    const s = {
      id: uid(), name: $('#coName').value.trim(), phone: digits($('#coPhone').value), email: $('#coEmail').value.trim(),
      addr: $('#coAddr').value.trim(), bairro: $('#coBairro').value, plan: co.plan, freq: co.freq, day: +$('#coDay').value,
      start: iso(addD(today(), db.cfg.lead)), status: 'ativa', pauseFrom: null, payStatus: 'em dia',
      pay: document.querySelector('input[name=pay]:checked').value, obs: $('#coObs').value.trim(), skips: [], created: iso(today())
    };
    if (box) Object.assign(s, { kind: 'avulsa', freq: 'avulsa', date: co.date, start: co.date, day: parse(co.date).getDay(), payStatus: 'pago' });
    const full = box ? boxPrice(s.plan) : monthly(s.plan, s.freq);
    s.value = cupOff(full, co.cupom);
    if (co.cupom) s.coupon = { ...co.cupom, ...(box ? { aplica: 'todas' } : {}), full, off: s.value };
    db.subs.unshift(s); save(); co.cupom = null;
    const first = box ? parse(s.date) : nextDeliveries(s, 1)[0];
    const msg = box ? `Olá, Frutalis! Acabei de pedir uma caixa de teste ${P()[s.plan].name} para ${fmtL(first)}. Nome: ${s.name}.` : `Olá, Frutalis! Acabei de assinar o ${P()[s.plan].name} (${FQ(s.freq).label.toLowerCase()}). Primeira entrega: ${fmtL(first)}. Nome: ${s.name}.`;
    $('#coForm').hidden = true; $('#coForm').reset();
    $('#coOk').hidden = false;
    $('#coOk').innerHTML = `<div class="big"><svg width="44" height="44" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10" stroke="#0d3518" stroke-width="3" fill="none"/></svg></div>
      <h2>${box ? 'Caixa confirmada!' : 'Assinatura confirmada!'}</h2><p class="lead" style="margin:0 auto 24px">${esc(s.name.split(' ')[0])}, ${box ? `sua caixa ${esc(P()[s.plan].name)} chega ${esc(fmtL(first))}.` : `sua primeira entrega do ${esc(P()[s.plan].name)} chega ${esc(fmtL(first))}.`}</p>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><a class="btn zap" target="_blank" rel="noopener" href="${esc(waLink(db.cfg.zap, msg))}">Avisar a Frutalis no WhatsApp</a><a class="btn ghost" href="${box ? '#assinar' : '#minha-assinatura'}">${box ? 'Conhecer a assinatura' : 'Ver minha assinatura'}</a></div>`;
    $('#acPhone').value = s.phone;
    scrollTo(0, 0);
  }, 900);
});

/* ---------------- área do assinante ---------------- */
const conta = { t: null, data: null, err: null, loading: false };
function contaToken() { if (!conta.t) try { conta.t = localStorage.getItem('frutalis.conta'); } catch (e) { } return conta.t; }
async function loadConta() {
  if (!contaToken() || conta.loading) return;
  conta.loading = true;
  try { conta.data = await api('/api/conta?t=' + encodeURIComponent(conta.t)); conta.err = null; }
  catch (e) { conta.err = e.message; conta.data = null; if (e.status === 404) { try { localStorage.removeItem('frutalis.conta'); } catch (x) { } conta.t = null; } }
  conta.loading = false;
  if (route() === 'minha-assinatura') renderConta();
}
// Área do cliente para a caixa avulsa: uma entrega só, sem pular/pausar
function boxConta(s, pays) {
  const plan = P()[s.plan] || { name: s.plan }, first = s.name.split(' ')[0], d = s.date ? parse(s.date) : null;
  const st = { pendente: ['Aguardando pagamento', 'pendente'], ativa: [d && iso(d) < iso(today()) ? 'Entregue' : 'Entrega agendada', 'ativa'], cancelada: ['Cancelada', 'cancelada'], erro: ['Com problema no pagamento', 'cancelada'], abandonada: ['Pagamento não concluído', 'cancelada'] }[s.status] || [s.status, 'pendente'];
  const PST = { PENDING: 'Aguardando', RECEIVED: 'Pago', CONFIRMED: 'Pago', OVERDUE: 'Vencido', REFUNDED: 'Estornado', RECEIVED_IN_CASH: 'Pago' };
  return `<div class="box"><div class="head" style="margin:0"><div><span class="tag s-avulsa">Caixa de teste</span><h3 style="margin-top:8px">${esc(plan.name)}</h3><p class="mute" style="margin:0">${d ? esc(fmtL(d)) : ''} · ${brl(s.value || boxPrice(s.plan))} · ${s.pay === 'cartao' ? 'Cartão de crédito' : 'Pix'}</p></div><span class="tag s-${cls(st[1])}">${esc(st[0])}</span></div>
    ${s.status === 'pendente' && s.payUrl ? `<p style="margin:16px 0 0"><a class="btn red" href="${esc(s.payUrl)}" target="_blank" rel="noopener">Concluir pagamento</a></p><p class="note" style="margin-top:12px">Assim que o pagamento for confirmado, sua caixa fica agendada para ${d ? esc(fmtL(d)) : 'a data escolhida'}.</p>` : ''}
    ${s.status === 'ativa' ? `<p style="margin:14px 0 0">Entrega em <b>${esc(s.addr)}</b>${s.bairro ? `, ${esc(s.bairro)}` : ''}.</p>` : ''}</div>
    ${pays?.length ? `<div class="box"><h3>Pagamento</h3>${pays.map(p => `<div class="row" style="display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px dashed var(--line)"><span>${esc(p.dueDate ? fmt(parse(p.dueDate)) : '')} · ${brl(p.value)}</span><b>${esc(PST[p.status] || p.status)}</b></div>`).join('')}</div>` : ''}
    <div class="box trybox" style="margin-top:0"><div class="tb-txt" style="grid-column:1/3"><span class="kicker">Gostou?</span><h3>Receba toda semana pagando menos</h3><p>Na assinatura semanal o ${esc(plan.name)} sai por ${brl(perDelivery(s.plan, 'semanal'))} a entrega, sem fidelidade.</p></div><a class="btn red" href="#assinar" data-sub-plan="${esc(s.plan)}">Ver assinatura</a></div>
    <div class="box"><h3>Precisa mudar algo?</h3><p class="mute">Fale com a gente pelo WhatsApp e ajustamos na hora.</p><a class="btn ghost" target="_blank" rel="noopener" href="${esc(waLink(db.cfg.zap, `Olá, Frutalis! Sou ${first} e quero falar sobre minha caixa de teste.`))}">Falar no WhatsApp</a></div>`;
}
document.addEventListener('click', e => { const a = e.target.closest('#acOut [data-sub-plan]'); if (a) co.plan = a.dataset.subPlan; });
function renderContaLive() {
  const out = $('#acOut'), f = $('#acForm'), lead = document.querySelector('#v-conta .lead');
  f.style.display = 'none';
  const ask = msg => waLink(db.cfg.zap, msg);
  if (!contaToken()) {
    lead.textContent = 'Use o link pessoal que enviamos no seu WhatsApp para ver e ajustar sua assinatura.';
    out.innerHTML = `<div class="box"><p>Não está com o link? Peça para a gente:</p><a class="btn zap" target="_blank" rel="noopener" href="${esc(ask('Olá, Frutalis! Pode me enviar o link da minha assinatura?'))}">Pedir meu link no WhatsApp</a></div>`;
    return;
  }
  if (!conta.data) { out.innerHTML = conta.err ? `<p class="box">${esc(conta.err)}</p>` : '<p class="box mute">Carregando sua assinatura...</p>'; loadConta(); return; }
  const s = conta.data.sub, pays = conta.data.payments || [];
  if (conta.data.cfg) db.cfg = { ...db.cfg, ...conta.data.cfg };
  const plan = P()[s.plan] || { name: s.plan }, fr = FQ(s.freq) || { label: s.freq };
  lead.textContent = `Olá, ${s.name.split(' ')[0]}! Aqui você acompanha entregas e pagamentos.`;
  if (isBox(s)) { out.innerHTML = boxConta(s, pays); out.onclick = null; return; }
  const nx = nextDeliveries(s, 4), first = s.name.split(' ')[0];
  const stTxt = { pendente: 'Aguardando o primeiro pagamento', ativa: 'Ativa', pausada: 'Pausada', cancelada: 'Cancelada', erro: 'Com problema no pagamento', abandonada: 'Pagamento não concluído' }[s.status] || s.status;
  const PST = { PENDING: 'Aguardando', RECEIVED: 'Pago', CONFIRMED: 'Pago', OVERDUE: 'Vencido', REFUNDED: 'Estornado', RECEIVED_IN_CASH: 'Pago' };
  out.innerHTML = `<div class="box"><div class="head" style="margin:0"><div><h3>${esc(plan.name)}</h3><p class="mute" style="margin:0">${esc(fr.label)} · ${DOW[s.day]} · ${brl(s.value)}/mês · ${s.pay === 'cartao' ? 'Cartão de crédito' : 'Pix Automático'}</p></div><span class="tag s-${cls(s.status)}">${esc(stTxt)}</span></div>
    ${s.payUrl ? `<p style="margin:16px 0 0"><a class="btn red" href="${esc(s.payUrl)}" target="_blank" rel="noopener">${s.status === 'pendente' ? 'Concluir pagamento' : 'Pagar agora'}</a></p>` : ''}
    ${s.status === 'pendente' ? '<p class="note" style="margin-top:12px">Assim que o Asaas confirmar o pagamento, sua assinatura é ativada e a primeira entrega é agendada. Pode levar alguns minutos.</p>' : ''}</div>
    ${s.status === 'ativa' || s.status === 'pausada' ? `<div class="box"><h3>Próximas entregas</h3>${nx.length ? nx.map(d => { const k = iso(d), sk = s.skips.includes(k), lock = k <= iso(today()); return `<div class="day-list"><div class="o"><div><b>${esc(fmtL(d))}</b>${sk ? ' <small class="mute">(pulada)</small>' : ''}<br><small>${esc(s.addr)}</small></div>${lock ? '' : `<button class="btn sm ${sk ? '' : 'ghost'}" data-skip="${k}">${sk ? 'Desfazer' : 'Pular'}</button>`}</div></div>`; }).join('') : '<p class="mute">Nenhuma entrega agendada.</p>'}</div>` : ''}
    ${pays.length ? `<div class="box"><h3>Pagamentos</h3>${pays.map(p => `<div class="row" style="display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px dashed var(--line)"><span>${esc(p.dueDate ? fmt(parse(p.dueDate)) : '')} · ${brl(p.value)}</span><b>${esc(PST[p.status] || p.status)}</b></div>`).join('')}</div>` : ''}
    <div class="box"><h3>Precisa mudar algo?</h3><p class="mute">Fale com a gente pelo WhatsApp e ajustamos na hora.</p><div style="display:flex;gap:10px;flex-wrap:wrap">
      ${s.status === 'ativa' ? `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(ask(`Olá, Frutalis! Sou ${first} e quero pausar minha assinatura do ${plan.name}.`))}">Pausar</a>` : ''}
      ${s.status === 'pausada' ? `<a class="btn" target="_blank" rel="noopener" href="${esc(ask(`Olá, Frutalis! Sou ${first} e quero retomar minha assinatura do ${plan.name}.`))}">Retomar</a>` : ''}
      ${PK().filter(k => k !== s.plan).map(k => `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(ask(`Olá, Frutalis! Sou ${first} e quero trocar meu ${plan.name} pelo ${P()[k].name}.`))}">Trocar para ${esc(short(k))}</a>`).join('')}
      <a class="btn ghost" target="_blank" rel="noopener" href="${esc(ask(`Olá, Frutalis! Sou ${first} e quero falar sobre minha assinatura.`))}">Outro assunto</a></div></div>`;
  out.onclick = async e => {
    const sk = e.target.closest('[data-skip]'); if (!sk) return;
    sk.disabled = true;
    try { const j = await api('/api/conta', { method: 'POST', body: { t: conta.t, action: 'skip', date: sk.dataset.skip } }); conta.data.sub = j.sub; renderConta(); toast(j.sub.skips.includes(sk.dataset.skip) ? 'Entrega pulada' : 'Entrega mantida'); }
    catch (err) { toast(err.message); sk.disabled = false; }
  };
}
function renderConta() {
  if (LIVE) return renderContaLive();
  const ph = digits($('#acPhone').value); const out = $('#acOut');
  if (!ph) { out.innerHTML = ''; return; }
  const s = db.subs.find(x => digits(x.phone).endsWith(ph.slice(-8)));
  if (!s) { out.innerHTML = '<p class="box">Não encontramos uma assinatura com esse número.</p>'; return; }
  if (isBox(s)) { out.innerHTML = boxConta(s, []); out.onclick = null; return; }
  const nx = nextDeliveries(s, 4);
  out.innerHTML = `<div class="box"><div class="head" style="margin:0"><div><h3>${esc(P()[s.plan].name)}</h3><p class="mute" style="margin:0">${esc(FQ(s.freq).label)} · ${DOW[s.day]} · ${brl(monthly(s.plan, s.freq))}/mês</p></div>${tag(s.status)}</div></div>
    <div class="box"><h3>Próximas entregas</h3>${nx.length ? nx.map(d => { const k = iso(d), sk = s.skips.includes(k); return `<div class="day-list"><div class="o"><div><b>${esc(fmtL(d))}</b><br><small>${esc(s.addr)}</small></div><button class="btn sm ${sk ? '' : 'ghost'}" data-skip="${k}">${sk ? 'Desfazer' : 'Pular'}</button></div></div>`; }).join('') : '<p class="mute">Nenhuma entrega agendada.</p>'}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">${s.status === 'ativa' ? '<button class="btn ghost" data-act="pausar">Pausar assinatura</button>' : '<button class="btn" data-act="retomar">Retomar assinatura</button>'}
    ${PK().filter(k => k !== s.plan).map(k => `<button class="btn ghost" data-act="trocar" data-to="${k}">Trocar para ${esc(short(k))}</button>`).join('')}</div>`;
  out.onclick = e => {
    const sk = e.target.closest('[data-skip]'), a = e.target.closest('[data-act]');
    if (sk) { const k = sk.dataset.skip; s.skips = s.skips.includes(k) ? s.skips.filter(x => x !== k) : [...s.skips, k]; }
    if (a) act(s, a.dataset.act, a.dataset.to);
    if (sk || a) { save(); renderConta(); }
  };
}
function act(s, a, to) {
  if (a === 'pausar') { s.status = 'pausada'; s.pauseFrom = iso(today()); }
  if (a === 'cancelar') { s.status = 'cancelada'; s.pauseFrom = iso(today()); }
  if (a === 'retomar') { s.status = 'ativa'; s.pauseFrom = null; if (s.start < iso(today())) s.start = iso(addD(today(), db.cfg.lead)); }
  if (a === 'trocar' && P()[to]) s.plan = to;
  if (a === 'pago') s.payStatus = 'em dia';
  if (a === 'ativar') { s.status = 'ativa'; s.payStatus = 'em dia'; }
}
$('#acForm').addEventListener('submit', e => { e.preventDefault(); renderConta(); });

/* ---------------- painel ---------------- */
const ADM = [['painel', 'Visão geral', 'home'], ['pedidos', 'Pedidos', 'box'], ['calendario', 'Calendário', 'cal'], ['assinantes', 'Assinantes', 'users'], ['mensagens', 'Mensagens', 'msg'], ['config', 'Configurações', 'cog']];
const ui = { pf: 'proximo', ps: '', pq: '', cm: null, cd: null, aq: '', as: '', mt: 'lembrete', ma: 'amanha', pd: '' };
let adminErr = null, adminLoading = false;
function renderAdmin(r) {
  const mn = $('#main'); mn.onclick = mn.oninput = null;
  const foot = LIVE ? `<div class="foot">${esc(sync.me || '')}<br><span id="savedTag">Salvo</span> · <a href="/cdn-cgi/access/logout">Sair</a></div>` : '<div class="foot">Protótipo: os dados ficam salvos neste navegador.</div>';
  $('#side').innerHTML = ADM.map(([k, l, i]) => `<a href="#${k}" class="${k === r ? 'on' : ''}">${ICON[i]}${l}</a>`).join('') + foot;
  if (LIVE && !sync.ready) {
    if (adminErr) { mn.innerHTML = `<div class="box" style="max-width:520px"><h2>Painel Frutalis</h2><p class="mute">${esc(adminErr)}</p><a class="btn" href="/admin/">Entrar com meu e-mail</a></div>`; return; }
    mn.innerHTML = '<p class="mute">Carregando o painel...</p>';
    if (!adminLoading) { adminLoading = true; sync.load().then(() => { adminErr = null; }).catch(e => { adminErr = !e.status || e.status === 401 || e.status === 403 ? 'Entre com o e-mail autorizado para acessar o painel.' : e.message; }).finally(() => { adminLoading = false; if (ADM.some(a => a[0] === route())) renderAdmin(route()); }); }
    return;
  }
  ({ painel: vPainel, pedidos: vPedidos, calendario: vCal, assinantes: vSubs, mensagens: vMsg, config: vCfg })[r]();
}
const active = () => db.subs.filter(s => s.status === 'ativa' && !isBox(s));
const nextDay = () => { let d = today(); for (let i = 0; i < 14; i++, d = addD(d, 1)) if (ordersBetween(d, d).some(o => o.st !== 'pulado')) return d; return today(); };

function vPainel() {
  const t = today(), a = active(), mrr = a.reduce((x, s) => x + monthly(s.plan, s.freq), 0);
  const wk = ordersBetween(t, addD(t, 6)).filter(o => o.st !== 'pulado');
  const late = db.subs.filter(s => s.payStatus === 'atrasado' && s.status !== 'cancelada');
  const nd = nextDay(), prod = ordersBetween(nd, nd).filter(o => o.st !== 'pulado');
  const days = Array.from({ length: 14 }, (_, i) => addD(t, i)).map(d => { const o = ordersBetween(d, d).filter(x => x.st !== 'pulado'); const c = PK().map(k => o.filter(x => x.s.plan === k).length); return { d, c, n: o.length }; });
  const max = Math.max(1, ...days.map(x => x.n));
  $('#main').innerHTML = `<div class="head"><div><h2>Bom dia, Frutalis</h2><p class="mute" style="margin:0">${esc(fmtL(t))}</p></div><a class="btn" href="#assinantes" data-new>Nova assinatura</a></div>
  <div class="kpis">
    <div class="kpi"><span>Assinantes ativos</span><strong>${a.length}</strong><small>${split(a)}</small></div>
    <div class="kpi"><span>Receita recorrente mensal</span><strong>${brl(mrr)}</strong><small>Ticket médio ${brl(a.length ? mrr / a.length : 0)}</small></div>
    <div class="kpi"><span>Entregas nos próximos 7 dias</span><strong>${wk.length}</strong><small>${split(wk)}${wk.some(o => isBox(o.s)) ? ` · ${wk.filter(o => isBox(o.s)).length} avulsa${wk.filter(o => isBox(o.s)).length > 1 ? 's' : ''}` : ''}</small></div>
    <div class="kpi ${late.length ? 'warn' : ''}"><span>Pagamentos pendentes</span><strong>${late.length}</strong><small>${brl(late.reduce((x, s) => x + subVal(s), 0))} em aberto</small></div>
  </div>
  <div class="cols">
    <div class="box"><h3>Previsão de entregas, próximas 2 semanas</h3><div class="bars">${days.map(x => `<div class="r"><span>${esc(fmt(x.d))}</span><div class="t">${x.c.map((n, j) => n ? `<i class="b${CL[PK()[j]]}" style="width:${n / max * 100}%"></i>` : '').join('')}</div><b>${x.n || ''}</b></div>`).join('')}</div>
      ${legend()}</div>
    <div>
      <div class="box"><h3>Produção de ${esc(fmt(nd))}</h3><p class="mute">O que montar para o próximo dia de entrega.</p>
        <div class="kpis" style="margin:0;grid-template-columns:repeat(3,minmax(0,1fr))">${PK().map(k => `<div class="kpi"><span>${esc(short(k))}</span><strong style="color:var(--c${CL[k]})">${prod.filter(o => o.s.plan === k).length}</strong></div>`).join('')}</div>
        ${prod.filter(o => o.s.obs).map(o => `<p class="note" style="margin:10px 0 0"><b>${esc(o.s.name)}:</b> ${esc(o.s.obs)}</p>`).join('')}
        <a class="btn sm" style="margin-top:16px" href="#pedidos">Ver pedidos do dia</a></div>
      <div class="box"><h3>Cobranças pendentes</h3>${late.length ? late.map(s => `<div class="day-list"><div class="o"><div><b>${esc(s.name)}</b><br><small>${esc(P()[s.plan].name)} · ${brl(subVal(s))}</small></div><button class="icon-btn z" data-zap="${s.id}" data-only="cobranca" aria-label="WhatsApp">${ICON.zap}</button><button class="btn sm ghost" data-paid="${s.id}">Pago</button></div></div>`).join('') : '<p class="mute">Nenhuma pendência.</p>'}</div>
    </div>
  </div>`;
}

function vPedidos() {
  const t = today(); let a, b;
  if (ui.pf === 'hoje') a = b = t; else if (ui.pf === 'amanha') a = b = addD(t, 1);
  else if (ui.pf === 'semana') { a = t; b = addD(t, 6); } else if (ui.pf === 'passados') { a = addD(t, -14); b = addD(t, -1); }
  else if (ui.pf === 'data' && ui.pd) a = b = parse(ui.pd); else a = b = nextDay();
  let list = ordersBetween(a, b);
  if (ui.ps) list = list.filter(o => o.st === ui.ps);
  if (ui.pq) { const q = ui.pq.toLowerCase(); list = list.filter(o => (o.s.name + o.s.bairro + o.s.addr).toLowerCase().includes(q)); }
  list.sort((x, y) => x.date - y.date || x.s.bairro.localeCompare(y.s.bairro));
  const sts = ['agendado', 'preparando', 'em rota', 'entregue', 'falhou'];
  $('#main').innerHTML = `<div class="head"><div><h2>Pedidos</h2><p class="mute" style="margin:0">${a.getTime() === b.getTime() ? esc(fmtL(a)) : `${esc(fmt(a))} a ${esc(fmt(b))}`} · ${list.length} pedido${list.length === 1 ? '' : 's'}</p></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm ghost" id="cpRoute">Copiar rota</button><button class="btn sm zap" id="bulkZap">Lembretes em lote</button></div></div>
  <div class="tools"><div class="seg" id="pf">${[['proximo', 'Próximo dia'], ['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['semana', '7 dias'], ['passados', 'Anteriores']].map(([k, l]) => `<button data-v="${k}" class="${ui.pf === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <input type="date" id="pd" value="${esc(ui.pd)}" aria-label="Escolher data" style="flex:0 1 170px">
    <select id="ps" aria-label="Status"><option value="">Todos os status</option>${[...sts, 'pulado'].map(s => `<option ${ui.ps === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
    <input id="pq" placeholder="Buscar cliente ou bairro" value="${esc(ui.pq)}"></div>
  ${list.length ? `<table class="stack"><thead><tr><th>Data</th><th>Cliente</th><th>Bairro</th><th>Pacote</th><th>Status</th><th></th></tr></thead><tbody>${list.map(o => `<tr><td>${esc(fmt(o.date))}</td><td><b>${esc(o.s.name)}</b><br><small>${esc(o.s.addr)}</small>${o.s.obs ? `<br><small style="color:var(--cherry)">${esc(o.s.obs)}</small>` : ''}</td><td>${esc(o.s.bairro)}</td><td>${ptag(o.s.plan)}${isBox(o.s) ? ' <span class="tag s-avulsa">avulsa</span>' : ''}</td>
    <td>${o.st === 'pulado' ? tag('pulado') : `<select data-ost="${esc(o.id)}" aria-label="Status do pedido">${sts.map(s => `<option ${o.st === s ? 'selected' : ''}>${s}</option>`).join('')}</select>`}</td>
    <td><button class="icon-btn z" data-zap="${o.s.id}" data-date="${o.k}" aria-label="WhatsApp">${ICON.zap}</button></td></tr>`).join('')}</tbody></table>` : '<div class="box"><p class="mute" style="margin:0">Nenhum pedido neste período.</p></div>'}`;
  $('#pf').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { ui.pf = b.dataset.v; vPedidos(); } };
  $('#pd').onchange = e => { ui.pd = e.target.value; ui.pf = 'data'; vPedidos(); };
  $('#ps').onchange = e => { ui.ps = e.target.value; vPedidos(); };
  $('#pq').oninput = e => { ui.pq = e.target.value; clearTimeout(ui.qt); ui.qt = setTimeout(() => { vPedidos(); const q = $('#pq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 250); };
  $('#cpRoute').onclick = () => copy(`Rota Frutalis · ${fmtL(a)}\n\n` + list.filter(o => o.st !== 'pulado').map((o, i) => `${i + 1}. ${o.s.name} · ${P()[o.s.plan].name}\n   ${o.s.addr}, ${o.s.bairro}\n   ${o.s.phone}${o.s.obs ? '\n   Obs: ' + o.s.obs : ''}`).join('\n'));
  $('#bulkZap').onclick = () => bulk(list.filter(o => o.st !== 'pulado').map(o => ({ s: o.s, d: o.date })), 'lembrete');
}
function bulk(rows, tid) {
  const t = db.cfg.tpl.find(x => x.id === tid) || db.cfg.tpl[0];
  modal(`<button class="btn sm ghost x" data-close>Fechar</button><h3>${esc(t.nome)} · ${rows.length} contato${rows.length === 1 ? '' : 's'}</h3><p class="note">Abra cada conversa e envie. Os já abertos ficam marcados.</p>
  <div class="day-list">${rows.map(r => { const k = r.s.id + '|' + t.id + '|' + (r.d ? iso(r.d) : ''); return `<div class="o"><div><b>${esc(r.s.name)}</b><br><small>${esc(r.s.phone)}${r.d ? ' · ' + esc(fmt(r.d)) : ''}</small></div>${db.sent[k] ? '<span class="tag s-entregue">aberto</span>' : ''}<a class="btn sm zap" target="_blank" rel="noopener" data-sent="${esc(k)}" href="${esc(waLink(r.s.phone, fill(t.txt, r.s, r.d)))}">Abrir</a></div>`; }).join('') || '<p class="mute">Ninguém nesta lista.</p>'}</div>`);
  $('#modalIn').onclick = e => { const a = e.target.closest('[data-sent]'); if (a && !a.previousElementSibling?.classList.contains('tag')) a.insertAdjacentHTML('beforebegin', '<span class="tag s-entregue">aberto</span>'); };
}

function vCal() {
  const t = today(); if (!ui.cm) ui.cm = new Date(t.getFullYear(), t.getMonth(), 1);
  const m = ui.cm, start = addD(m, -m.getDay()), end = addD(start, 41);
  const all = ordersBetween(start, end), by = {};
  all.forEach(o => (by[o.k] = by[o.k] || []).push(o));
  const sel = ui.cd || iso(t), sl = (by[sel] || []);
  $('#main').innerHTML = `<div class="head"><div><h2>${esc(m.toLocaleDateString('pt-BR', { month: 'long' }).replace(/^./, c => c.toUpperCase()) + ' ' + m.getFullYear())}</h2><p class="mute" style="margin:0">Atualizado automaticamente a partir das assinaturas ativas, pausas e entregas puladas.</p></div>
    <div style="display:flex;gap:8px"><button class="btn sm ghost" data-m="-1">Anterior</button><button class="btn sm ghost" data-m="0">Hoje</button><button class="btn sm ghost" data-m="1">Próximo</button></div></div>
  <div class="cols"><div><div class="cal">${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => `<div class="dh">${d}</div>`).join('')}
    ${Array.from({ length: 42 }, (_, i) => { const d = addD(start, i), k = iso(d), o = (by[k] || []).filter(x => x.st !== 'pulado');
      return `<button class="d ${d.getMonth() !== m.getMonth() ? 'out' : ''} ${k === iso(t) ? 'today' : ''} ${k === sel ? 'sel' : ''}" data-d="${k}"><span class="n">${d.getDate()}</span>${PK().map(pk => { const n = o.filter(x => x.s.plan === pk).length; return n ? `<span class="c b${CL[pk]}" title="${esc(short(pk))}">${n}<span> ${esc(short(pk).slice(0, 4))}.</span></span>` : ''; }).join('')}</button>`; }).join('')}</div>
    ${legend()}</div>
    <div class="box"><h3>${esc(fmtL(parse(sel)).replace(/^./, c => c.toUpperCase()))}</h3><p class="mute">${sl.length} entrega${sl.length === 1 ? '' : 's'}</p>
    <div class="day-list">${sl.map(o => `<div class="o"><div><b>${esc(o.s.name)}</b> ${ptag(o.s.plan)}<br><small>${esc(o.s.bairro)} · ${esc(o.st)}</small></div>
      <button class="btn sm ghost" data-sk="${esc(o.s.id)}|${o.k}">${o.st === 'pulado' ? 'Desfazer' : 'Pular'}</button><button class="icon-btn z" data-zap="${o.s.id}" data-date="${o.k}" aria-label="WhatsApp">${ICON.zap}</button></div>`).join('') || '<p class="mute">Sem entregas neste dia.</p>'}</div>
    ${sl.length ? `<button class="btn sm zap" style="margin-top:14px" id="calBulk">Enviar lembretes deste dia</button>` : ''}</div></div>`;
  $('#main').onclick = e => {
    const mb = e.target.closest('[data-m]'), db_ = e.target.closest('[data-d]'), sk = e.target.closest('[data-sk]');
    if (mb) { const v = +mb.dataset.m; ui.cm = v ? new Date(m.getFullYear(), m.getMonth() + v, 1) : null; if (!v) ui.cd = null; vCal(); }
    if (db_) { ui.cd = db_.dataset.d; vCal(); }
    if (sk) { const [id, k] = sk.dataset.sk.split('|'), s = db.subs.find(x => x.id === id); s.skips = s.skips.includes(k) ? s.skips.filter(x => x !== k) : [...s.skips, k]; save(); vCal(); }
    if (e.target.id === 'calBulk') bulk(sl.filter(o => o.st !== 'pulado').map(o => ({ s: o.s, d: o.date })), 'lembrete');
  };
}

function vSubs() {
  let l = db.subs.slice();
  if (ui.as === 'avulsa') l = l.filter(isBox);
  else if (ui.as) l = l.filter(s => s.status === ui.as || (ui.as === 'atrasado' && s.payStatus === 'atrasado'));
  if (ui.aq) { const q = ui.aq.toLowerCase(); l = l.filter(s => (s.name + s.phone + s.bairro).toLowerCase().includes(q)); }
  $('#main').innerHTML = `<div class="head"><div><h2>Assinantes</h2><p class="mute" style="margin:0">${db.subs.length} cadastros · ${active().length} ativos</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="newBox">Nova caixa avulsa</button><button class="btn" id="newSub">Nova assinatura</button></div></div>
  <div class="tools"><div class="seg" id="as">${[['', 'Todos'], ['ativa', 'Ativos'], ['pausada', 'Pausados'], ['pendente', 'Pendentes'], ['cancelada', 'Cancelados'], ['atrasado', 'Pagamento atrasado'], ['avulsa', 'Caixas avulsas']].map(([k, n]) => `<button data-v="${k}" class="${ui.as === k ? 'on' : ''}">${n}</button>`).join('')}</div>
  <input id="aq" placeholder="Buscar nome, telefone ou bairro" value="${esc(ui.aq)}"></div>
  <table class="stack"><thead><tr><th>Cliente</th><th>Pacote</th><th>Entrega</th><th>Status</th><th>Pagamento</th><th></th></tr></thead><tbody>
  ${l.map(s => { const nx = nextDeliveries(s, 1)[0]; return `<tr><td><b>${esc(s.name)}</b><br><small>${esc(s.phone)} · ${esc(s.bairro)}</small></td><td>${ptag(s.plan)}<br><small>${brl(subVal(s))}${isBox(s) ? ' uma vez' : '/mês'}</small></td><td>${isBox(s) ? `<span class="tag s-avulsa">Caixa avulsa</span><br><small>${s.date ? esc(fmt(parse(s.date))) : 'Sem data'}</small>` : `${esc(FQ(s.freq).label)}, ${DOW[s.day].toLowerCase()}<br><small>${nx ? 'Próxima ' + esc(fmt(nx)) : 'Sem próxima'}</small>`}</td><td>${tag(s.status)}</td><td>${tag(s.payStatus)}<br><small>${esc({ pix: 'Pix', cartao: 'Cartão', boleto: 'Pix Automático' }[s.pay])}</small></td>
  <td style="white-space:nowrap"><button class="icon-btn" data-edit="${s.id}" aria-label="Editar">${ICON.edit}</button> <button class="icon-btn z" data-zap="${s.id}" aria-label="WhatsApp">${ICON.zap}</button></td></tr>`; }).join('')}</tbody></table>`;
  $('#as').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { ui.as = b.dataset.v; vSubs(); } };
  $('#aq').oninput = e => { ui.aq = e.target.value; clearTimeout(ui.qt); ui.qt = setTimeout(() => { vSubs(); const q = $('#aq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 250); };
  $('#newSub').onclick = () => editSub();
  $('#newBox').onclick = () => editSub(null, 'avulsa');
}
function asaasBox(s) {
  const a = s.asaas || {}, link = s.token ? `${location.origin}/?conta=${s.token}` : '';
  const has = a.subscription && !s.asaasClosed;
  return `<div style="grid-column:1/-1" class="box"><h3 style="margin-top:0">Asaas</h3>
    ${has ? `<p class="mute" style="margin:0">Cobrança recorrente ativa · ${brl(s.value)}/mês · <code>${esc(a.subscription)}</code>${s.pixAuto ? ` · Pix Automático: ${esc(s.pixAuto)}` : ''}</p>${s.payUrl ? `<p style="margin:10px 0 0"><a href="${esc(s.payUrl)}" target="_blank" rel="noopener">Abrir cobrança atual</a></p>` : ''}
      <p class="note" style="margin:10px 0 0">Mudanças de pacote, frequência, pausa e cancelamento salvas aqui são enviadas ao Asaas.</p>`
    : a.checkout && s.status === 'pendente' ? `<p class="mute" style="margin:0">Aguardando o cliente concluir o pagamento com cartão.</p>${s.payUrl ? `<p style="margin:10px 0 0"><a href="${esc(s.payUrl)}" target="_blank" rel="noopener">Link do pagamento</a></p>` : ''}`
    : `<p class="mute" style="margin:0">Sem cobrança no Asaas.${s.error ? ' Último erro: ' + esc(s.error) : ''}</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px"><button class="btn sm" data-cobrar="pix">Gerar cobrança Pix Automático</button><button class="btn sm ghost" data-cobrar="cartao">Gerar cobrança no cartão</button></div>`}
    ${link ? `<p class="note" style="margin:12px 0 0">Link pessoal do cliente: <a href="${esc(link)}" target="_blank" rel="noopener">${esc(link.slice(0, 48))}...</a></p>` : ''}</div>`;
}
function editSub(id, kind) {
  const nd = nextDay();
  const s = db.subs.find(x => x.id === id) || (kind === 'avulsa' ? { id: '', kind: 'avulsa', name: '', phone: '', email: '', addr: '', bairro: db.cfg.bairros[0], plan: 'morango', freq: 'avulsa', date: iso(nd), day: nd.getDay(), start: iso(nd), status: 'ativa', payStatus: 'aguardando', pay: 'pix', obs: '', skips: [] } : null) || { id: '', name: '', phone: '', email: '', addr: '', bairro: db.cfg.bairros[0], plan: 'morango', freq: 'semanal', day: db.cfg.days[0], start: iso(addD(today(), db.cfg.lead)), status: 'ativa', payStatus: 'em dia', pay: 'pix', obs: '', skips: [] };
  const opt = (arr, v) => arr.map(([k, l]) => `<option value="${esc(k)}" ${String(v) === String(k) ? 'selected' : ''}>${esc(l)}</option>`).join('');
  modal(`<button class="btn sm ghost x" data-close>Fechar</button><h3>${isBox(s) ? (id ? 'Editar caixa avulsa' : 'Nova caixa avulsa') : (id ? 'Editar assinatura' : 'Nova assinatura')}</h3>
  <form id="sf" class="grid2" style="margin-top:14px">
    <div><label for="sName">Nome</label><input id="sName" value="${esc(s.name)}" required></div>
    <div><label for="sPhone">WhatsApp</label><input id="sPhone" value="${esc(s.phone)}" inputmode="tel"></div>
    <div><label for="sCpf">CPF</label><input id="sCpf" value="${esc(s.cpf || '')}" inputmode="numeric" placeholder="Necessário para cobrar no Asaas"></div>
    <div><label for="sEmail">E-mail</label><input id="sEmail" type="email" value="${esc(s.email || '')}"></div>
    <div style="grid-column:1/-1"><label for="sAddr">Endereço</label><input id="sAddr" value="${esc(s.addr)}"></div>
    <div><label for="sBairro">Bairro</label><select id="sBairro">${opt([...db.cfg.bairros, 'Outro'].map(b => [b, b]), s.bairro)}</select></div>
    <div><label for="sPlan">Pacote</label><select id="sPlan">${opt(Object.entries(P()).map(([k, p]) => [k, p.name]), s.plan)}</select></div>
    ${isBox(s) ? `<div><label for="sDate">Data da entrega</label><input id="sDate" type="date" value="${esc(s.date || '')}"></div>` : `<div><label for="sFreq">Frequência</label><select id="sFreq">${opt(Object.entries(F()).map(([k, f]) => [k, f.label]), s.freq)}</select></div>
    <div><label for="sDay">Dia da entrega</label><select id="sDay">${opt(DOW.map((d, i) => [i, d]), s.day)}</select></div>
    <div><label for="sStart">Início</label><input id="sStart" type="date" value="${esc(s.start)}"></div>`}
    <div><label for="sStatus">Status</label><select id="sStatus">${opt([...new Set(['ativa', 'pausada', 'pendente', 'cancelada', s.status])].map(x => [x, x]), s.status)}</select></div>
    <div><label for="sPayS">Pagamento</label><select id="sPayS">${opt([...new Set([...(isBox(s) ? ['aguardando', 'pago'] : ['em dia', 'atrasado', 'aguardando']), s.payStatus])].map(x => [x, x]), s.payStatus)}</select></div>
    <div><label for="sPay">Forma</label><select id="sPay">${opt([['pix', 'Pix Automático'], ['cartao', 'Cartão'], ['manual', 'Manual (fora do Asaas)']], s.pay)}</select></div>
    <div style="grid-column:1/-1"><label for="sObs">Observações</label><textarea id="sObs">${esc(s.obs)}</textarea></div>
    ${LIVE && id ? asaasBox(s) : ''}
    <div style="grid-column:1/-1;display:flex;gap:10px;flex-wrap:wrap"><button class="btn">Salvar</button>${id ? '<button type="button" class="btn ghost" id="sDel" style="color:var(--cherry)">Excluir</button>' : ''}</div>
  </form>`);
  $('#sf').onsubmit = e => {
    e.preventDefault();
    if (!$('#sName').value.trim()) { toast('Informe o nome'); return; }
    if (isBox(s) && !$('#sDate').value) { toast('Informe a data da entrega'); return; }
    const prev = s.status;
    Object.assign(s, { name: $('#sName').value.trim(), phone: digits($('#sPhone').value), cpf: digits($('#sCpf').value), email: $('#sEmail').value.trim(), addr: $('#sAddr').value.trim(), bairro: $('#sBairro').value, plan: $('#sPlan').value, status: $('#sStatus').value, payStatus: $('#sPayS').value, pay: $('#sPay').value, obs: $('#sObs').value.trim() });
    if (isBox(s)) { const d = $('#sDate').value; Object.assign(s, { freq: 'avulsa', date: d, start: d, day: parse(d).getDay(), value: boxPrice(s.plan) }); }
    else Object.assign(s, { freq: $('#sFreq').value, day: +$('#sDay').value, start: $('#sStart').value || iso(today()) });
    if (s.status !== prev) s.pauseFrom = s.status === 'ativa' ? null : iso(today());
    if (!s.id) { s.id = uid(); s.skips = []; db.subs.unshift(s); }
    save(); closeModal(); toast(isBox(s) ? 'Caixa avulsa salva' : 'Assinatura salva'); renderRoute();
  };
  $('#sf').addEventListener('click', async e => {
    const b = e.target.closest('[data-cobrar]'); if (!b) return;
    e.preventDefault();
    if (digits($('#sCpf').value) !== (s.cpf || '') || digits($('#sPhone').value) !== s.phone) { toast('Salve o CPF e o WhatsApp antes de gerar a cobrança'); return; }
    b.disabled = true; b.textContent = 'Gerando...';
    try {
      const j = await api('/api/admin/cobrar', { method: 'POST', body: { id: s.id, pay: b.dataset.cobrar } });
      const i = db.subs.findIndex(x => x.id === s.id); db.subs[i] = j.sub; sync.take();
      const msg = isBox(j.sub) ? `Olá, ${j.sub.name.split(' ')[0]}! Segue o link para pagar sua caixa ${P()[j.sub.plan].name} Frutalis (${brl(j.sub.value)}), com entrega em ${fmt(parse(j.sub.date))}: ${j.url}` : `Olá, ${j.sub.name.split(' ')[0]}! Segue o link para ativar sua assinatura ${P()[j.sub.plan].name} Frutalis (${brl(j.sub.value)}/mês): ${j.url}`;
      modal(`<button class="btn sm ghost x" data-close>Fechar</button><h3>Cobrança criada no Asaas</h3><p class="note">Envie o link para ${esc(j.sub.name)}. Quando o pagamento for confirmado, a assinatura fica ativa sozinha.</p><div class="bubble">${esc(msg)}</div><div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap"><a class="btn zap" target="_blank" rel="noopener" href="${esc(waLink(j.sub.phone, msg))}">Enviar no WhatsApp</a><button class="btn ghost" data-copy="${esc(j.url)}">Copiar link</button></div>`);
    } catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Tentar de novo'; }
  });
  const del = $('#sDel'); if (del) del.onclick = () => {
    if (del.dataset.c) { db.subs = db.subs.filter(x => x.id !== id); save(); closeModal(); toast('Excluída'); renderRoute(); }
    else { del.dataset.c = 1; del.textContent = 'Toque de novo para excluir'; }
  };
}

function vMsg() {
  const t = today(), tm = addD(t, 1);
  const aud = {
    amanha: ['Entregas de amanhã', () => ordersBetween(tm, tm).filter(o => o.st !== 'pulado').map(o => ({ s: o.s, d: o.date }))],
    proximo: ['Próximo dia de entrega', () => { const d = nextDay(); return ordersBetween(d, d).filter(o => o.st !== 'pulado').map(o => ({ s: o.s, d: o.date })); }],
    atrasado: ['Pagamentos pendentes', () => db.subs.filter(s => s.payStatus === 'atrasado' && s.status !== 'cancelada').map(s => ({ s }))],
    pausada: ['Assinantes pausados', () => db.subs.filter(s => s.status === 'pausada').map(s => ({ s, d: firstAvailable(s.day) }))],
    ativos: ['Todos os ativos', () => active().map(s => ({ s }))]
  };
  const ex = db.subs[0];
  $('#main').innerHTML = `<div class="head"><div><h2>Mensagens de WhatsApp</h2><p class="mute" style="margin:0">Modelos com texto pronto. Cada envio abre o WhatsApp com a mensagem preenchida.</p></div></div>
  <div class="box"><h3>Envio em lote</h3><div class="tools" style="margin:0">
    <select id="mt" aria-label="Modelo">${db.cfg.tpl.map(x => `<option value="${x.id}" ${ui.mt === x.id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select>
    <select id="ma" aria-label="Para quem">${Object.entries(aud).map(([k, [l]]) => `<option value="${k}" ${ui.ma === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <button class="btn zap" id="mgo">Gerar links</button></div></div>
  <h3 style="margin-top:28px">Modelos</h3><p class="mute">Variáveis disponíveis:</p>
  <div class="vars">${['{nome}', '{plano}', '{frequencia}', '{data}', '{endereco}', '{valor}', '{link}', '{conta}'].map(v => `<code>${v}</code>`).join('')}</div>
  ${db.cfg.tpl.map((x, i) => `<div class="tpl"><div><label for="tn${i}">Nome do modelo</label><input id="tn${i}" data-tn="${i}" value="${esc(x.nome)}" style="margin-bottom:8px"><textarea id="tt${i}" data-tt="${i}" style="min-height:130px">${esc(x.txt)}</textarea></div>
    <div><label>Prévia${ex ? ' com ' + esc(ex.name.split(' ')[0]) : ''}</label><div class="bubble" id="tp${i}">${ex ? esc(fill(x.txt, ex)) : ''}</div></div></div>`).join('')}
  <button class="btn ghost" id="addTpl">Novo modelo</button>`;
  $('#mt').onchange = e => ui.mt = e.target.value; $('#ma').onchange = e => ui.ma = e.target.value;
  $('#mgo').onclick = () => bulk(aud[ui.ma][1](), ui.mt);
  $('#main').oninput = e => {
    const i = e.target.dataset.tt ?? e.target.dataset.tn; if (i == null) return;
    if (e.target.dataset.tt != null) { db.cfg.tpl[i].txt = e.target.value; if (ex) $('#tp' + i).textContent = fill(e.target.value, ex); }
    else db.cfg.tpl[i].nome = e.target.value;
    save();
  };
  $('#addTpl').onclick = () => { db.cfg.tpl.push({ id: uid(), nome: 'Novo modelo', txt: 'Olá, {nome}! ' }); save(); vMsg(); };
}

function editCup(i) {
  const c = db.cfg; c.cupons = c.cupons || [];
  const u = c.cupons[i] || { code: '', tipo: 'pct', valor: 10, aplica: 'primeira', alcance: 'todos', validade: '', limite: 0, ativo: true, nota: '' };
  const opt = (arr, v) => arr.map(([k, l]) => `<option value="${k}" ${String(v) === k ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const used = i >= 0 ? cupUses(cupCode(u.code)) : 0;
  modal(`<button class="btn sm ghost x" data-close>Fechar</button><h3>${i >= 0 ? 'Editar cupom' : 'Novo cupom'}</h3>
  <form id="cupF" class="grid2" style="margin-top:14px">
    <div><label for="uCode">Código</label><input id="uCode" value="${esc(u.code)}" placeholder="EX: BEMVINDO10" style="text-transform:uppercase" ${used ? 'readonly title="Já usado em pedidos"' : ''} required></div>
    <div><label for="uNota">Anotação interna</label><input id="uNota" value="${esc(u.nota || '')}" placeholder="Ex.: lista de pré-lançamento"></div>
    <div><label for="uTipo">Tipo de desconto</label><select id="uTipo">${opt([['pct', 'Porcentagem (%)'], ['valor', 'Valor fixo (R$)']], u.tipo)}</select></div>
    <div><label for="uVal">Desconto</label><input id="uVal" type="number" min="0.01" step="0.01" value="${+u.valor}"></div>
    <div><label for="uAplica">Na assinatura, vale em</label><select id="uAplica">${opt([['primeira', 'Só na 1ª cobrança'], ['todas', 'Todas as cobranças']], u.aplica)}</select></div>
    <div><label for="uAlc">Vale para</label><select id="uAlc">${opt([['todos', 'Assinatura e caixa avulsa'], ['assinatura', 'Só assinatura'], ['avulsa', 'Só caixa avulsa']], u.alcance || 'todos')}</select></div>
    <div><label for="uVal2">Validade (último dia)</label><input id="uVal2" type="date" value="${esc(u.validade || '')}"></div>
    <div><label for="uLim">Limite de usos (0 = sem limite)</label><input id="uLim" type="number" min="0" step="1" value="${+u.limite || 0}"></div>
    <div><label for="uOn">Status</label><select id="uOn">${opt([['1', 'Ativo'], ['0', 'Pausado']], u.ativo === false ? '0' : '1')}</select></div>
    <div><label>Usos até agora</label><p style="margin:10px 0 0"><b>${used}</b></p></div>
    <div style="grid-column:1/-1;display:flex;gap:10px;flex-wrap:wrap"><button class="btn">Salvar cupom</button>${i >= 0 ? '<button type="button" class="btn ghost" id="uDel" style="color:var(--cherry)">Excluir</button>' : ''}</div>
  </form>`);
  $('#cupF').onsubmit = e => {
    e.preventDefault();
    const code = cupCode($('#uCode').value), tipo = $('#uTipo').value, valor = Math.round((+$('#uVal').value || 0) * 100) / 100;
    if (!code) { toast('Informe o código'); return; }
    if (c.cupons.some((x, j) => j !== i && cupCode(x.code) === code)) { toast('Já existe um cupom com esse código'); return; }
    if (!(valor > 0) || (tipo === 'pct' && valor > 100)) { toast('Desconto inválido'); return; }
    const n = { code, tipo, valor, aplica: $('#uAplica').value, alcance: $('#uAlc').value, validade: $('#uVal2').value, limite: Math.max(0, Math.floor(+$('#uLim').value || 0)), ativo: $('#uOn').value === '1', nota: $('#uNota').value.trim() };
    if (i >= 0) c.cupons[i] = n; else c.cupons.push(n);
    save(); closeModal(); toast('Cupom salvo'); vCfg();
  };
  const del = $('#uDel');
  if (del) del.onclick = () => { if (!del.dataset.c) { del.dataset.c = 1; del.textContent = used ? `Já usado ${used}x. Toque de novo para excluir` : 'Toque de novo para excluir'; return; } c.cupons.splice(i, 1); save(); closeModal(); toast('Cupom excluído'); vCfg(); };
}
function vCfg() {
  const c = db.cfg;
  $('#main').innerHTML = `<div class="head"><div><h2>Configurações</h2><p class="mute" style="margin:0">Tudo aqui reflete no site e no fluxo de assinatura na hora.</p></div></div>
  <div class="plans">${PK().map(k => { const p = c.plans[k]; return `<div class="box" style="border-top:6px solid var(--c${CL[k]})"><h3>${esc(p.name)}</h3><div class="grid2">
    <div><label for="${k}N">Nome</label><input id="${k}N" data-p="${k}" data-k="name" value="${esc(p.name)}"></div>
    <div><label for="${k}T">Categoria</label><input id="${k}T" data-p="${k}" data-k="tier" value="${esc(p.tier)}"></div>
    <div><label for="${k}P">Preço por entrega (R$)</label><input id="${k}P" type="number" step="0.1" min="0" data-p="${k}" data-k="price" value="${p.price}"></div></div>
    <label for="${k}D" style="margin-top:12px">Descrição</label><input id="${k}D" data-p="${k}" data-k="desc" value="${esc(p.desc)}">
    <label for="${k}I" style="margin-top:12px">Itens do pacote (um por linha)</label><textarea id="${k}I" data-p="${k}" data-k="items">${esc(p.items.join('\n'))}</textarea></div>`; }).join('')}</div>
  <div class="box" style="margin-top:20px"><h3>Frequências e descontos</h3><div class="grid2">${Object.entries(c.freq).map(([k, f]) => `<div><label for="fq${k}">${esc(f.label)}: desconto (%)</label><input id="fq${k}" type="number" min="0" max="90" data-fq="${k}" value="${f.disc}"></div>`).join('')}</div></div>
  <div class="box"><h3>Caixa avulsa (caixa de teste)</h3><p class="mute">Compra única, sem assinatura. Entra na mesma rota das entregas, na data que o cliente escolher.</p>
    <div class="grid2"><div><label for="avOn">Mostrar no site</label><select id="avOn"><option value="1" ${AV().ativo !== false ? 'selected' : ''}>Sim, oferecer a caixa avulsa</option><option value="0" ${AV().ativo === false ? 'selected' : ''}>Não, esconder</option></select></div>
    <div><label for="avAc">Acréscimo sobre o preço por entrega (%)</label><input id="avAc" type="number" min="-50" max="100" step="1" value="${+AV().acrescimo || 0}"></div></div>
    <p class="note" style="margin-top:10px" id="avPrev">${PK().map(k => `${esc(short(k))}: ${brl(boxPrice(k))}`).join(' · ')}</p></div>
  <div class="box"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3 style="margin:0">Cupons de desconto</h3><button class="btn sm" id="cupNew">Novo cupom</button></div>
    ${(c.cupons || []).length ? `<table class="stack" style="margin-top:14px"><thead><tr><th>Código</th><th>Desconto</th><th>Vale para</th><th>Validade</th><th>Usos</th><th>Status</th><th></th></tr></thead><tbody>${c.cupons.map((u, i) => `<tr>
      <td><b>${esc(u.code)}</b>${u.nota ? `<br><small>${esc(u.nota)}</small>` : ''}</td><td>${u.tipo === 'valor' ? brl(+u.valor) : `${+u.valor}%`}<br><small>${u.aplica === 'todas' ? 'todas as cobranças' : '1ª cobrança'}</small></td>
      <td>${esc({ todos: 'Assinatura e caixa', assinatura: 'Só assinatura', avulsa: 'Só caixa avulsa' }[u.alcance || 'todos'])}</td><td>${u.validade ? esc(fmt(parse(u.validade))) : 'Sem validade'}</td>
      <td>${cupUses(cupCode(u.code))}${+u.limite ? ` de ${+u.limite}` : ''}</td><td>${u.ativo === false ? '<span class="tag s-pausada">pausado</span>' : (u.validade && iso(today()) > u.validade) ? '<span class="tag s-cancelada">vencido</span>' : (+u.limite && cupUses(cupCode(u.code)) >= +u.limite) ? '<span class="tag s-cancelada">esgotado</span>' : '<span class="tag s-ativa">ativo</span>'}</td>
      <td><button class="btn sm ghost" data-cup="${i}">Editar</button></td></tr>`).join('')}</tbody></table>` : '<p class="mute" style="margin:12px 0 0">Nenhum cupom criado. O cliente digita o código no resumo do pedido, na assinatura ou na caixa avulsa.</p>'}
    <p class="note" style="margin-top:12px">"1ª cobrança": o desconto vale só no primeiro pagamento, depois a assinatura volta ao valor cheio sozinha. Na caixa avulsa o desconto vale no pagamento único. Menor cobrança possível: R$ 5,00.</p></div>
  <div class="box"><h3>Entrega</h3><label>Dias de entrega</label><div class="seg" id="cd">${DOW.map((d, i) => `<button data-v="${i}" class="${c.days.includes(i) ? 'on' : ''}">${d.slice(0, 3)}</button>`).join('')}</div>
    <div class="grid2" style="margin-top:14px"><div><label for="cLead">Antecedência mínima da 1ª entrega (dias)</label><input id="cLead" type="number" min="0" value="${c.lead}"></div>
    <div><label for="cZap">WhatsApp da Frutalis (botão do site)</label><input id="cZap" inputmode="tel" value="${esc(c.zap)}" placeholder="67 99999-0000"></div></div>
    <label for="cB" style="margin-top:14px">Bairros atendidos (um por linha)</label><textarea id="cB">${esc(c.bairros.join('\n'))}</textarea></div>
  ${LIVE ? `<div class="box"><h3>Pagamentos: Asaas (produção)</h3><p class="mute">Cada assinatura do site cria o cliente e a cobrança recorrente no Asaas. Os avisos do Asaas atualizam o status de pagamento aqui sozinhos.</p>
    <div class="grid2"><div><label>Assinaturas com cobrança no Asaas</label><p style="margin:8px 0 0"><b>${db.subs.filter(s => s.asaas?.subscription && !s.asaasClosed).length}</b></p></div>
    <div><label>Avisos do Asaas com erro</label><p style="margin:8px 0 0"><b>${sync.eventErrors || 0}</b> ${sync.eventErrors ? '<button class="btn sm ghost" id="reproc">Processar de novo</button>' : ''}</p></div></div>
    <p class="note" style="margin-top:12px">Formas aceitas: Pix Automático e cartão de crédito. Todas as cobranças são mensais; a frequência de entrega só muda o valor do mês. Mudar o preço vale para novas assinaturas.</p></div>
  <div class="box"><h3>Backups</h3><p class="mute">O banco guarda 30 dias de histórico para restauração, e uma cópia completa é feita todo dia de madrugada. Você também pode baixar uma cópia agora.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="/api/admin/backup">Baixar backup agora</a><label class="btn ghost" style="cursor:pointer">Restaurar de um arquivo<input type="file" id="restFile" accept="application/json" hidden></label></div></div>`
  : `<div class="box"><h3>Pagamentos: Asaas</h3><p class="mute">Na versão no ar, cada nova assinatura do site cria o cliente e a cobrança recorrente no Asaas, e os avisos do Asaas atualizam o status de pagamento aqui no painel.</p>
    <p class="note" style="margin-top:10px">Formas aceitas: Pix Automático e cartão de crédito. Todas as cobranças são mensais; a frequência de entrega só muda o valor do mês.</p>
    <label for="cLink" style="margin-top:14px">Link de pagamento usado nas mensagens de cobrança</label><input id="cLink" value="${esc(c.payLink || '')}"></div>
  <div class="box"><h3>Dados de demonstração</h3><p class="mute">Apaga tudo deste navegador e recria os assinantes de exemplo.</p><button class="btn ghost" id="reset" style="color:var(--cherry)">Restaurar dados de exemplo</button></div>`}`;
  const m = $('#main');
  m.oninput = e => {
    const el = e.target;
    if (el.dataset.p) { const p = c.plans[el.dataset.p], k = el.dataset.k; p[k] = k === 'price' ? +el.value || 0 : k === 'items' ? el.value.split('\n').map(x => x.trim()).filter(Boolean) : el.value; }
    if (el.dataset.fq) c.freq[el.dataset.fq].disc = Math.min(90, +el.value || 0);
    if (el.id === 'cLead') c.lead = Math.max(0, +el.value || 0);
    if (el.id === 'cZap') c.zap = digits(el.value);
    if (el.id === 'cB') c.bairros = el.value.split('\n').map(x => x.trim()).filter(Boolean);
    if (el.id === 'cLink') c.payLink = el.value.trim();
    if (el.id === 'cEnv') c.asaasEnv = el.value;
    if (el.id === 'avAc' || el.id === 'avOn') { c.avulsa = { ativo: $('#avOn').value === '1', acrescimo: Math.max(-50, Math.min(100, +$('#avAc').value || 0)) }; $('#avPrev').textContent = PK().map(k => `${short(k)}: ${brl(boxPrice(k))}`).join(' · '); }
    save();
  };
  m.onchange = e => { if (e.target.id === 'avOn') m.oninput(e); };
  m.onclick = e => {
    if (e.target.id === 'cupNew') editCup(-1);
    const cb = e.target.closest('[data-cup]'); if (cb) editCup(+cb.dataset.cup);
    const d = e.target.closest('#cd [data-v]');
    if (d) { const v = +d.dataset.v; c.days = c.days.includes(v) ? c.days.filter(x => x !== v) : [...c.days, v].sort(); if (!c.days.length) c.days = [v]; save(); d.classList.toggle('on', c.days.includes(v)); }
    if (e.target.id === 'reproc') { e.target.disabled = true; api('/api/admin/reprocessar', { method: 'POST', body: {} }).then(j => { toast(`${j.reprocessed} avisos processados`); return sync.load(); }).then(() => vCfg()).catch(x => toast(x.message)); }
    if (e.target.id === 'reset') { const b = e.target; if (b.dataset.c) { db = seed(); save(); toast('Dados restaurados'); vCfg(); } else { b.dataset.c = 1; b.textContent = 'Toque de novo para confirmar'; } }
  };  const rf = $('#restFile');
  if (rf) rf.onchange = async () => {
    const f = rf.files[0]; if (!f) return;
    let dump; try { dump = JSON.parse(await f.text()); } catch (e) { toast('Arquivo inválido'); return; }
    if (dump.app !== 'frutalis') { toast('Esse arquivo não é um backup da Frutalis'); return; }
    modal(`<button class="btn sm ghost x" data-close>Fechar</button><h3>Restaurar backup</h3><p>Backup de <b>${esc(new Date(dump.at).toLocaleString('pt-BR'))}</b> com ${(dump.tables?.subs || []).length} assinantes.</p><p class="note">Isso substitui todos os dados atuais. Antes, uma cópia do estado atual é guardada.</p><label for="rConf">Digite RESTAURAR para confirmar</label><input id="rConf" autocomplete="off"><button class="btn red" id="rGo" style="margin-top:12px">Restaurar</button>`);
    $('#rGo').onclick = async () => {
      const b = $('#rGo'); b.disabled = true; b.textContent = 'Restaurando...';
      try { await api('/api/admin/restore', { method: 'POST', body: { confirm: $('#rConf').value.trim(), dump } }); await sync.load(); closeModal(); toast('Backup restaurado'); renderRoute(); }
      catch (e) { toast(e.message); b.disabled = false; b.textContent = 'Restaurar'; }
    };
    rf.value = '';
  };
}

// ações comuns do painel
$('#main').addEventListener('click', e => {
  const z = e.target.closest('[data-zap]'), ed = e.target.closest('[data-edit]'), pd = e.target.closest('[data-paid]'), nw = e.target.closest('[data-new]');
  if (z) { const s = db.subs.find(x => x.id === z.dataset.zap); openZap(s, z.dataset.date ? parse(z.dataset.date) : null, z.dataset.only ? [z.dataset.only] : null); }
  if (ed) editSub(ed.dataset.edit);
  if (pd) { act(db.subs.find(x => x.id === pd.dataset.paid), 'pago'); save(); renderRoute(); toast('Pagamento registrado'); }
  if (nw) { e.preventDefault(); location.hash = 'assinantes'; setTimeout(() => editSub(), 50); }
});
$('#main').addEventListener('change', e => {
  const o = e.target.closest('[data-ost]'); if (!o) return;
  db.ost[o.dataset.ost] = o.value; save(); toast('Status: ' + o.value);
  if (o.value === 'em rota' || o.value === 'entregue') {
    const [id, k] = o.dataset.ost.split('|'); openZap(db.subs.find(x => x.id === id), parse(k), [o.value === 'em rota' ? 'rota' : 'entregue']);
  }
});

/* ---------------- botão flutuante de WhatsApp ---------------- */
const fab = document.createElement('a');
fab.className = 'fab'; fab.target = '_blank'; fab.rel = 'noopener'; fab.setAttribute('aria-label', 'Falar com a Frutalis no WhatsApp');
fab.innerHTML = ICON.zap + '<span>Fale com a gente</span>';
document.body.append(fab);
const fabMsg = () => ({ assinar: 'Olá, Frutalis! Estou montando minha assinatura e tenho uma dúvida.', 'minha-assinatura': 'Olá, Frutalis! Preciso de ajuda com a minha assinatura.' }[route()] || 'Olá, Frutalis! Quero saber mais sobre os pacotes de assinatura.');
fab.addEventListener('pointerdown', () => fab.href = waLink(db.cfg.zap, fabMsg()));
fab.addEventListener('focus', () => fab.href = waLink(db.cfg.zap, fabMsg()));

/* ---------------- rotas ---------------- */
const route = () => location.hash.slice(1) || 'inicio';
function renderRoute() {
  const r = route(), adm = ADM.some(a => a[0] === r);
  const v = adm ? 'v-admin' : (r === 'assinar' || r === 'caixa') ? 'v-assinar' : r === 'minha-assinatura' ? 'v-conta' : 'v-site';
  $$('.view').forEach(x => x.classList.toggle('on', x.id === v));
  fab.hidden = adm; fab.href = waLink(db.cfg.zap, fabMsg());
  if (v === 'v-site') { renderSite(); reveal(); }
  if (v === 'v-assinar') renderCo();
  if (v === 'v-conta') renderConta();
  if (adm) renderAdmin(r);
  closeModal();
}
addEventListener('hashchange', () => { renderRoute(); scrollTo(0, 0); });
if (LIVE) {
  const q = new URLSearchParams(location.search), t = q.get('conta');
  if (t) { try { localStorage.setItem('frutalis.conta', t); } catch (e) { } conta.t = t; history.replaceState(null, '', location.pathname + '#minha-assinatura'); }
  api('/api/config').then(j => { db.cfg = { ...db.cfg, ...j.cfg }; if (!ADM.some(a => a[0] === route())) renderRoute(); }).catch(() => { });
}
renderRoute();
if (!LIVE) addEventListener('storage', e => { if (e.key === KEY) { try { db = JSON.parse(e.newValue) || db; } catch (x) { } renderRoute(); } });
}
