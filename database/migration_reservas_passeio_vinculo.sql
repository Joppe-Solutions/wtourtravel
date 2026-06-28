-- Vínculo com passeio privativo (itinerário) ou compartilhado em reservas operacionais

ALTER TABLE reservas_operacionais
ADD COLUMN IF NOT EXISTS passeio_vinculo_tipo VARCHAR(20),
ADD COLUMN IF NOT EXISTS passeio_vinculo_id INTEGER;
