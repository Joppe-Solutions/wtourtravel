-- Fase 2: campos de passeio em reservas_operacionais + tabelas filhas

ALTER TABLE reservas_operacionais
  ADD COLUMN IF NOT EXISTS data_hora TIMESTAMP,
  ADD COLUMN IF NOT EXISTS descricao TEXT,
  ADD COLUMN IF NOT EXISTS status_passeio VARCHAR(30) DEFAULT 'Planejado',
  ADD COLUMN IF NOT EXISTS observacoes_passeio TEXT,
  ADD COLUMN IF NOT EXISTS operador_id INTEGER REFERENCES funcionarios(id),
  ADD COLUMN IF NOT EXISTS tarifa_id INTEGER REFERENCES tarifas(id),
  ADD COLUMN IF NOT EXISTS guia_id INTEGER REFERENCES guias(id),
  ADD COLUMN IF NOT EXISTS guia_valor_horario_id INTEGER REFERENCES guia_valores_horario(id),
  ADD COLUMN IF NOT EXISTS atracao_id INTEGER REFERENCES passeios(id),
  ADD COLUMN IF NOT EXISTS quantidade_adultos INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quantidade_criancas INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quantidade_idosos INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS forma_pagamento VARCHAR(50),
  ADD COLUMN IF NOT EXISTS modalidade_pagamento VARCHAR(30),
  ADD COLUMN IF NOT EXISTS data_pagamento TIMESTAMP,
  ADD COLUMN IF NOT EXISTS numero_parcelas INTEGER,
  ADD COLUMN IF NOT EXISTS valor_parcela DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS comprovante_pagamento TEXT,
  ADD COLUMN IF NOT EXISTS status_aprovacao VARCHAR(20) DEFAULT 'Pendente',
  ADD COLUMN IF NOT EXISTS motivo_negacao TEXT,
  ADD COLUMN IF NOT EXISTS subtotal_parcial_adulto DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS subtotal_parcial_crianca DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS subtotal_parcial_idoso DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS subtotal_final_adulto DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS subtotal_final_crianca DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS subtotal_final_idoso DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS total_adultos DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS total_criancas DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS total_idosos DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS legacy_itinerario_id INTEGER UNIQUE,
  ADD COLUMN IF NOT EXISTS legacy_compartilhado_id INTEGER UNIQUE;

CREATE TABLE IF NOT EXISTS reserva_passeio_itens (
  id SERIAL PRIMARY KEY,
  reserva_id INTEGER NOT NULL REFERENCES reservas_operacionais(id) ON DELETE CASCADE,
  passeio_id INTEGER NOT NULL REFERENCES passeios(id) ON DELETE CASCADE,
  ordem INTEGER NOT NULL,
  criado_em TIMESTAMP DEFAULT NOW(),
  UNIQUE (reserva_id, ordem)
);

CREATE TABLE IF NOT EXISTS reserva_restaurante_itens (
  id SERIAL PRIMARY KEY,
  reserva_id INTEGER NOT NULL REFERENCES reservas_operacionais(id) ON DELETE CASCADE,
  restaurante_id INTEGER NOT NULL REFERENCES restaurantes_bares(id) ON DELETE CASCADE,
  criado_em TIMESTAMP DEFAULT NOW(),
  UNIQUE (reserva_id, restaurante_id)
);

CREATE INDEX IF NOT EXISTS idx_reservas_operacionais_tipo_servico ON reservas_operacionais(tipo_servico);
CREATE INDEX IF NOT EXISTS idx_reservas_operacionais_status_aprovacao ON reservas_operacionais(status_aprovacao);

