// Site da lista de 2027. As páginas ficam em lista/public; aqui só a API e a área dos inscritos.
import { onRequestPost as inscrever } from './lista.js';
import { onRequest as porteiro } from './porteiro.js';
import { onRequestGet as listar, onRequestDelete as apagar } from './dados.js';
import { json } from './util.js';

const naoPermitido = () => json({ ok: false, error: 'Método não permitido' }, 405);

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url), ctx = { request, env };
    if (pathname === '/api/lista') return request.method === 'POST' ? inscrever(ctx) : naoPermitido();
    if (pathname === '/inscritos' || pathname.startsWith('/inscritos/')) {
      return porteiro({ ...ctx, next: () => {
        if (pathname !== '/inscritos/dados') return env.ASSETS.fetch(request);
        return request.method === 'GET' ? listar(ctx) : request.method === 'DELETE' ? apagar(ctx) : naoPermitido();
      } });
    }
    const r = await env.ASSETS.fetch(request);
    if (pathname !== '/' || r.status !== 200) return r;
    // A imagem de compartilhamento precisa do endereço completo, que depende da conta na Cloudflare
    return new Response((await r.text()).replaceAll('https://ENDERECO', new URL(request.url).origin), r);
  }
};
