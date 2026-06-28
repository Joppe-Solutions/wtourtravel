-- Motivo registrado ao marcar transfer como No Show
ALTER TABLE reservas_operacionais
  ADD COLUMN IF NOT EXISTS motivo_no_show TEXT;
