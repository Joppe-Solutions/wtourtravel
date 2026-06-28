-- =============================================================
-- SCRIPT DE CRIAÇÃO DO BANCO DE DADOS - SISTEMA DE CADASTRO
-- Banco: PostgreSQL
-- Atualizado com todas as funcionalidades do sistema
-- =============================================================
 
-- Este comando só é necessário se você for criar o banco manualmente
-- (via psql, DBeaver, pgAdmin etc). Quando o banco sobe pelo Docker,
-- o próprio container já cria o banco automaticamente a partir da
-- variável POSTGRES_DB do docker-compose.yml, então esta linha NÃO
-- entra no arquivo executado pelo Docker.
--
-- CREATE DATABASE cadastro_sistema;
 
-- A partir daqui, todos os comandos devem ser executados DENTRO
-- do banco "cadastro_sistema" (no Docker isso já acontece sozinho).
 
-- =============================================================
-- TABELA 1: PASSAGEIROS
-- =============================================================
CREATE TABLE IF NOT EXISTS passageiros (
    id                            SERIAL PRIMARY KEY,
    nome                          VARCHAR(150) NOT NULL,
    email                         VARCHAR(150) UNIQUE,
    telefone                      VARCHAR(20),
    cpf                           VARCHAR(14) UNIQUE NOT NULL,
    rg                            VARCHAR(20),
    genero                        VARCHAR(20),
    nacionalidade                 VARCHAR(100) DEFAULT 'Brasileira',
    idioma                        VARCHAR(100),
    data_nascimento               DATE,
    endereco                      VARCHAR(255),
    cep                           VARCHAR(10),
    cidade                        VARCHAR(100),
    estado                        VARCHAR(2),
    contato_emergencia_nome       VARCHAR(150),
    contato_emergencia_telefone   VARCHAR(20),
    origem                        VARCHAR(50)  DEFAULT 'Cadastro Direto',
    status                        VARCHAR(20)  DEFAULT 'Ativo',
    status_vip                    VARCHAR(20)  DEFAULT 'Padrao',
    observacoes                   TEXT,
    criado_em                     TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 2: FORNECEDORES
-- =============================================================
CREATE TABLE IF NOT EXISTS fornecedores (
    id                  SERIAL PRIMARY KEY,
    razao_social        VARCHAR(150) NOT NULL,
    nome_fantasia       VARCHAR(150),
    cpf_cnpj            VARCHAR(18) UNIQUE NOT NULL,
    tipo_pessoa         VARCHAR(20) DEFAULT 'Jurídica',
    tipo                VARCHAR(50),
    inscricao_estadual  VARCHAR(20),
    email               VARCHAR(150),
    telefone            VARCHAR(20),
    contato_nome        VARCHAR(150),
    contato_telefone    VARCHAR(20),
    endereco            VARCHAR(255),
    cep                 VARCHAR(10),
    cidade              VARCHAR(100),
    estado              VARCHAR(2),
    site                VARCHAR(150),
    observacoes         TEXT,
    criado_em           TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 3: GUIAS
-- =============================================================
CREATE TABLE IF NOT EXISTS guias (
    id               SERIAL PRIMARY KEY,
    nome             VARCHAR(150) NOT NULL,
    email            VARCHAR(150) UNIQUE,
    telefone         VARCHAR(20),
    cpf              VARCHAR(14),
    experiencia      VARCHAR(255),
    idiomas          VARCHAR(255),
    especialidade    VARCHAR(150),
    diferencial      TEXT,
    disponibilidade  VARCHAR(50),
    cidade_atuacao   VARCHAR(100),
    origem           VARCHAR(100),
    avaliacao        DECIMAL(2,1),
    bio              TEXT,
    ativo            BOOLEAN DEFAULT true,
    criado_em        TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 4: GUIA_VALORES_HORARIO
-- =============================================================
CREATE TABLE IF NOT EXISTS guia_valores_horario (
    id         SERIAL PRIMARY KEY,
    guia_id    INT NOT NULL REFERENCES guias(id) ON DELETE CASCADE,
    horas      DECIMAL(5,1) NOT NULL,
    valor      DECIMAL(10,2) NOT NULL,
    criado_em  TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 5: MOTORISTAS
-- =============================================================
CREATE TABLE IF NOT EXISTS motoristas (
    id                SERIAL PRIMARY KEY,
    nome              VARCHAR(150) NOT NULL,
    cnh               VARCHAR(20) UNIQUE NOT NULL,
    categoria_cnh     VARCHAR(5),
    cnh_validade      DATE,
    cpf               VARCHAR(14),
    data_nascimento   DATE,
    telefone          VARCHAR(20),
    email             VARCHAR(150),
    endereco          VARCHAR(255),
    anos_experiencia  INT,
    veiculo_proprio   BOOLEAN DEFAULT false,
    observacoes       TEXT,
    criado_em         TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 6: CATEGORIAS DE VEÍCULO
-- =============================================================
CREATE TABLE IF NOT EXISTS categorias_veiculo (
    id         SERIAL PRIMARY KEY,
    nome       VARCHAR(150) NOT NULL,
    valor      DECIMAL(10,2),
    criado_em  TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 7: VEÍCULOS
-- =============================================================
CREATE TABLE IF NOT EXISTS veiculos (
    id                          SERIAL PRIMARY KEY,
    placa                       VARCHAR(10) UNIQUE NOT NULL,
    modelo                      VARCHAR(100) NOT NULL,
    marca                       VARCHAR(100),
    ano                         INT,
    cor                         VARCHAR(30),
    categoria_veiculo_id        INT REFERENCES categorias_veiculo(id) ON DELETE SET NULL,
    combustivel                 VARCHAR(30),
    consumo_medio               DECIMAL(5,2),
    capacidade                  INT,
    climatizado                 BOOLEAN DEFAULT true,
    quilometragem               INT,
    tipo_propriedade            VARCHAR(20) DEFAULT 'Próprio',
    seguro                      VARCHAR(50),
    possui_gnv                  BOOLEAN DEFAULT false,
    tamanho_cilindro_gnv        DECIMAL(5,1),
    data_ultima_inspecao_gnv    DATE,
    data_proxima_inspecao_gnv   DATE,
    possui_financiamento        BOOLEAN DEFAULT false,
    capacidade_porta_malas      INT,
    criado_em                   TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 8: PASSEIOS (Atrações turísticas)
-- =============================================================
CREATE TABLE IF NOT EXISTS passeios (
    id                  SERIAL PRIMARY KEY,
    nome                VARCHAR(150) NOT NULL,
    descricao           TEXT,
    endereco            VARCHAR(255) NOT NULL,
    bairro              VARCHAR(100) NOT NULL,
    cidade              VARCHAR(100) NOT NULL,
    estado              VARCHAR(2),
    cep                 VARCHAR(10),
    categoria           VARCHAR(50),
    duracao             VARCHAR(50),
    nivel_dificuldade   VARCHAR(20),
    capacidade_maxima   INT,
    inclui_transporte   BOOLEAN DEFAULT false,
    inclui_guia         BOOLEAN DEFAULT false,
    valor_adulto        DECIMAL(10,2) NOT NULL,
    valor_crianca       DECIMAL(10,2),
    valor_idoso         DECIMAL(10,2),
    fornecedor_id       INT REFERENCES fornecedores(id) ON DELETE SET NULL,
    observacoes         TEXT,
    criado_em           TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 9: TARIFAS
-- =============================================================
CREATE TABLE IF NOT EXISTS tarifas (
    id              SERIAL PRIMARY KEY,
    nome_tarifa     VARCHAR(150) NOT NULL,
    temporada       VARCHAR(100),
    valor_wtt       DECIMAL(10,2),
    valor_vendedor  DECIMAL(10,2),
    valor_gerente   DECIMAL(10,2),
    tipo_passeio    VARCHAR(50),
    ativa           BOOLEAN DEFAULT true,
    criado_em       TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 10: CARGOS
-- =============================================================
CREATE TABLE IF NOT EXISTS cargos (
    id            SERIAL PRIMARY KEY,
    nome          VARCHAR(150) NOT NULL,
    descricao     TEXT,
    salario_base  DECIMAL(10,2),
    nivel         VARCHAR(30),
    criado_em     TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 11: FUNCIONÁRIOS
-- =============================================================
CREATE TABLE IF NOT EXISTS funcionarios (
    id              SERIAL PRIMARY KEY,
    nome            VARCHAR(150) NOT NULL,
    cpf             VARCHAR(14) UNIQUE NOT NULL,
    email           VARCHAR(150) UNIQUE NOT NULL,
    telefone        VARCHAR(20),
    data_nascimento DATE,
    data_admissao   DATE NOT NULL,
    cargo_id        INT REFERENCES cargos(id) ON DELETE SET NULL,
    salario         DECIMAL(10,2),
    status          VARCHAR(20) DEFAULT 'Ativo',
    endereco        VARCHAR(255),
    criado_em       TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 12: ITINERARIOS (Passeios Privativos)
-- nome é opcional — o passageiro é identificado pela FK
-- Inclui campos de pagamento, operador e aprovação
-- =============================================================
CREATE TABLE IF NOT EXISTS itinerarios (
    id                    SERIAL PRIMARY KEY,
    nome                  VARCHAR(150),           -- opcional
    descricao             TEXT,
    data_hora             TIMESTAMP NOT NULL,
    status                VARCHAR(30) DEFAULT 'Planejado',
    observacoes           TEXT,
    passageiro_id         INT REFERENCES passageiros(id) ON DELETE SET NULL,
    categoria_veiculo_id  INT REFERENCES categorias_veiculo(id) ON DELETE SET NULL,
    guia_id               INT REFERENCES guias(id) ON DELETE SET NULL,
    guia_valor_horario_id INT REFERENCES guia_valores_horario(id) ON DELETE SET NULL,
    tarifa_id             INT REFERENCES tarifas(id) ON DELETE SET NULL,
    quantidade_adultos    INT DEFAULT 0,
    quantidade_criancas   INT DEFAULT 0,
    quantidade_idosos     INT DEFAULT 0,
    -- operador (funcionário com cargo OPERADOR)
    operador_id           INT REFERENCES funcionarios(id) ON DELETE SET NULL,
    -- pagamento
    forma_pagamento       VARCHAR(50),
    modalidade_pagamento  VARCHAR(30),
    data_pagamento        DATE,
    numero_parcelas       INT,
    valor_parcela         DECIMAL(10,2),
    comprovante_pagamento TEXT,
    -- aprovação (gerente)
    status_aprovacao      VARCHAR(20) DEFAULT 'Pendente',
    motivo_negacao        TEXT,
    criado_em             TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 13: ITINERARIO_PASSEIOS
-- Relação N:N entre itinerários e passeios (com ordem)
-- =============================================================
CREATE TABLE IF NOT EXISTS itinerario_passeios (
    id             SERIAL PRIMARY KEY,
    itinerario_id  INT NOT NULL REFERENCES itinerarios(id) ON DELETE CASCADE,
    passeio_id     INT NOT NULL REFERENCES passeios(id) ON DELETE CASCADE,
    ordem          INT NOT NULL,
    criado_em      TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (itinerario_id, ordem)
);
 
-- =============================================================
-- TABELA 14: RESTAURANTES E BARES
-- =============================================================
CREATE TABLE IF NOT EXISTS restaurantes_bares (
    id                    SERIAL PRIMARY KEY,
    nome                  VARCHAR(150) NOT NULL,
    tipo                  VARCHAR(50),
    endereco              VARCHAR(255),
    bairro                VARCHAR(100),
    cidade                VARCHAR(100),
    estado                VARCHAR(2),
    cep                   VARCHAR(10),
    telefone              VARCHAR(20),
    email                 VARCHAR(150),
    valor_adulto          DECIMAL(10,2),
    valor_crianca         DECIMAL(10,2),
    valor_idoso           DECIMAL(10,2),
    capacidade            INT,
    tipo_cozinha          VARCHAR(100),
    horario_funcionamento VARCHAR(100),
    observacoes           TEXT,
    criado_em             TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 15: ROTEIRO_RESTAURANTES
-- Relação N:N entre itinerários e restaurantes/bares
-- =============================================================
CREATE TABLE IF NOT EXISTS roteiro_restaurantes (
    id              SERIAL PRIMARY KEY,
    itinerario_id   INT NOT NULL REFERENCES itinerarios(id) ON DELETE CASCADE,
    restaurante_id  INT NOT NULL REFERENCES restaurantes_bares(id) ON DELETE CASCADE,
    criado_em       TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 16: USUÁRIOS
-- =============================================================
CREATE TABLE IF NOT EXISTS usuarios (
    id             SERIAL PRIMARY KEY,
    nome           VARCHAR(150) NOT NULL,
    login          VARCHAR(50) UNIQUE NOT NULL,
    senha_hash     VARCHAR(255) NOT NULL,
    email          VARCHAR(150) UNIQUE NOT NULL,
    funcionario_id INT REFERENCES funcionarios(id) ON DELETE SET NULL,
    perfil         VARCHAR(20) DEFAULT 'Operador',
    ativo          BOOLEAN DEFAULT true,
    criado_em      TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 17: REDEFINIÇÕES DE SENHA
-- =============================================================
CREATE TABLE IF NOT EXISTS redefinicoes_senha (
    id          SERIAL PRIMARY KEY,
    usuario_id  INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token       VARCHAR(255) UNIQUE NOT NULL,
    expira_em   TIMESTAMP NOT NULL,
    usado       BOOLEAN DEFAULT false,
    criado_em   TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 18: IMPOSTO_CONFIGURACAO
-- =============================================================
CREATE TABLE IF NOT EXISTS imposto_configuracao (
    id            SERIAL PRIMARY KEY,
    valor_imposto DECIMAL(5,2),
    valor_maquina DECIMAL(5,2),
    ativo         BOOLEAN DEFAULT true,
    atualizado_em TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 19: MANUTENÇÕES VEÍCULO
-- =============================================================
CREATE TABLE IF NOT EXISTS manutencoes_veiculo (
    id                              SERIAL PRIMARY KEY,
    numero_manutencao               VARCHAR(20) UNIQUE,
    veiculo_id                      INT REFERENCES veiculos(id) ON DELETE SET NULL,
    tipo_manutencao                 VARCHAR(30) NOT NULL,
    data_manutencao                 DATE NOT NULL,
    oficina                         VARCHAR(150),
    responsavel_servico             VARCHAR(150),
    descricao_problema              TEXT,
    servico_executado               TEXT,
    observacoes                     TEXT,
    valor_pecas                     DECIMAL(10,2),
    valor_mao_obra                  DECIMAL(10,2),
    outros_custos                   DECIMAL(10,2),
    valor_total                     DECIMAL(10,2),
    forma_pagamento                 VARCHAR(30),
    km_ultima_manutencao            INT,
    km_atual                        INT,
    proxima_revisao_km              INT,
    data_prevista_proxima_revisao   DATE,
    criado_em                       TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 20: RESERVAS
-- =============================================================
CREATE TABLE IF NOT EXISTS reservas (
    id                        SERIAL PRIMARY KEY,
    roteiro_id                INT NOT NULL REFERENCES itinerarios(id) ON DELETE CASCADE,
    passageiro_id             INT NOT NULL REFERENCES passageiros(id),
    vendedor_id               INT NOT NULL REFERENCES funcionarios(id),
    modalidade                VARCHAR(50) NOT NULL,
    origem                    VARCHAR(255),
    destino                   VARCHAR(255),
    veiculo_id                INT REFERENCES veiculos(id) ON DELETE SET NULL,
    nacionalidade_passageiro  VARCHAR(100),
    propriedade_veiculo       VARCHAR(50),
    total_passageiros         INT,
    quantidade_adultos        INT DEFAULT 0,
    quantidade_criancas       INT DEFAULT 0,
    faixa_etaria_criancas_de  INT,
    faixa_etaria_criancas_ate INT,
    quantidade_idosos         INT DEFAULT 0,
    faixa_etaria_idosos_de    INT,
    faixa_etaria_idosos_ate   INT,
    forma_pagamento           VARCHAR(50),
    criado_em                 TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 21: RESERVA_ATRACOES
-- =============================================================
CREATE TABLE IF NOT EXISTS reserva_atracoes (
    id          SERIAL PRIMARY KEY,
    reserva_id  INT NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
    atracao_id  INT NOT NULL REFERENCES passeios(id) ON DELETE CASCADE
);
 
-- =============================================================
-- TABELA 22: PASSEIOS_COMPARTILHADOS
-- Inclui campos de pagamento, operador e aprovação
-- =============================================================
CREATE TABLE IF NOT EXISTS passeios_compartilhados (
    id                       SERIAL PRIMARY KEY,
    passageiro_id            INT NOT NULL REFERENCES passageiros(id),
    atracao_id               INT NOT NULL REFERENCES passeios(id),
    tarifa_id                INT NOT NULL REFERENCES tarifas(id),
    quantidade_adultos       INT DEFAULT 0,
    quantidade_criancas      INT DEFAULT 0,
    quantidade_idosos        INT DEFAULT 0,
    subtotal_parcial_adulto  DECIMAL(10,2),
    subtotal_parcial_crianca DECIMAL(10,2),
    subtotal_parcial_idoso   DECIMAL(10,2),
    subtotal_final_adulto    DECIMAL(10,2),
    subtotal_final_crianca   DECIMAL(10,2),
    subtotal_final_idoso     DECIMAL(10,2),
    total_adultos            DECIMAL(10,2),
    total_criancas           DECIMAL(10,2),
    total_idosos             DECIMAL(10,2),
    valor_total              DECIMAL(10,2),
    -- operador (funcionário com cargo OPERADOR)
    operador_id              INT REFERENCES funcionarios(id) ON DELETE SET NULL,
    -- pagamento
    forma_pagamento          VARCHAR(50),
    modalidade_pagamento     VARCHAR(30),
    data_pagamento           DATE,
    numero_parcelas          INT,
    valor_parcela            DECIMAL(10,2),
    comprovante_pagamento    TEXT,
    -- aprovação (gerente)
    status_aprovacao         VARCHAR(20) DEFAULT 'Pendente',
    motivo_negacao           TEXT,
    criado_em                TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 23: TRANSFERS (novo módulo)
-- =============================================================
CREATE TABLE IF NOT EXISTS transfers (
    id                   SERIAL PRIMARY KEY,
    passageiro_id        INT NOT NULL REFERENCES passageiros(id),
    categoria_veiculo_id INT REFERENCES categorias_veiculo(id) ON DELETE SET NULL,
    data_hora            TIMESTAMP NOT NULL,
    local_partida        VARCHAR(255) NOT NULL,
    local_destino        VARCHAR(255) NOT NULL,
    criado_em            TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- TABELA 24: TRANSFER_PARADAS (novo módulo)
-- =============================================================
CREATE TABLE IF NOT EXISTS transfer_paradas (
    id          SERIAL PRIMARY KEY,
    transfer_id INT NOT NULL REFERENCES transfers(id) ON DELETE CASCADE,
    ordem       INT NOT NULL,
    endereco    VARCHAR(255) NOT NULL,
    criado_em   TIMESTAMP NOT NULL DEFAULT NOW()
);
 
-- =============================================================
-- ÍNDICES
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_passeios_fornecedor                     ON passeios(fornecedor_id);
CREATE INDEX IF NOT EXISTS idx_itinerario_passeios_itinerario          ON itinerario_passeios(itinerario_id);
CREATE INDEX IF NOT EXISTS idx_itinerario_passeios_passeio             ON itinerario_passeios(passeio_id);
CREATE INDEX IF NOT EXISTS idx_itinerarios_passageiro                  ON itinerarios(passageiro_id);
CREATE INDEX IF NOT EXISTS idx_itinerarios_categoria_veiculo           ON itinerarios(categoria_veiculo_id);
CREATE INDEX IF NOT EXISTS idx_itinerarios_guia                        ON itinerarios(guia_id);
CREATE INDEX IF NOT EXISTS idx_itinerarios_tarifa                      ON itinerarios(tarifa_id);
CREATE INDEX IF NOT EXISTS idx_itinerarios_operador                    ON itinerarios(operador_id);
CREATE INDEX IF NOT EXISTS idx_itinerarios_status_aprovacao            ON itinerarios(status_aprovacao);
CREATE INDEX IF NOT EXISTS idx_roteiro_restaurantes_itinerario         ON roteiro_restaurantes(itinerario_id);
CREATE INDEX IF NOT EXISTS idx_roteiro_restaurantes_restaurante        ON roteiro_restaurantes(restaurante_id);
CREATE INDEX IF NOT EXISTS idx_funcionarios_cargo                      ON funcionarios(cargo_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_funcionario                    ON usuarios(funcionario_id);
CREATE INDEX IF NOT EXISTS idx_redefinicoes_senha_usuario              ON redefinicoes_senha(usuario_id);
CREATE INDEX IF NOT EXISTS idx_manutencoes_veiculo                     ON manutencoes_veiculo(veiculo_id);
CREATE INDEX IF NOT EXISTS idx_veiculos_categoria                      ON veiculos(categoria_veiculo_id);
CREATE INDEX IF NOT EXISTS idx_guia_valores_guia                       ON guia_valores_horario(guia_id);
CREATE INDEX IF NOT EXISTS idx_reservas_roteiro                        ON reservas(roteiro_id);
CREATE INDEX IF NOT EXISTS idx_reservas_passageiro                     ON reservas(passageiro_id);
CREATE INDEX IF NOT EXISTS idx_reservas_vendedor                       ON reservas(vendedor_id);
CREATE INDEX IF NOT EXISTS idx_reserva_atracoes_reserva                ON reserva_atracoes(reserva_id);
CREATE INDEX IF NOT EXISTS idx_reserva_atracoes_atracao                ON reserva_atracoes(atracao_id);
CREATE INDEX IF NOT EXISTS idx_passeios_compartilhados_passageiro      ON passeios_compartilhados(passageiro_id);
CREATE INDEX IF NOT EXISTS idx_passeios_compartilhados_atracao         ON passeios_compartilhados(atracao_id);
CREATE INDEX IF NOT EXISTS idx_passeios_compartilhados_tarifa          ON passeios_compartilhados(tarifa_id);
CREATE INDEX IF NOT EXISTS idx_passeios_compartilhados_operador        ON passeios_compartilhados(operador_id);
CREATE INDEX IF NOT EXISTS idx_passeios_compartilhados_status_aprov    ON passeios_compartilhados(status_aprovacao);
CREATE INDEX IF NOT EXISTS idx_transfers_passageiro                    ON transfers(passageiro_id);
CREATE INDEX IF NOT EXISTS idx_transfers_categoria_veiculo             ON transfers(categoria_veiculo_id);
CREATE INDEX IF NOT EXISTS idx_transfer_paradas_transfer               ON transfer_paradas(transfer_id);