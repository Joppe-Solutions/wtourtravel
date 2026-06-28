-- =============================================================
-- MIGRATION: Criação da tabela cadastro_itinerarios
-- Tabela independente — NÃO relacionada à tabela itinerarios
-- (que armazena passeios privativos)
-- =============================================================
 
CREATE TABLE IF NOT EXISTS cadastro_itinerarios (
    id             SERIAL PRIMARY KEY,
    nome           VARCHAR(150) NOT NULL,
    classificacao  VARCHAR(50),   -- 'ingresso' | 'passeio' | 'restaurante'
    guia_id        INT REFERENCES guias(id) ON DELETE SET NULL,
    total_horas    DECIMAL(5,2),
    descricao      TEXT,
    criado_em      TIMESTAMP NOT NULL DEFAULT NOW()
);