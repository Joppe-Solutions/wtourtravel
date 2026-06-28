-- Remove extras duplicados (mantém o registro com menor id) e impede nova duplicação por nome.

DELETE FROM extras AS a
    USING extras AS b
WHERE a.nome = b.nome
  AND a.id > b.id;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'extras_nome_unique'
    ) THEN
        ALTER TABLE extras ADD CONSTRAINT extras_nome_unique UNIQUE (nome);
    END IF;
END $$;
