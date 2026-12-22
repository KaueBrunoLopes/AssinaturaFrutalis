# Frutalis · plataforma de assinaturas

Site de vendas, checkout recorrente (Asaas: Pix Automático e cartão), área do assinante e painel de controle.
Uma solução Tooru.

## Como funciona

| Parte | Onde fica |
| --- | --- |
| Site, área do assinante e painel | `public/` (Cloudflare Pages) |
| API | `functions/` (Cloudflare Pages Functions) |
| Banco de dados | Cloudflare D1 `frutalis` (tabelas em `migrations/`) |
| Pagamentos | Asaas, ambiente de produção |
| Backup diário | `backup-worker/` (Worker com agendamento, grava no R2 `frutalis-backups`) |
| Login do painel | Cloudflare Access (código enviado por e-mail) |

Fluxo de uma assinatura:

1. O cliente escolhe pacote, frequência e dia e informa nome, WhatsApp, CPF e endereço.
2. A API cria o cliente no Asaas e a cobrança recorrente **mensal**:
   - **Pix Automático:** assinatura `PIX` com `pixAutomaticAuthorizationMode: REQUIRED`. O cliente paga o QR Code da primeira cobrança e autoriza os débitos no app do banco. Se a conta ainda não tiver Pix Automático liberado, a assinatura é criada como Pix comum e o Asaas oferece o automático quando puder.
   - **Cartão:** Checkout recorrente do Asaas. O cliente digita o cartão no site do Asaas, nunca aqui.
3. Os avisos do Asaas (webhook) ativam a assinatura, registram pagamentos e marcam atrasos.
4. O cliente volta para `frutalis.com.br/?conta=...`, o link pessoal dele, onde vê entregas, pagamentos e pode pular uma entrega.

A frequência de entrega (semanal, quinzenal ou mensal) só muda o valor do mês. A cobrança é sempre mensal, porque o Asaas não oferece Pix Automático em ciclo quinzenal e porque assim há menos tarifas.

## Backups (três camadas)

1. **D1 Time Travel:** o banco guarda sozinho o histórico e pode voltar a qualquer minuto dos últimos 30 dias (7 dias no plano gratuito do Workers, 30 no plano pago de US$ 5/mês).
2. **Cópia diária no R2:** todo dia às 02:00 o `backup-worker` salva o banco inteiro em `diario/AAAA-MM-DD.json` (guarda 90 dias) e, aos domingos, em `semanal/`.
3. **Asaas:** clientes, assinaturas e cobranças também ficam no Asaas.

No painel, em **Configurações > Backups**, dá para baixar uma cópia na hora ou restaurar um arquivo. Antes de restaurar, o estado atual é salvo em `antes-de-restaurar/` no R2.

Para voltar o banco a um momento exato (Time Travel), com o Wrangler:

```
npx wrangler d1 time-travel restore frutalis --timestamp=2026-12-20T15:00:00-04:00
```

## Colocar no ar (passo a passo)

### 1. Cloudflare e domínio
1. Crie a conta em dash.cloudflare.com e adicione o domínio `frutalis.com.br` (plano Free).
2. No Registro.br, troque os servidores DNS do domínio pelos dois que a Cloudflare mostrar. A troca leva de minutos a algumas horas.

### 2. Banco de dados e backups
1. **Storage & Databases > D1 > Create**: nome `frutalis`. O **Database ID** já está nos dois `wrangler.toml` (raiz e `backup-worker/`).
2. Abra o banco, vá em **Console**, cole o conteúdo de `migrations/0001_init.sql` e execute.
3. **R2 > Create bucket**: nome `frutalis-backups`.
4. Recomendado: plano **Workers Paid** (US$ 5/mês) para ter 30 dias de Time Travel.

### 3. Site
1. **Workers & Pages > Create > Pages > Connect to Git** e escolha este repositório.
2. Build command: vazio. Build output directory: `public`.
3. Em **Settings > Variables and Secrets** do projeto, crie como **Secret**:
   - `ASAAS_API_KEY`: chave de produção do Asaas (Asaas > Integrações > Chaves de API).
   - `ASAAS_WEBHOOK_TOKEN`: um texto aleatório longo que você inventa (32+ caracteres). Não use a chave de API.
   - `ACCESS_TEAM_DOMAIN` e `ACCESS_AUD`: vêm do passo 4.
