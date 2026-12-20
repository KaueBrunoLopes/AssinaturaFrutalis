// GET /api/admin/state: tudo que o painel precisa
import { json, handle } from '../../_lib/util.js';
import { getCfg, listSubs, getMarks, listPayments } from '../../_lib/db.js';

export const onRequestGet = handle(async ({ env, data }) => {
  const [cfg, subs, marks, payments, errs] = await Promise.all([
    getCfg(env), listSubs(env), getMarks(env), listPayments(env),
    env.DB.prepare('SELECT COUNT(*) AS n FROM events WHERE error IS NOT NULL').first()
  ]);
  return json({ ok: true, me: data.admin, cfg, subs, ost: marks.ost, sent: marks.sent, payments: payments.slice(0, 500), eventErrors: errs?.n || 0 });
});
