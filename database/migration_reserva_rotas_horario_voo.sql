-- Adiciona data/hora do voo na rota da reserva

ALTER TABLE reserva_rotas
ADD COLUMN IF NOT EXISTS horario_voo TIMESTAMP;
