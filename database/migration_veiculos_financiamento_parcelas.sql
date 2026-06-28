ALTER TABLE veiculos
  ADD COLUMN IF NOT EXISTS total_parcelas   INTEGER,
  ADD COLUMN IF NOT EXISTS valor_parcela    NUMERIC(10, 2);
