-- =============================================================
-- MIGRAÇÃO v2: Monitoramento — migra checkpoints para
-- reservas_operacionais (modelo real do sistema).
-- =============================================================

-- Cria tabela de checkpoints vinculada a reservas_operacionais
CREATE TABLE IF NOT EXISTS reserva_checkpoints (
    id            SERIAL PRIMARY KEY,
    reserva_id    INTEGER NOT NULL REFERENCES reservas_operacionais(id) ON DELETE CASCADE,
    stage         VARCHAR(50)  NOT NULL,
    label         VARCHAR(150) NOT NULL,
    occurred_at   TIMESTAMPTZ,
    source        VARCHAR(20)  NOT NULL DEFAULT 'mobile_app',
    lat           DOUBLE PRECISION,
    lon           DOUBLE PRECISION,
    accuracy      DOUBLE PRECISION,
    evidence      JSONB,
    criado_em     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reserva_checkpoints_reserva_id
    ON reserva_checkpoints(reserva_id);

CREATE INDEX IF NOT EXISTS idx_reserva_checkpoints_occurred_at
    ON reserva_checkpoints(occurred_at)
    WHERE occurred_at IS NOT NULL;

-- =============================================================
-- ROLLBACK
-- =============================================================
-- DROP TABLE IF EXISTS reserva_checkpoints;
