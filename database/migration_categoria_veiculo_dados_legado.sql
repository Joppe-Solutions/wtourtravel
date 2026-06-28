-- Migration de dados: migra valores antigos (campo `valor`) para o novo formato
-- por hora (tabela categoria_veiculo_valores_horario).
--
-- Regra: para cada categoria que AINDA NÃO tem nenhum valor na nova tabela
-- e que possui um `valor` preenchido no formato antigo, insere 1 registro
-- com horas = 1 e valor = valor antigo.
--
-- Categorias que já têm registros na nova tabela são ignoradas (idempotente).
-- Execute APÓS a migration_categoria_veiculo_valores_horario.sql.

INSERT INTO categoria_veiculo_valores_horario (categoria_id, horas, valor)
SELECT
  id,
  1.0   AS horas,   -- marcador: ajuste manual depois
  valor
FROM categorias_veiculo
WHERE
  valor IS NOT NULL
  AND id NOT IN (
    SELECT DISTINCT categoria_id
    FROM categoria_veiculo_valores_horario
  );