-- Cadastro de parceiros / OTAs e vínculo com reservas operacionais

CREATE TABLE IF NOT EXISTS parceiros (
    id          SERIAL PRIMARY KEY,
    nome        VARCHAR(150) NOT NULL,
    tipo        VARCHAR(30) NOT NULL DEFAULT 'OTA',
    codigo      VARCHAR(30) UNIQUE,
    email       VARCHAR(150),
    telefone    VARCHAR(30),
    observacao  TEXT,
    ativo       BOOLEAN NOT NULL DEFAULT true,
    criado_em   TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE reservas_operacionais
    ADD COLUMN IF NOT EXISTS parceiro_id INTEGER REFERENCES parceiros(id);

CREATE INDEX IF NOT EXISTS idx_reservas_operacionais_parceiro_id
    ON reservas_operacionais(parceiro_id);

INSERT INTO parceiros (nome, tipo, codigo) VALUES
    ('Mozio', 'OTA', 'MOZIO'),
    ('Booking.com', 'OTA', 'BOOKING'),
    ('Hotelbeds', 'OTA', 'HOTELBEDS'),
    ('Agência parceira', 'Agência', 'AGENCIA'),
    ('Hotel / concierge', 'Hotel', 'HOTEL')
ON CONFLICT (codigo) DO NOTHING;