4. Em **Custom domains**, adicione `frutalis.com.br` e `www.frutalis.com.br`.

### 4. Login do painel (Cloudflare Access)
1. **Zero Trust > Access > Applications > Add > Self-hosted**.
2. Domínio `frutalis.com.br` com os caminhos `admin` e `api/admin`.
3. Política: **Allow**, regra **Emails**, com os e-mails de quem pode entrar no painel. Método de login: código de uso único por e-mail.
4. Copie o **Application Audience (AUD) Tag** para `ACCESS_AUD`, e o domínio da equipe (ex.: `frutalis.cloudflareaccess.com`) para `ACCESS_TEAM_DOMAIN`.
5. Para entrar no painel: `frutalis.com.br/admin/`.

### 5. Asaas
1. **Minha conta > Informações**: cadastre o site `https://frutalis.com.br` (o Asaas só redireciona o cliente de volta para domínios cadastrados).
2. **Integrações > Webhooks > Adicionar**:
   - URL: `https://frutalis.com.br/api/asaas/webhook`
   - Token de autenticação: o mesmo `ASAAS_WEBHOOK_TOKEN`
   - Versão da API: v3, envio sequencial
   - Eventos: cobranças, assinaturas, checkout e Pix Automático.
3. Confira se a conta tem **Pix Automático** habilitado.

### 6. Backup diário
**Workers & Pages > Create > Import a repository**, escolha este repositório e use `backup-worker` como pasta raiz. O agendamento diário já está no `wrangler.toml`.

## Desenvolvimento local

```
npm install
npm run db:local
node tests/mock-asaas.mjs &      # Asaas falso na porta 8789
npm run dev                      # site em http://127.0.0.1:8788
npm test                         # 38 verificações de ponta a ponta
```

Crie um `.dev.vars` (não vai para o Git) com:

```
ASAAS_API_KEY=test_key
ASAAS_BASE=http://127.0.0.1:8789/v3
ASAAS_WEBHOOK_TOKEN=whtok_local_test_123456
DEV_ADMIN=1
SITE_URL=http://127.0.0.1:8788
```

O mesmo `public/app.js` roda como protótipo (dados de exemplo no navegador) quando a página não tem `<meta name="frutalis-mode" content="live">`.

## Página de pré-lançamento (lista de 2027)

- Página: `public/em-breve/index.html`. Enquanto `PRELANCAMENTO = "1"` no `wrangler.toml`, ela abre em `frutalis.com.br`. **No dia do lançamento, troque para `"0"`** e faça o deploy.
- Até lá, `functions/_middleware.js` manda para a lista quem não fez o login do painel, em qualquer endereço. A equipe entra em `frutalis.com.br/admin/` (depois do passo 4) e então vê a plataforma em `frutalis.com.br/?plataforma`. No Access, deixe a opção **Cookie Path Attribute** desligada, para o login valer no site todo.
- A lista fecha em 31/01/2027 às 23h59 (Três Lagoas). A página encerra o formulário e a API recusa novos cadastros. Para mudar a data, altere `FECHA` em `functions/_lib/leads.js` e em `public/em-breve/index.html`, além dos textos da página.
- Os inscritos ficam na tabela `leads` do D1. A API cria a tabela sozinha no primeiro cadastro, e ela entra nos backups.
- Ver, buscar, apagar e baixar a planilha: `frutalis.com.br/admin/lista/` (depois do passo 4). Antes disso, use o Console do D1: `SELECT name, email, phone, source, created_at FROM leads ORDER BY created_at DESC;`
- Para saber de onde veio cada inscrito, divulgue com `?utm_source=`, por exemplo `frutalis.com.br/?utm_source=instagram`.
- Só para colocar esta página no ar bastam os passos 1, 2 e 3 do guia acima. Os segredos do Asaas e do Access podem ficar para depois.
- Testes: `node tests/acesso.mjs` (sozinho) e `node tests/lista.mjs` (com `npm run dev` rodando).

## Créditos
Frutas e legumes 3D: Poly Haven (CC0). Uma solução Tooru.
