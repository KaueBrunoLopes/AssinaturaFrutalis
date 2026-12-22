// Utilitários da lista (o site é independente da plataforma)
export const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Envolve um handler e transforma erros em respostas JSON
export const handle = fn => async ctx => {
  try { return await fn(ctx); }
  catch (e) {
    if (e instanceof HttpError) return json({ ok: false, error: e.message }, e.status);
    console.error(e && e.stack || e);
    return json({ ok: false, error: 'Não foi possível salvar agora. Tente de novo em instantes.' }, 500);
  }
};

export async function body(request, max) {
  const text = await request.text();
  if (text.length > max) throw new HttpError(413, 'Requisição grande demais');
  let b; try { b = JSON.parse(text); } catch { /* tratado abaixo */ }
  if (!b || typeof b !== 'object') throw new HttpError(400, 'Requisição inválida');
  return b;
}

const ALPHA = 'abcdefghijkmnopqrstuvwxyz23456789';
export const rid = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => ALPHA[x % ALPHA.length]).join('');
export const now = () => new Date().toISOString();
export const digits = s => String(s ?? '').replace(/\D/g, '');
export const str = (v, max) => String(v ?? '').trim().slice(0, max);
