/** Configuração de UI e defaults por tipo de serviço de transfer. */
export const TIPOS_TRANSFER = [
  { valor: 'transfer_in', rotulo: 'Transfer IN', grupo: 'Aeroporto' },
  { valor: 'transfer_out', rotulo: 'Transfer OUT', grupo: 'Aeroporto' },
  { valor: 'round_trip', rotulo: 'Round Trip (ida e volta)', grupo: 'Aeroporto' },
  { valor: 'point_to_point', rotulo: 'Ponto a ponto', grupo: 'Urbano' },
  { valor: 'per_hour', rotulo: 'Por hora', grupo: 'Disposição' },
  { valor: 'disposicao', rotulo: 'Disposição (dia)', grupo: 'Disposição' },
  { valor: 'shared_shuttle', rotulo: 'Shuttle compartilhado', grupo: 'Compartilhado' },
  { valor: 'cruise_transfer', rotulo: 'Porto / Cruzeiro', grupo: 'Marítimo' },
  { valor: 'intercity', rotulo: 'Intermunicipal', grupo: 'Longa distância' },
];

export const VALORES_TIPOS_TRANSFER = TIPOS_TRANSFER.map((t) => t.valor);

const ROTA_VOO_VAZIA = {
  horarioVoo: '',
  numeroVoo: '',
  companhiaAerea: '',
  codigoCompanhia: '',
  numeroVooDigitos: '',
  codigoAeroporto: '',
};

