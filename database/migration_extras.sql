-- Cadastro de extras e itens por reserva operacional

CREATE TABLE IF NOT EXISTS extras (
    id          SERIAL PRIMARY KEY,
    nome        VARCHAR(150) NOT NULL,
    descricao   TEXT,
    valor       DECIMAL(10, 2) NOT NULL DEFAULT 0,
    ativo       BOOLEAN NOT NULL DEFAULT true,
    ordem       INTEGER NOT NULL DEFAULT 0,
    criado_em   TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT extras_nome_unique UNIQUE (nome)
);

CREATE TABLE IF NOT EXISTS reserva_extra_itens (
    id                      SERIAL PRIMARY KEY,
    reserva_id              INTEGER NOT NULL REFERENCES reservas_operacionais(id) ON DELETE CASCADE,
    extra_id                INTEGER NOT NULL REFERENCES extras(id),
    quantidade              INTEGER NOT NULL DEFAULT 1,
    valor_unitario_centavos INTEGER NOT NULL DEFAULT 0,
    UNIQUE (reserva_id, extra_id)
);

-- Seed inicial (opcional)
INSERT INTO extras (nome, descricao, valor, ordem) VALUES
  ('Cadeirinha bebê', 'Cadeirinha para crianças', 50.00, 1),
  ('Wi-Fi', 'Internet a bordo', 30.00, 2),
  ('Água', 'Água mineral', 15.00, 3),
  ('Ar-condicionado garantido', 'Veículo com ar-condicionado', 0.00, 4)
ON CONFLICT (nome) DO NOTHING;
