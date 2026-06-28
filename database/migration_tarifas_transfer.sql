-- Tarifário de transfer (extensão da tabela tarifas)

ALTER TABLE tarifas
  ADD COLUMN IF NOT EXISTS tipo_tarifa VARCHAR(20) DEFAULT 'Passeio',
  ADD COLUMN IF NOT EXISTS tipo_servico_transfer VARCHAR(30),
  ADD COLUMN IF NOT EXISTS categoria_veiculo_id INTEGER REFERENCES categorias_veiculo(id),
  ADD COLUMN IF NOT EXISTS tarifa_tipo_precificacao VARCHAR(20),
  ADD COLUMN IF NOT EXISTS valor_base DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS valor_por_km DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS valor_por_hora DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS valor_minimo DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS zona VARCHAR(100);

UPDATE tarifas SET tipo_tarifa = 'Passeio' WHERE tipo_tarifa IS NULL;
