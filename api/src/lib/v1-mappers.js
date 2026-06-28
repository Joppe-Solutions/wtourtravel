const { iso } = require('./checklist-serializers');

function num(v) {
  if (v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function mapRota(r) {
  return {
    id: r.id,
    booking_id: r.reservaId,
    route_type: 'main',
    route_group: r.grupoRota,
    zipcode: r.cep,
    address: r.endereco,
    number: r.numero,
    complement: r.complemento,
    city: r.cidade,
    state: r.estado,
    country: r.pais,
    lat: num(r.lat),
    lon: num(r.lon),
    boarding_time: iso(r.horarioEmbarque),
    way_back_time: iso(r.horarioVolta),
    flight_number: r.numeroVoo,
    flight_company: r.companhiaAerea,
    created_at: iso(r.criadoEm),
    updated_at: iso(r.criadoEm),
  };
}

function mapMotoristaEmployee(m) {
  const now = new Date().toISOString();
  return {
    id: m.id,
    user_id: m.id,
    employee_role_id: 1,
    full_name: m.nome,
    email: m.email,
    phone_number: m.telefone,
    driver_license_number: m.cnh,
    driver_license_category: m.categoriaCnh || '',
    driver_license_expiration_date: m.cnhValidade ? iso(m.cnhValidade) : null,
    gender: 'not_informed',
    document_type: 'cpf',
    document_number: m.cpf,
    hiring_type: 'clt',
    hiring_status: 'active',
    driver_type: 'employee',
    pix_key_type: 'none',
    status: m.appAtivo,
    created_at: now,
    updated_at: now,
    user: {
      id: m.id,
      email: m.email || `${m.codigoAcesso || m.id}@motorista.local`,
      driver_app_access_id: m.codigoAcesso,
      created_at: now,
      updated_at: now,
    },
  };
}

function mapReservaToBooking(reserva) {
  const rotas = (reserva.rotas || []).map(mapRota);
  const pickup = rotas.find((r) => r.route_group === 'pickup');

  return {
    id: reserva.id,
    code: reserva.codigo,
    customer_id: reserva.passageiroId,
    employee_id: reserva.motoristaId || 0,
    vehicle_id: reserva.veiculoId || 0,
    passengers: reserva.passageiros,
    baggages: reserva.bagagens,
    status: reserva.status,
    service_type: reserva.tipoServico,
    booking_origin: reserva.origemReserva,
    include_way_back: reserva.incluiVolta,
    partner: reserva.parceiro,
    external_reference: reserva.referenciaExterna,
    estimated_hours: reserva.horasEstimadas != null ? Number(reserva.horasEstimadas) : null,
    estimated_kilometers: reserva.kmEstimados != null ? Number(reserva.kmEstimados) : null,
    observation: reserva.observacao,
    special_orders: reserva.pedidosEspeciais,
    scheduled_at: pickup?.boarding_time || iso(reserva.dataHora),
    customer: reserva.passageiro ? {
      id: reserva.passageiro.id,
      name: reserva.passageiro.nome,
      email: reserva.passageiro.email,
      phone_number: reserva.passageiro.telefone,
    } : null,
    employee: reserva.motorista ? {
      id: reserva.motorista.id,
      full_name: reserva.motorista.nome,
      phone_number: reserva.motorista.telefone,
    } : null,
    vehicle: reserva.veiculo ? {
      id: reserva.veiculo.id,
      nickname: reserva.veiculo.modelo,
      license_plate: reserva.veiculo.placa,
      model: reserva.veiculo.modelo,
    } : null,
    booking_routes: rotas,
    created_at: iso(reserva.criadoEm),
    updated_at: iso(reserva.atualizadoEm),
  };
}

function mapVeiculo(v) {
  const now = new Date().toISOString();
  return {
    id: v.id,
    license_plate: v.placa,
    nickname: v.modelo,
    brand: v.marca,
    model: v.modelo,
    year: v.ano,
    status: true,
    vehicle_type_id: v.categoriaVeiculoId || 1,
    created_at: now,
    updated_at: now,
  };
}

const BOOKING_INCLUDE = {
  passageiro: true,
  motorista: true,
  veiculo: true,
  rotas: { orderBy: [{ grupoRota: 'asc' }, { ordem: 'asc' }] },
};

module.exports = {
  mapReservaToBooking,
  mapMotoristaEmployee,
  mapVeiculo,
  BOOKING_INCLUDE,
};
