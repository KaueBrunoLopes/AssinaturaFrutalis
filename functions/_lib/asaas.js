// Cliente da API do Asaas (produção por padrão)
import { HttpError } from './util.js';

const BASE = 'https://api.asaas.com/v3';

export async function asaas(env, method, path, payload) {
  if (!env.ASAAS_API_KEY) throw new HttpError(503, 'Pagamento ainda não configurado. Fale com a Frutalis no WhatsApp.');
  const res = await fetch((env.ASAAS_BASE || BASE) + path, {
    method,
    headers: {
      'content-type': 'application/json',
      'access_token': env.ASAAS_API_KEY,
      'user-agent': 'frutalis-assinaturas/1.0'
    },
    body: payload ? JSON.stringify(payload) : undefined
  });
  const text = await res.text();
  let data; try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text.slice(0, 500) }; }
  if (!res.ok) {
    const msg = data?.errors?.map(e => e.description).join(' ') || `Asaas respondeu ${res.status}`;
    const err = new HttpError(res.status >= 500 ? 502 : 400, msg);
    err.asaas = data; err.asaasStatus = res.status;
    throw err;
  }
  return data;
}

// Todas as cobranças são mensais. A frequência de entrega (semanal, quinzenal, mensal)
// só muda o valor mensal. Assim o Pix Automático funciona em todas as frequências
// (o Asaas não oferece Pix Automático em ciclo quinzenal).
export const CYCLE = 'MONTHLY';

export function describe(cfg, s) {
  const p = cfg.plans[s.plan], f = cfg.freq[s.freq];
  return `${p.name} · entregas ${f.label.toLowerCase()} (${f.perMonth}x por mês)`.slice(0, 480);
}