export const CONFIG_TIPO_TRANSFER = {
  transfer_in: {
    descricao: 'Embarque no aeroporto e desembarque no hotel ou endereço. Informe os dados do voo na partida.',
    vooPickup: true,
    vooDropoff: false,
    vooVoltaPickup: false,
    vooVoltaDropoff: false,
    paradas: true,
    mapa: true,
    pernaVolta: false,
    extras: [],
    precificacoesPermitidas: ['fixed', 'fixed_plus_km', 'per_km'],
    pickupRotulo: 'Partida — aeroporto',
    dropoffRotulo: 'Destino — hotel/endereço',
    precificacaoPadrao: 'fixed_plus_km',
  },
  transfer_out: {
    descricao: 'Embarque no hotel/endereço e desembarque no aeroporto. Informe os dados do voo no destino.',
    vooPickup: false,
    vooDropoff: true,
    vooVoltaPickup: false,
    vooVoltaDropoff: false,
    paradas: true,
    mapa: true,
    pernaVolta: false,
    extras: [],
    precificacoesPermitidas: ['fixed', 'fixed_plus_km', 'per_km'],
    pickupRotulo: 'Partida — hotel/endereço',
    dropoffRotulo: 'Destino — aeroporto',
    precificacaoPadrao: 'fixed_plus_km',
  },
  round_trip: {
    descricao: 'Ida e volta no mesmo contrato (ex.: aeroporto ↔ hotel). Preencha a perna de ida e a de volta.',
    vooPickup: true,
    vooDropoff: false,
    vooVoltaPickup: false,
    vooVoltaDropoff: true,
    paradas: true,
    mapa: true,
    pernaVolta: true,
    extras: ['roundTripPreco'],
    precificacoesPermitidas: ['fixed', 'fixed_plus_km', 'per_km'],
    pickupRotulo: 'Ida — partida',
    dropoffRotulo: 'Ida — destino',
    voltaPickupRotulo: 'Volta — partida',
    voltaDropoffRotulo: 'Volta — destino (aeroporto)',
    precificacaoPadrao: 'fixed_plus_km',
  },
  point_to_point: {
    descricao: 'Deslocamento entre dois endereços, sem vínculo com voo.',
    vooPickup: false,
    vooDropoff: false,
    vooVoltaPickup: false,
    vooVoltaDropoff: false,
    paradas: true,
    mapa: true,
    pernaVolta: false,
    extras: [],
    precificacoesPermitidas: ['fixed', 'fixed_plus_km', 'per_km'],
    pickupRotulo: 'Partida',
    dropoffRotulo: 'Destino',
    precificacaoPadrao: 'fixed_plus_km',
  },
  per_hour: {
    descricao: 'Veículo à disposição por horas contratadas.',
    vooPickup: false,
    vooDropoff: false,
    vooVoltaPickup: false,
    vooVoltaDropoff: false,
    paradas: false,
    mapa: false,
    pernaVolta: false,
    extras: ['horas'],
    precificacoesPermitidas: ['per_hour'],
    pickupRotulo: 'Ponto de início',
    dropoffRotulo: 'Ponto final (opcional)',
    precificacaoPadrao: 'per_hour',
    horasPadrao: '1',
  },
  disposicao: {
    descricao: 'Disposição por período (dia ou meio período). Informe horas estimadas e ponto de referência.',
    vooPickup: false,
    vooDropoff: false,
    vooVoltaPickup: false,
    vooVoltaDropoff: false,
    paradas: false,
    mapa: false,
    pernaVolta: false,
    extras: ['horas'],
    precificacoesPermitidas: ['per_hour'],
    pickupRotulo: 'Local de referência / início',
    dropoffRotulo: 'Retorno previsto (opcional)',
    precificacaoPadrao: 'per_hour',
    horasPadrao: '8',
  },
  shared_shuttle: {
    descricao: 'Transfer compartilhado: passageiros de reservas diferentes no mesmo veículo, rota ou horário fixo.',
    vooPickup: false,
    vooDropoff: false,
    vooVoltaPickup: false,
    vooVoltaDropoff: false,
    paradas: false,
    mapa: true,
    pernaVolta: false,
    extras: ['shuttle'],
    precificacoesPermitidas: ['fixed'],
    pickupRotulo: 'Ponto de embarque',
    dropoffRotulo: 'Ponto de desembarque',
    precificacaoPadrao: 'fixed',
  },
  cruise_transfer: {
    descricao: 'Transfer envolvendo terminal de cruzeiro ou porto.',
    vooPickup: false,
    vooDropoff: false,
    vooVoltaPickup: false,
    vooVoltaDropoff: false,
    paradas: false,
    mapa: true,
    pernaVolta: false,
    extras: ['cruise'],
    precificacoesPermitidas: ['fixed', 'fixed_plus_km', 'per_km'],
    pickupRotulo: 'Origem',
    dropoffRotulo: 'Destino',
    precificacaoPadrao: 'fixed_plus_km',
  },
  intercity: {
    descricao: 'Trajeto intermunicipal ou longa distância (ex.: Rio → Búzios).',
    vooPickup: false,
    vooDropoff: false,
    vooVoltaPickup: false,
    vooVoltaDropoff: false,
    paradas: true,
    mapa: true,
    pernaVolta: false,
    extras: [],
    precificacoesPermitidas: ['per_km', 'fixed_plus_km'],
    pickupRotulo: 'Cidade de origem',
    dropoffRotulo: 'Cidade de destino',
    precificacaoPadrao: 'per_km',
  },
};

const DEFAULT_CONFIG = CONFIG_TIPO_TRANSFER.point_to_point;

const DEFAULT_PRECIFICACOES = ['fixed', 'fixed_plus_km', 'per_km', 'per_hour'];

export function getPrecificacoesPermitidas(tipoServico) {
  const cfg = getConfigTipoTransfer(tipoServico);
  return cfg.precificacoesPermitidas || DEFAULT_PRECIFICACOES;
}

export function getConfigTipoTransfer(tipoServico) {
  return CONFIG_TIPO_TRANSFER[tipoServico] || DEFAULT_CONFIG;
}

export function limparVooRota(rota) {
  return { ...rota, ...ROTA_VOO_VAZIA };
}

