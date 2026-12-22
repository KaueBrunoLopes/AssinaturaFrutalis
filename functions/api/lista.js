// POST /api/lista: inscrição na lista de pré-lançamento
import { json, body, handle, HttpError, digits, str } from '../_lib/util.js';
import { saveLead, listaAberta } from '../_lib/leads.js';

export const onRequestPost = handle(async ({ request, env }) => {
  if (!listaAberta()) throw new HttpError(410, 'A lista com desconto já fechou.');
  const b = await body(request, 5_000);
  if (b.site) throw new HttpError(400, 'Requisição inválida'); // campo isca contra robôs
  let phone = digits(b.phone);
  if (phone.length > 11 && phone.startsWith('55')) phone = phone.slice(2);
  const l = { name: str(b.name, 120), email: str(b.email, 160).toLowerCase(), phone, source: str(b.source, 80) };

  const miss = [];
  if (l.name.length < 2) miss.push('nome');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(l.email)) miss.push('e-mail');
  if (!/^[1-9]{2}\d{8,9}$/.test(l.phone)) miss.push('WhatsApp com DDD');
  if (miss.length) throw new HttpError(400, 'Confira: ' + miss.join(', '));
  if (b.consent !== true) throw new HttpError(400, 'Marque a caixa para podermos avisar você');

  await saveLead(env, l);
  return json({ ok: true });
});
