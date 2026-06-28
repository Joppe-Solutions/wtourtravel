-- Migration: Tipos de manutenção múltiplos com valores individuais
-- Substitui o campo tipo_manutencao (string única) por tipos_manutencao (JSONB array)

-- Passo 1: Adiciona nova coluna JSONB
ALTER TABLE manutencoes_veiculo
  ADD COLUMN IF NOT EXISTS tipos_manutencao JSONB;

-- Passo 2: Migra dados existentes para o novo formato
-- Cada registro antigo vira um array com um único item e valor 0
UPDATE manutencoes_veiculo
SET tipos_manutencao = json_build_array(
  json_build_object('tipo', tipo_manutencao, 'valor', 0)
)
WHERE tipo_manutencao IS NOT NULL
  AND tipos_manutencao IS NULL;

-- Passo 3: Torna a coluna antiga nullable (compatibilidade durante transição)
ALTER TABLE manutencoes_veiculo
  ALTER COLUMN tipo_manutencao DROP NOT NULL;
