-- Configuração singleton da empresa (dados + branding)
CREATE TABLE IF NOT EXISTS configuracao_empresa (
  id SERIAL PRIMARY KEY,
  nome_empresa VARCHAR(200),
  cnpj VARCHAR(20),
  email VARCHAR(200),
  telefone VARCHAR(50),
  endereco TEXT,
  cor_primaria VARCHAR(20) DEFAULT '#4f46e5',
  cor_secundaria VARCHAR(20) DEFAULT '#312e81',
  tema VARCHAR(10) DEFAULT 'light',
  logo_data TEXT,
  favicon_data TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO configuracao_empresa (nome_empresa)
SELECT 'Sistema de Cadastro'
WHERE NOT EXISTS (SELECT 1 FROM configuracao_empresa LIMIT 1);
