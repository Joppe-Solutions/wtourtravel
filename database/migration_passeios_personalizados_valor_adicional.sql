-- Adiciona coluna valor_adicional em passeios_personalizados
ALTER TABLE passeios_personalizados
  ADD COLUMN IF NOT EXISTS valor_adicional DECIMAL(10,2) DEFAULT 0;
