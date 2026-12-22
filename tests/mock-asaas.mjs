// Servidor falso do Asaas para testes locais
import http from 'node:http';
const log = [];
let n = 0;
const subs = {};
const server = http.createServer(async (req, res) => {
  let b = ''; for await (const c of req) b += c;
  const body = b ? JSON.parse(b) : null;
  log.push({ method: req.method, url: req.url, body, token: req.headers['access_token'], ua: req.headers['user-agent'] });
  const send = (code, j) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(j)); };
  const u = req.url;
  if (u === '/__log') return send(200, log);
  if (req.headers['access_token'] !== 'test_key') return send(401, { errors: [{ description: 'chave inválida' }] });
  if (req.method === 'POST' && u === '/v3/customers') return send(200, { id: 'cus_' + (++n), ...body });
  if (req.method === 'POST' && u === '/v3/subscriptions') {
    if (body.pixAutomaticAuthorizationMode && process.env.NO_PIXAUTO) return send(400, { errors: [{ description: 'Pix Automático indisponível' }] });
    const id = 'sub_' + (++n); subs[id] = body; return send(200, { id, ...body, pixAutomaticAuthorizationMode: body.pixAutomaticAuthorizationMode || 'OPTIONAL', status: 'ACTIVE' });
  }
  let m;
  if (req.method === 'GET' && (m = u.match(/^\/v3\/subscriptions\/(sub_\d+)\/payments/))) return send(200, { data: [{ id: 'pay_' + m[1], dueDate: '2026-12-20', invoiceUrl: 'https://www.asaas.com/i/' + m[1] }] });
  if (req.method === 'POST' && u === '/v3/payments') { const id = 'pay_' + (++n); return send(200, { id, ...body, status: 'PENDING', invoiceUrl: 'https://www.asaas.com/i/' + id }); }
  if (req.method === 'DELETE' && (m = u.match(/^\/v3\/payments\/(pay_\d+)$/))) return send(200, { deleted: true, id: m[1] });
  if (req.method === 'POST' && u === '/v3/checkouts') return send(200, { id: 'chk-' + (++n) });
  if (req.method === 'PUT' && (m = u.match(/^\/v3\/subscriptions\/(sub_\d+)$/))) return send(200, { id: m[1], ...body });
  if (req.method === 'DELETE' && (m = u.match(/^\/v3\/subscriptions\/(sub_\d+)$/))) return send(200, { deleted: true, id: m[1] });
  send(404, { errors: [{ description: 'rota não simulada ' + u }] });
});
server.listen(8789, '127.0.0.1', () => console.log('mock asaas on 8789'));
