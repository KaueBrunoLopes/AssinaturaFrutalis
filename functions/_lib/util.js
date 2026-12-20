// Utilitários comuns das funções

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }
  });

export const fail = (status, message, extra = {}) => json({ ok: false, error: message, ...extra }, status);

export async function body(request, max = 200_000) {
  const len = +(request.headers.get('content-length') || 0);
  if (len > max) throw new HttpError(413, 'Requisição grande demais');
  const text = await request.text();
  if (text.length > max) throw new HttpError(413, 'Requisição grande demais');
  try { return text ? JSON.parse(text) : {}; } catch { throw new HttpError(400, 'JSON inválido'); }
}

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Envolve um handler e transforma erros em respostas JSON
export const handle = fn => async ctx => {
  try { return await fn(ctx); }
  catch (e) {
    if (e instanceof HttpError) return fail(e.status, e.message);
    console.error(e && e.stack || e);
    return fail(500, 'Erro interno. Tente de novo em instantes.');
  }
};

const ALPHA = 'abcdefghijkmnopqrstuvwxyz23456789';
export const rid = (n = 10) => {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return [...b].map(x => ALPHA[x % ALPHA.length]).join('');
};
export const token = () => {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export const now = () => new Date().toISOString();
export const digits = s => String(s ?? '').replace(/\D/g, '');
export const round2 = n => Math.round((+n + Number.EPSILON) * 100) / 100;
export const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);

// Data de hoje em Três Lagoas (America/Campo_Grande), formato AAAA-MM-DD
export function todayBR(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 864e5);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Campo_Grande' }).format(d);
}
export function addDaysISO(isoDate, n) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}
export const dowISO = isoDate => { const [y, m, d] = isoDate.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };

// Compara dois textos em tempo constante
export function safeEqual(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || !b || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function validCPF(v) {
  const c = digits(v);
  if (c.length === 14) return validCNPJ(c);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const calc = n => { let s = 0; for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return calc(9) === +c[9] && calc(10) === +c[10];
}
function validCNPJ(c) {
  if (/^(\d)\1+$/.test(c)) return false;
  const calc = n => { const w = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; let s = 0; for (let i = 0; i < n; i++) s += +c[i] * w[i]; const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return calc(12) === +c[12] && calc(13) === +c[13];
}