export function aplicarMudancaTipoServico(atual, novoTipo) {
  const cfg = getConfigTipoTransfer(novoTipo);
  let { pickup, dropoff, returnPickup, returnDropoff } = atual;

  if (novoTipo === 'transfer_out' && atual.tipoServico !== 'transfer_out') {
    dropoff = {
      ...dropoff,
      horarioVoo: pickup.horarioVoo || dropoff.horarioVoo || '',
      numeroVoo: pickup.numeroVoo || dropoff.numeroVoo || '',
      companhiaAerea: pickup.companhiaAerea || dropoff.companhiaAerea || '',
      codigoCompanhia: pickup.codigoCompanhia || dropoff.codigoCompanhia || '',
      numeroVooDigitos: pickup.numeroVooDigitos || dropoff.numeroVooDigitos || '',
      codigoAeroporto: pickup.codigoAeroporto || dropoff.codigoAeroporto || '',
    };
    pickup = limparVooRota(pickup);
  } else if (novoTipo === 'transfer_in' && atual.tipoServico !== 'transfer_in') {
    pickup = {
      ...pickup,
      horarioVoo: dropoff.horarioVoo || pickup.horarioVoo || '',
      numeroVoo: dropoff.numeroVoo || pickup.numeroVoo || '',
      companhiaAerea: dropoff.companhiaAerea || pickup.companhiaAerea || '',
      codigoCompanhia: dropoff.codigoCompanhia || pickup.codigoCompanhia || '',
      numeroVooDigitos: dropoff.numeroVooDigitos || pickup.numeroVooDigitos || '',
      codigoAeroporto: dropoff.codigoAeroporto || pickup.codigoAeroporto || '',
    };
    dropoff = limparVooRota(dropoff);
  } else if (!cfg.vooPickup) {
    pickup = limparVooRota(pickup);
  }
  if (!cfg.vooDropoff) {
    dropoff = limparVooRota(dropoff);
  }

  const precificacaoExtras = {};
  if (cfg.precificacaoPadrao) {
    const permitidas = cfg.precificacoesPermitidas || DEFAULT_PRECIFICACOES;
    const padrao = permitidas.includes(cfg.precificacaoPadrao) ? cfg.precificacaoPadrao : permitidas[0];
    if (atual.tipoPrecificacao === 'fixed' || !permitidas.includes(atual.tipoPrecificacao)) {
      precificacaoExtras.tipoPrecificacao = padrao;
      precificacaoExtras.valorManual = false;
    }
  }
  if (['per_hour', 'disposicao'].includes(novoTipo)) {
    precificacaoExtras.horasEstimadas = atual.horasEstimadas || cfg.horasPadrao || '1';
  }

  return {
    ...atual,
    tipoServico: novoTipo,
    pickup,
    dropoff,
    returnPickup: cfg.pernaVolta ? (returnPickup || { ...pickup, horarioEmbarque: '' }) : returnPickup,
    returnDropoff: cfg.pernaVolta ? (returnDropoff || { ...dropoff }) : returnDropoff,
    paradas: cfg.paradas ? atual.paradas : [],
    ...precificacaoExtras,
  };
}

export function serializarPedidosEspeciais(form) {
  const detalhes = {};
  if (form.shuttleRota) detalhes.shuttleRota = form.shuttleRota;
  if (form.shuttleHorario) detalhes.shuttleHorario = form.shuttleHorario;
  if (form.terminalPorto) detalhes.terminalPorto = form.terminalPorto;
  if (form.navioCruzeiro) detalhes.navioCruzeiro = form.navioCruzeiro;

  const texto = (form.pedidosEspeciaisTexto || '').trim();
  if (Object.keys(detalhes).length === 0) return texto || null;
  return JSON.stringify({ _detalhes: detalhes, texto });
}

export function parsePedidosEspeciais(valor) {
  const vazio = { pedidosEspeciaisTexto: '', shuttleRota: '', shuttleHorario: '', terminalPorto: '', navioCruzeiro: '' };
  if (!valor) return vazio;
  try {
    const obj = JSON.parse(valor);
    if (obj && obj._detalhes) {
      return {
        pedidosEspeciaisTexto: obj.texto || '',
        shuttleRota: obj._detalhes.shuttleRota || '',
        shuttleHorario: obj._detalhes.shuttleHorario || '',
        terminalPorto: obj._detalhes.terminalPorto || '',
        navioCruzeiro: obj._detalhes.navioCruzeiro || '',
      };
    }
  } catch {
    /* legado */
  }
  return { ...vazio, pedidosEspeciaisTexto: valor };
}
