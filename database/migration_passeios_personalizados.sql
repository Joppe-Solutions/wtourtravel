-- =============================================================
-- MIGRATION: Passeios Personalizados
-- Nova funcionalidade derivada de Passeios Privativos,
-- SEM vínculo com a tabela "passeios" (sem "Passeio Contratado").
-- O cálculo de valores usa os campos de valor do cadastro_itinerarios.
-- =============================================================

-- Tabela principal de passeios personalizados
CREATE TABLE IF NOT EXISTS passeios_personalizados (
    id                      SERIAL PRIMARY KEY,
    nome                    VARCHAR(150),
    descricao               TEXT,
    data_hora               TIMESTAMP NOT NULL,
    status                  VARCHAR(30) DEFAULT 'Planejado',
    observacoes             TEXT,
    passageiro_id           INT REFERENCES passageiros(id) ON DELETE SET NULL,
    categoria_veiculo_id    INT REFERENCES categorias_veiculo(id) ON DELETE SET NULL,
    guia_id                 INT REFERENCES guias(id) ON DELETE SET NULL,
    guia_valor_horario_id   INT REFERENCES guia_valores_horario(id) ON DELETE SET NULL,
    guia_horario_apresentacao TIME,
    tarifa_id               INT REFERENCES tarifas(id) ON DELETE SET NULL,
    quantidade_adultos      INT DEFAULT 0,
    quantidade_criancas     INT DEFAULT 0,
    quantidade_idosos       INT DEFAULT 0,
    operador_id             INT REFERENCES funcionarios(id) ON DELETE SET NULL,
    forma_pagamento         VARCHAR(50),
    modalidade_pagamento    VARCHAR(30),
    data_pagamento          DATE,
    numero_parcelas         INT,
    valor_parcela           DECIMAL(10,2),
    comprovante_pagamento   TEXT,
    status_aprovacao        VARCHAR(20) DEFAULT 'Pendente',
    motivo_negacao          TEXT,
    local_embarque          VARCHAR(100),
    local_desembarque       VARCHAR(100),
    observacoes_embarque    TEXT,
    criado_em               TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Junção N:N: passeio personalizado ↔ cadastro_itinerarios
CREATE TABLE IF NOT EXISTS passeio_personalizado_itinerario_itens (
    id                          SERIAL PRIMARY KEY,
    passeio_personalizado_id    INT NOT NULL REFERENCES passeios_personalizados(id) ON DELETE CASCADE,
    itinerario_id               INT NOT NULL REFERENCES cadastro_itinerarios(id) ON DELETE CASCADE,
    ordem                       INT NOT NULL DEFAULT 0,
    criado_em                   TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (passeio_personalizado_id, itinerario_id)
);

-- Junção N:N: passeio personalizado ↔ restaurantes_bares
CREATE TABLE IF NOT EXISTS passeio_personalizado_restaurante_itens (
    id                          SERIAL PRIMARY KEY,
    passeio_personalizado_id    INT NOT NULL REFERENCES passeios_personalizados(id) ON DELETE CASCADE,
    restaurante_id              INT NOT NULL REFERENCES restaurantes_bares(id) ON DELETE CASCADE,
    criado_em                   TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (passeio_personalizado_id, restaurante_id)
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_pp_passageiro        ON passeios_personalizados(passageiro_id);
CREATE INDEX IF NOT EXISTS idx_pp_categoria_veiculo ON passeios_personalizados(categoria_veiculo_id);
CREATE INDEX IF NOT EXISTS idx_pp_guia              ON passeios_personalizados(guia_id);
CREATE INDEX IF NOT EXISTS idx_pp_tarifa            ON passeios_personalizados(tarifa_id);
CREATE INDEX IF NOT EXISTS idx_pp_operador          ON passeios_personalizados(operador_id);
CREATE INDEX IF NOT EXISTS idx_pp_status_aprov      ON passeios_personalizados(status_aprovacao);
CREATE INDEX IF NOT EXISTS idx_pp_itinerario_itens_pp  ON passeio_personalizado_itinerario_itens(passeio_personalizado_id);
CREATE INDEX IF NOT EXISTS idx_pp_itinerario_itens_it  ON passeio_personalizado_itinerario_itens(itinerario_id);
CREATE INDEX IF NOT EXISTS idx_pp_restaurante_itens_pp ON passeio_personalizado_restaurante_itens(passeio_personalizado_id);
