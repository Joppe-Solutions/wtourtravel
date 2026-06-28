const prisma = require('../prismaClient');

function iso(d) {
  if (!d) return null;
  return d instanceof Date ? d.toISOString() : new Date(d).toISOString();
}

function mapTemplateItem(item) {
  return {
    id: item.id,
    label: item.rotulo,
    item_type: item.tipoItem,
    position: item.posicao,
    requires_photo_on_fail: item.exigeFotoSeFalha,
    created_at: iso(item.criadoEm),
    updated_at: iso(item.atualizadoEm),
  };
}

function mapTemplate(template, { includeItems = true } = {}) {
  const base = {
    id: template.id,
    name: template.nome,
    code: template.codigo,
    description: template.descricao,
    category: template.categoria,
    timing: template.timing,
    booking_link: template.bookingLink,
    mandatory: template.obrigatorio,
    frequency_days: template.frequenciaDias,
    status: template.ativo,
    created_at: iso(template.criadoEm),
    updated_at: iso(template.atualizadoEm),
  };
  if (includeItems && template.itens) {
    base.checklist_template_items = [...template.itens]
      .sort((a, b) => a.posicao - b.posicao)
      .map(mapTemplateItem);
  }
  return base;
}

function buildSnapshot(itens) {
  return itens.map((item) => ({
    id: item.id,
    label: item.rotulo,
    position: item.posicao,
    item_type: item.tipoItem,
    requires_photo_on_nok: item.exigeFotoSeFalha,
  }));
}

function mapResponse(r) {
  const fotos = Array.isArray(r.fotosJson) ? r.fotosJson : [];
  return {
    id: r.id,
    checklist_template_item_id: r.templateItemId,
    value_ok: r.valorOk,
    value_numeric: r.valorNumerico != null ? Number(r.valorNumerico) : null,
    value_text: r.valorTexto,
    value_date: r.valorData ? iso(r.valorData).slice(0, 10) : null,
    photos: fotos.map((url, i) => ({ id: i + 1, url })),
    created_at: iso(r.criadoEm),
    updated_at: iso(r.atualizadoEm),
  };
}

function mapVehicleChecklist(vc) {
  const snapshot = vc.templateSnapshot
    ? (Array.isArray(vc.templateSnapshot) ? vc.templateSnapshot : vc.templateSnapshot.items || [])
    : buildSnapshot(vc.template?.itens || []);

  return {
    id: vc.id,
    vehicle_id: vc.veiculoId,
    checklist_template_id: vc.templateId,
    employee_id: vc.motoristaId,
    booking_id: vc.reservaId,
    status: vc.status,
    completed_at: iso(vc.concluidoEm),
    driver_lat: vc.motoristaLat != null ? String(vc.motoristaLat) : null,
    driver_lon: vc.motoristaLon != null ? String(vc.motoristaLon) : null,
    observations: vc.observacoes,
    template_snapshot: snapshot,
    checklist_template: vc.template ? {
      id: vc.template.id,
      name: vc.template.nome,
      code: vc.template.codigo,
      category: vc.template.categoria,
      timing: vc.template.timing,
      status: vc.template.ativo,
    } : null,
    vehicle_checklist_responses: (vc.respostas || []).map(mapResponse),
    created_at: iso(vc.criadoEm),
    updated_at: iso(vc.atualizadoEm),
  };
}

const INCLUDE_TEMPLATE = {
  itens: { orderBy: { posicao: 'asc' } },
};

const INCLUDE_VEHICLE_CHECKLIST = {
  template: { include: INCLUDE_TEMPLATE },
  respostas: true,
  veiculo: true,
  motorista: true,
  reserva: true,
};

module.exports = {
  mapTemplate,
  mapTemplateItem,
  mapVehicleChecklist,
  buildSnapshot,
  INCLUDE_TEMPLATE,
  INCLUDE_VEHICLE_CHECKLIST,
  iso,
};
