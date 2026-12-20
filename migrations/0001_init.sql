-- Frutalis: banco de dados (Cloudflare D1 / SQLite)

-- Assinantes. "data" guarda o registro completo em JSON; as colunas ao lado servem para busca.
CREATE TABLE IF NOT EXISTS subs (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  phone TEXT,
  token TEXT UNIQUE,
  asaas_customer TEXT,
  asaas_subscription TEXT,
  asaas_checkout TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS subs_customer ON subs(asaas_customer);
CREATE INDEX IF NOT EXISTS subs_subscription ON subs(asaas_subscription);
CREATE INDEX IF NOT EXISTS subs_checkout ON subs(asaas_checkout);

-- Cobranças vindas do Asaas
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  sub_id TEXT,
  status TEXT,
  value REAL,
  due_date TEXT,
  paid_at TEXT,
  invoice_url TEXT,
  data TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS payments_sub ON payments(sub_id);

-- Marcações do painel: status de cada pedido (ost) e mensagens enviadas (sent)
CREATE TABLE IF NOT EXISTS marks (
  kind TEXT NOT NULL,
  id TEXT NOT NULL,
  value TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (kind, id)
);

-- Configurações (pacotes, preços, dias, bairros, mensagens)
CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Eventos recebidos do Asaas (cada evento é processado uma única vez)
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  type TEXT,
  payload TEXT,
  received_at TEXT NOT NULL,
  error TEXT
);

-- Histórico de alterações
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  who TEXT,
  action TEXT,
  ref TEXT,
  detail TEXT
);
