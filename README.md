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

### Caixa avulsa (caixa de teste)

Botão "Experimentar uma caixa" no site (`/#caixa`). O cliente escolhe o pacote e a data da entrega (só dias de entrega, a partir do prazo de preparo, até 45 dias) e paga uma vez, por Pix ou cartão (`POST /v3/payments` no Asaas, sem assinatura). O pedido é gravado com `kind: 'avulsa'` e entra na mesma esteira: Pedidos, Calendário, Produção e WhatsApp, só na data escolhida. Preço = preço por entrega do pacote + acréscimo (%) definido em Configurações, onde também dá para esconder a opção. No painel há o filtro "Caixas avulsas" e o botão "Nova caixa avulsa".

### Cupons de desconto

Criados em Configurações > Cupons: código, % ou valor fixo, se vale para assinatura, caixa avulsa ou ambas, validade, limite de usos e, na assinatura, se o desconto vale só na 1ª cobrança ou em todas. O cliente digita o código no resumo do pedido, e o servidor confere tudo de novo antes de cobrar. No caso da "1ª cobrança", quando o primeiro pagamento é confirmado a assinatura volta sozinha ao valor cheio no Asaas. Os usos são contados pelos próprios pedidos. A lista de cupons não aparece na configuração pública do site.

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
1. **Storage & Databases > D1 > Create**: nome `frutalis`. O **Database ID** já está em `wrangler.plataforma.toml` e em `backup-worker/wrangler.toml`.
2. Abra o banco, vá em **Console**, cole o conteúdo de `migrations/0001_init.sql` e execute.
3. **R2 > Create bucket**: nome `frutalis-backups`.
4. Recomendado: plano **Workers Paid** (US$ 5/mês) para ter 30 dias de Time Travel.

### 3. Site
> Enquanto a lista de 2027 estiver no ar, o `wrangler.toml` da raiz é o dela e o da plataforma fica em `wrangler.plataforma.toml`. No lançamento, a publicação da plataforma precisa ser preparada antes de seguir estes passos.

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

## Lista de pré-lançamento (site temporário)

A pasta `lista/` é um site separado da plataforma, publicado como Worker com arquivos estáticos em `frutalis2027.<conta>.workers.dev`. Ele não contém nenhum arquivo da plataforma, dos pacotes ou dos preços, e não depende do domínio, do R2, do Asaas nem do Access.

**Publicar:** Workers & Pages > Create application > GitHub, e escolha este repositório. Troque só o nome do projeto para `frutalis2027` (vira o endereço) e deixe o resto como está: sem build command, deploy command `npx wrangler deploy`, raiz `/`. O `wrangler.toml` da raiz publica apenas `lista/`, e cada mudança na `main` publica de novo.

**Ver os inscritos:** em Settings > Variables and Secrets, crie o segredo `SENHA_INSCRITOS` (tipo Secret, 12 caracteres ou mais) e clique em Deploy. Depois abra `/inscritos/`, com usuário `frutalis` e essa senha. Dá para buscar, chamar no WhatsApp, apagar e baixar a planilha.

- Os inscritos ficam na tabela `leads` do mesmo banco D1 da plataforma e entram nos backups dela.
- A lista fecha em 31/01/2027 às 23h59 (Três Lagoas). Para mudar, altere `FECHA` em `lista/src/leads.js` e em `lista/public/index.html`, além dos textos.
- Para saber de onde veio cada inscrito, divulgue com `?utm_source=`, por exemplo `https://<endereço>/?utm_source=instagram`.
- Teste: `npm run dev:lista` e, em outro terminal, `npm run test:lista`.

## Créditos
Frutas e legumes 3D: Poly Haven (CC0). Uma solução Tooru.
