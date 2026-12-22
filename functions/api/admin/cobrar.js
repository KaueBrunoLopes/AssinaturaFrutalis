// POST /api/admin/cobrar: gera no Asaas a cobrança recorrente de um assinante cadastrado pelo painel
// e devolve o link de pagamento para enviar no WhatsApp.
import { json, body, handle, HttpError, validCPF } from '../../_lib/util.js';
import { getCfg, getSub, saveSub, monthlyValue, audit } from '../../_lib/db.js';
import { startBilling, startOneTime } from '../../_lib/billing.js';

export const onRequestPost = handle(async ({ request, env, data }) => {
  const b = await body(request, 5000);
  const s = await getSub(env, String(b.id || ''));
  if (!s) throw new HttpError(404, 'Assinante não encontrado');
  if ((s.asaas?.subscription && !s.asaasClosed) || (s.kind === 'avulsa' && s.asaas?.payment && s.status !== 'cancelada')) throw new HttpError(400, 'Esse cadastro já tem cobrança no Asaas');
  if (!validCPF(s.cpf)) throw new HttpError(400, 'Cadastre um CPF válido antes de gerar a cobrança');
  if (s.phone?.length < 10) throw new HttpError(400, 'Cadastre o WhatsApp com DDD');
  const cfg = await getCfg(env);
  s.pay = b.pay === 'cartao' ? 'cartao' : 'pix';
  s.value = monthlyValue(cfg, s.plan, s.freq);
  if (s.asaasClosed) { s.asaas = { customer: s.asaas.customer }; delete s.asaasClosed; }
  const url = s.kind === 'avulsa' ? await startOneTime(env, request, cfg, s, s.value) : await startBilling(env, request, cfg, s, s.value);
  if (s.status !== 'ativa') s.status = 'pendente';
  s.payStatus = 'aguardando';
  await saveSub(env, s);
  await audit(env, data.admin, 'cobranca-gerada', s.id, { pay: s.pay, value: s.value });
  return json({ ok: true, url, sub: s });
});