-- Migração de dados: itinerarios -> reservas_operacionais (passeio_privativo)
INSERT INTO reservas_operacionais (
  codigo, status, tipo_servico, origem_reserva, passageiro_id, categoria_veiculo_id,
  passageiros, data_hora, descricao, status_passeio, observacoes_passeio,
  operador_id, tarifa_id, guia_id, guia_valor_horario_id,
  quantidade_adultos, quantidade_criancas, quantidade_idosos,
  forma_pagamento, modalidade_pagamento, data_pagamento, numero_parcelas, valor_parcela,
  comprovante_pagamento, status_aprovacao, motivo_negacao, legacy_itinerario_id, criado_em
)
SELECT
  'LEG' || LPAD(i.id::text, 4, '0'),
  'requested',
  'passeio_privativo',
  'website',
  COALESCE(i.passageiro_id, (SELECT id FROM passageiros LIMIT 1)),
  i.categoria_veiculo_id,
  GREATEST(COALESCE(i.quantidade_adultos, 0) + COALESCE(i.quantidade_criancas, 0) + COALESCE(i.quantidade_idosos, 0), 1),
  i.data_hora,
  i.descricao,
  COALESCE(i.status, 'Planejado'),
  i.observacoes,
  i.operador_id, i.tarifa_id, i.guia_id, i.guia_valor_horario_id,
  COALESCE(i.quantidade_adultos, 0), COALESCE(i.quantidade_criancas, 0), COALESCE(i.quantidade_idosos, 0),
  i.forma_pagamento, i.modalidade_pagamento, i.data_pagamento, i.numero_parcelas, i.valor_parcela,
  i.comprovante_pagamento, COALESCE(i.status_aprovacao, 'Pendente'), i.motivo_negacao,
  i.id, i.criado_em
FROM itinerarios i
WHERE NOT EXISTS (
  SELECT 1 FROM reservas_operacionais ro WHERE ro.legacy_itinerario_id = i.id
);

INSERT INTO reserva_passeio_itens (reserva_id, passeio_id, ordem)
SELECT ro.id, ip.passeio_id, ip.ordem
FROM itinerario_passeios ip
JOIN reservas_operacionais ro ON ro.legacy_itinerario_id = ip.itinerario_id
WHERE NOT EXISTS (
  SELECT 1 FROM reserva_passeio_itens rpi
  WHERE rpi.reserva_id = ro.id AND rpi.ordem = ip.ordem
);

INSERT INTO reserva_restaurante_itens (reserva_id, restaurante_id)
SELECT ro.id, rr.restaurante_id
FROM roteiro_restaurantes rr
JOIN reservas_operacionais ro ON ro.legacy_itinerario_id = rr.itinerario_id
WHERE NOT EXISTS (
  SELECT 1 FROM reserva_restaurante_itens rri
  WHERE rri.reserva_id = ro.id AND rri.restaurante_id = rr.restaurante_id
);

-- Migração: passeios_compartilhados -> reservas_operacionais
INSERT INTO reservas_operacionais (
  codigo, status, tipo_servico, origem_reserva, passageiro_id,
  passageiros, atracao_id, tarifa_id,
  quantidade_adultos, quantidade_criancas, quantidade_idosos,
  operador_id, forma_pagamento, modalidade_pagamento, data_pagamento,
  numero_parcelas, valor_parcela, comprovante_pagamento,
  status_aprovacao, motivo_negacao,
  subtotal_parcial_adulto, subtotal_parcial_crianca, subtotal_parcial_idoso,
  subtotal_final_adulto, subtotal_final_crianca, subtotal_final_idoso,
  total_adultos, total_criancas, total_idosos,
  valor_centavos, legacy_compartilhado_id, criado_em
)
SELECT
  'LGC' || LPAD(pc.id::text, 4, '0'),
  'requested',
  'passeio_compartilhado',
  'website',
  pc.passageiro_id,
  GREATEST(COALESCE(pc.quantidade_adultos, 0) + COALESCE(pc.quantidade_criancas, 0) + COALESCE(pc.quantidade_idosos, 0), 1),
  pc.atracao_id, pc.tarifa_id,
  COALESCE(pc.quantidade_adultos, 0), COALESCE(pc.quantidade_criancas, 0), COALESCE(pc.quantidade_idosos, 0),
  pc.operador_id, pc.forma_pagamento, pc.modalidade_pagamento, pc.data_pagamento,
  pc.numero_parcelas, pc.valor_parcela, pc.comprovante_pagamento,
  COALESCE(pc.status_aprovacao, 'Pendente'), pc.motivo_negacao,
  pc.subtotal_parcial_adulto, pc.subtotal_parcial_crianca, pc.subtotal_parcial_idoso,
  pc.subtotal_final_adulto, pc.subtotal_final_crianca, pc.subtotal_final_idoso,
  pc.total_adultos, pc.total_criancas, pc.total_idosos,
  CASE WHEN pc.valor_total IS NOT NULL THEN ROUND(pc.valor_total * 100)::INTEGER ELSE NULL END,
  pc.id, pc.criado_em
FROM passeios_compartilhados pc
WHERE NOT EXISTS (
  SELECT 1 FROM reservas_operacionais ro WHERE ro.legacy_compartilhado_id = pc.id
);
