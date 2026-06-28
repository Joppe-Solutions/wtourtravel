-- Posição em tempo real do motorista (monitoramento)
CREATE TABLE IF NOT EXISTS motorista_localizacoes (
  motorista_id INTEGER PRIMARY KEY REFERENCES motoristas(id) ON DELETE CASCADE,
  reserva_id INTEGER REFERENCES reservas_operacionais(id) ON DELETE SET NULL,
  lat DOUBLE PRECISION NOT NULL,
  lon DOUBLE PRECISION NOT NULL,
  accuracy DOUBLE PRECISION,
  heading DOUBLE PRECISION,
  speed DOUBLE PRECISION,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_motorista_localizacoes_atualizado
  ON motorista_localizacoes (atualizado_em DESC);
