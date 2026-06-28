-- Migração: módulo de Reservas Operacionais (substitui Transfer dedicado)

CREATE TABLE IF NOT EXISTS reservas_operacionais (
    id                      SERIAL PRIMARY KEY,
    codigo                  VARCHAR(10) NOT NULL UNIQUE,
    status                  VARCHAR(20) NOT NULL DEFAULT 'draft',
    ultimo_status           VARCHAR(20),
    tipo_servico            VARCHAR(30) NOT NULL DEFAULT 'transfer_in',
    origem_reserva          VARCHAR(30) NOT NULL DEFAULT 'website',
    passageiro_id           INT NOT NULL REFERENCES passageiros(id),
    motorista_id            INT REFERENCES motoristas(id),
    veiculo_id              INT REFERENCES veiculos(id),
    categoria_veiculo_id    INT REFERENCES categorias_veiculo(id),
    passageiros             INT NOT NULL DEFAULT 1,
    bagagens                INT NOT NULL DEFAULT 0,
    inclui_volta            BOOLEAN NOT NULL DEFAULT FALSE,
    parceiro                VARCHAR(50),
    referencia_externa      VARCHAR(100),
    tipo_precificacao       VARCHAR(20) NOT NULL DEFAULT 'fixed',
    valor_centavos          INT,
    valor_volta_centavos    INT,
    valor_total_centavos    INT,
    horas_estimadas         DECIMAL(5, 1),
    km_estimados            DECIMAL(8, 1),
    moeda                   VARCHAR(10) NOT NULL DEFAULT 'brl',
    tipo_pagamento          VARCHAR(20) NOT NULL DEFAULT 'pix',
    observacao              TEXT,
    pedidos_especiais       TEXT,
    criado_em               TIMESTAMP NOT NULL DEFAULT NOW(),
    atualizado_em           TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reserva_rotas (
    id                  SERIAL PRIMARY KEY,
    reserva_id          INT NOT NULL REFERENCES reservas_operacionais(id) ON DELETE CASCADE,
    tipo_rota           VARCHAR(20) NOT NULL,
    grupo_rota          VARCHAR(20) NOT NULL,
    ordem               INT NOT NULL DEFAULT 0,
    cep                 VARCHAR(10),
    endereco            TEXT NOT NULL,
    numero              VARCHAR(20),
    complemento         TEXT,
    cidade              VARCHAR(100),
    estado              VARCHAR(2),
    pais                VARCHAR(5) DEFAULT 'BR',
    lat                 DECIMAL(10, 7),
    lon                 DECIMAL(10, 7),
    horario_embarque    TIMESTAMP,
    horario_volta       TIMESTAMP,
    numero_voo          VARCHAR(30),
    companhia_aerea     VARCHAR(50),
    criado_em           TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reservas_operacionais_status ON reservas_operacionais(status);
CREATE INDEX IF NOT EXISTS idx_reservas_operacionais_passageiro ON reservas_operacionais(passageiro_id);
CREATE INDEX IF NOT EXISTS idx_reserva_rotas_reserva ON reserva_rotas(reserva_id);
