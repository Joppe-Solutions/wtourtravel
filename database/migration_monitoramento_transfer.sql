-- =============================================================
-- MIGRAÇÃO: Monitoramento de Transfer
-- Adiciona motorista, status operacional e checkpoints GPS
-- ao modelo Transfer para suportar a página de monitoramento.
-- =============================================================

-- 1. Vincula motorista ao transfer
ALTER TABLE transfers
    ADD COLUMN IF NOT EXISTS motorista_id INTEGER REFERENCES motoristas(id) ON DELETE SET NULL;

-- 2. Status operacional da corrida
--    Valores possíveis: 'scheduled' | 'in_progress' | 'finished'
--    O status 'delayed' é derivado em runtime (não persiste), igual
--    ao comportamento da aplicação de origem.
ALTER TABLE transfers
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'scheduled';

-- 3. Tabela de checkpoints GPS enviados pelo app mobile do motorista
CREATE TABLE IF NOT EXISTS transfer_checkpoints (
    id            SERIAL PRIMARY KEY,
    transfer_id   INTEGER NOT NULL REFERENCES transfers(id) ON DELETE CASCADE,

    -- Identificador semântico do ponto da jornada
    -- Valores esperados: heading_pickup | arrived_pickup | passenger_onboard
    --                    heading_destination | arrived_destination
    stage         VARCHAR(50) NOT NULL,

    -- Rótulo legível exibido na timeline (ex.: "Saindo para embarque")
    label         VARCHAR(150) NOT NULL,

    -- Preenchido quando o motorista confirma o checkpoint no app
    occurred_at   TIMESTAMPTZ,

    -- Fonte do evento; 'mobile_app' para GPS real, 'manual' para edição
    source        VARCHAR(20) NOT NULL DEFAULT 'mobile_app',

    -- Coordenadas GPS capturadas no momento da confirmação
    lat           DOUBLE PRECISION,
    lon           DOUBLE PRECISION,

    -- Precisão do GPS em metros (opcional)
    accuracy      DOUBLE PRECISION,

    -- JSON com evidências (fotos, observações)
    -- Estrutura esperada: { photo_url?: string, photo_urls?: string[], note?: string }
    evidence      JSONB,

    criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transfer_checkpoints_transfer_id
    ON transfer_checkpoints(transfer_id);

CREATE INDEX IF NOT EXISTS idx_transfer_checkpoints_occurred_at
    ON transfer_checkpoints(occurred_at)
    WHERE occurred_at IS NOT NULL;

-- =============================================================
-- ROLLBACK (descomente se precisar reverter)
-- =============================================================
-- DROP TABLE IF EXISTS transfer_checkpoints;
-- ALTER TABLE transfers DROP COLUMN IF EXISTS status;
-- ALTER TABLE transfers DROP COLUMN IF EXISTS motorista_id;
