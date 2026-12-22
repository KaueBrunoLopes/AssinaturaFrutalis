// Inscritos da lista de pré-lançamento, gravados pelo site da pasta lista/ neste mesmo banco.
// Aqui a tabela só precisa existir para entrar nos backups (mesmo formato da migração 0002).
export const ensureLeads = env => env.DB.prepare(`CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, source TEXT,
  consent_text TEXT NOT NULL, consent_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`).run();
