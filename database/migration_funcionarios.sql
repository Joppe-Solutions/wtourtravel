ALTER TABLE funcionarios
  ADD COLUMN IF NOT EXISTS tipo_contratacao   VARCHAR(50),
  ADD COLUMN IF NOT EXISTS salario_mensal     NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS valor_diaria       NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS ctps               VARCHAR(20),
  ADD COLUMN IF NOT EXISTS serie_ctps         VARCHAR(10),
  ADD COLUMN IF NOT EXISTS pis                VARCHAR(20);
