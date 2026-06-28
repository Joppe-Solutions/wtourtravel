-- migration_passeio_privativo_v2.sql
-- Adiciona campos de embarque/desembarque, horário de apresentação do guia
-- e tabela de junção para itinerários do passeio (cadastro_itinerarios).

-- 1. Novos campos na tabela reservas_operacionais
ALTER TABLE reservas_operacionais
  ADD COLUMN IF NOT EXISTS guia_horario_apresentacao TIME,
  ADD COLUMN IF NOT EXISTS local_embarque            VARCHAR(100),
  ADD COLUMN IF NOT EXISTS local_desembarque         VARCHAR(100),
  ADD COLUMN IF NOT EXISTS observacoes_embarque      TEXT;

-- 2. Tabela de junção: passeio privativo ↔ cadastro_itinerarios
CREATE TABLE IF NOT EXISTS reserva_itinerario_itens (
  id              SERIAL PRIMARY KEY,
  reserva_id      INTEGER NOT NULL REFERENCES reservas_operacionais(id) ON DELETE CASCADE,
  itinerario_id   INTEGER NOT NULL REFERENCES cadastro_itinerarios(id)  ON DELETE CASCADE,
  ordem           INTEGER NOT NULL DEFAULT 0,
  criado_em       TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (reserva_id, itinerario_id)
);

CREATE INDEX IF NOT EXISTS idx_reserva_itinerario_itens_reserva
  ON reserva_itinerario_itens(reserva_id);