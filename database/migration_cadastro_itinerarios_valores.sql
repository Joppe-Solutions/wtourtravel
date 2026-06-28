-- Migration: adiciona campos de valor por perfil de visitante em cadastro_itinerarios
-- Idempotente: usa ADD COLUMN IF NOT EXISTS

ALTER TABLE cadastro_itinerarios
  ADD COLUMN IF NOT EXISTS valor_adulto_brasileiro   DECIMAL(10, 2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS valor_crianca_brasileiro  DECIMAL(10, 2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS valor_idoso_brasileiro    DECIMAL(10, 2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS valor_adulto_estrangeiro  DECIMAL(10, 2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS valor_crianca_estrangeiro DECIMAL(10, 2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS valor_idoso_estrangeiro   DECIMAL(10, 2) DEFAULT NULL;