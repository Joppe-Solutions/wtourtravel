-- Migration: Adicionar tipo, status e dados bancários na tabela motoristas
ALTER TABLE motoristas
  ADD COLUMN IF NOT EXISTS tipo_motorista        VARCHAR(20),
  ADD COLUMN IF NOT EXISTS status_cadastro       VARCHAR(20)  DEFAULT 'Em Análise',
  ADD COLUMN IF NOT EXISTS banco_codigo          VARCHAR(10),
  ADD COLUMN IF NOT EXISTS banco_nome            VARCHAR(100),
  ADD COLUMN IF NOT EXISTS agencia               VARCHAR(20),
  ADD COLUMN IF NOT EXISTS agencia_digito        VARCHAR(5),
  ADD COLUMN IF NOT EXISTS conta                 VARCHAR(20),
  ADD COLUMN IF NOT EXISTS conta_digito          VARCHAR(5),
  ADD COLUMN IF NOT EXISTS tipo_conta            VARCHAR(30),
  ADD COLUMN IF NOT EXISTS pix_chave             VARCHAR(255),
  ADD COLUMN IF NOT EXISTS pix_tipo              VARCHAR(30),
  ADD COLUMN IF NOT EXISTS favorecido_nome       VARCHAR(255),
  ADD COLUMN IF NOT EXISTS favorecido_cpf_cnpj   VARCHAR(20);