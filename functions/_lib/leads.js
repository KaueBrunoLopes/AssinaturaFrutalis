// Lista de pré-lançamento: interessados com nome, e-mail e WhatsApp
import { rid, now } from './util.js';

// Mesmo texto que aparece ao lado da caixa de aceite em public/em-breve/index.html
export const CONSENT = 'Aceito receber novidades da Frutalis por WhatsApp e e-mail.';

// A lista com desconto fecha em 31/01/2027 às 23h59 de Três Lagoas (UTC-4).
// A mesma data está em public/em-breve/index.html; tests/lista.mjs confere se são iguais.
export const FECHA = '2027-02-01T04:00:00Z';
export const listaAberta = (quando = Date.now()) => quando < Date.parse(FECHA);

// Cria a tabela se a migração 0002 ainda não foi executada no banco
export const ensureLeads = env => env.DB.prepare(`CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, source TEXT,
  consent_text TEXT NOT NULL, consent_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`).run();

// Um cadastro por WhatsApp: quem se inscreve de novo só corrige o nome e o e-mail
export async function saveLead(env, l) {
  await ensureLeads(env);
  await env.DB.prepare(`INSERT INTO leads (id, name, email, phone, source, consent_text, consent_at, created_at, updated_at)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7, ?7)
    ON CONFLICT(phone) DO UPDATE SET name = excluded.name, email = excluded.email,
      consent_text = excluded.consent_text, consent_at = excluded.consent_at, updated_at = excluded.updated_at`)
    .bind(rid(10), l.name, l.email, l.phone, l.source || null, CONSENT, now()).run();
}

export async function listLeads(env) {
  await ensureLeads(env);
  const { results } = await env.DB.prepare('SELECT id, name, email, phone, source, consent_at, created_at FROM leads ORDER BY created_at DESC').all();
  return results;
}
