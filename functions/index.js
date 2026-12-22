// Página inicial. Com PRELANCAMENTO = "1", quem abre o domínio vê a página de pré-lançamento.
// O link pessoal do assinante (?conta=...) e a prévia da equipe (?plataforma) continuam abrindo a plataforma.
export async function onRequest({ request, env, next }) {
  const u = new URL(request.url);
  if (env.PRELANCAMENTO !== '1' || u.searchParams.has('conta') || u.searchParams.has('plataforma')) return next();
  return env.ASSETS.fetch(new Request(new URL('/em-breve/', u), request));
}
