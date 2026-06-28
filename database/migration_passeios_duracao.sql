-- Converte o campo duracao de texto para numérico (horas)
-- Tenta extrair o número de strings como "3 horas", "2.5", "Dia inteiro" (→ NULL)
 
ALTER TABLE passeios
  ALTER COLUMN duracao TYPE DECIMAL(5,1)
  USING CASE
    WHEN duracao ~ '^\s*\d+(\.\d+)?\s*$'
      THEN duracao::DECIMAL(5,1)
    WHEN duracao ~ '^\s*\d+(\.\d+)?\s*(h|hora|horas)'
      THEN (regexp_match(duracao, '(\d+(\.\d+)?)'))[1]::DECIMAL(5,1)
    ELSE NULL
  END;