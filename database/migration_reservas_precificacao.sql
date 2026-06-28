-- Precificação persistida em reservas operacionais (transfers)

ALTER TABLE reservas_operacionais
  ADD COLUMN IF NOT EXISTS valor_base_centavos INTEGER,
  ADD COLUMN IF NOT EXISTS valor_unitario_centavos INTEGER,
  ADD COLUMN IF NOT EXISTS valor_manual BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS km_volta_estimados DECIMAL(8, 1);
