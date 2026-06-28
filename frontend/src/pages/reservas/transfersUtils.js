import { centavosParaReais, reaisParaCentavos } from '../../components/reservas/utils';
import { parseVooRotaFromStorage, serializeVooRotaFields } from '../../lib/flight-code';
import { geocodificarEndereco } from '../../utils/rotaDistancia';
import { getConfigTipoTransfer, serializarPedidosEspeciais, parsePedidosEspeciais, limparVooRota } from './transferTypesConfig';

function resolverTipoPagamento(formaPagamento, tipoPagamentoAtual) {
  const map = {
    PIX: 'pix',
    Dinheiro: 'cash',
    'Cartão de Crédito': 'credit_card',
    'Cartão de Débito': 'debit_card',
    Transferência: 'pix',
  };
  if (formaPagamento && map[formaPagamento]) return map[formaPagamento];
  return tipoPagamentoAtual || 'pix';
}

function sanitizarRotasPorTipo(tipoServico, pickup, dropoff, returnPickup, returnDropoff) {
  const cfg = getConfigTipoTransfer(tipoServico);
  const p = { ...pickup };
  const d = { ...dropoff };
  let rp = returnPickup ? { ...returnPickup } : null;
  let rd = returnDropoff ? { ...returnDropoff } : null;

  if (!cfg.vooPickup) Object.assign(p, limparVooRota(p));
  if (!cfg.vooDropoff) Object.assign(d, limparVooRota(d));
  if (rp && !cfg.vooVoltaPickup) rp = limparVooRota(rp);
  if (rd && !cfg.vooVoltaDropoff) rd = limparVooRota(rd);

  return { pickup: p, dropoff: d, returnPickup: rp, returnDropoff: rd };
}

function mapRotaForm(r, opts = {}) {
  const vooParsed = opts.incluirVoo
    ? parseVooRotaFromStorage(r.numeroVoo, r.companhiaAerea)
    : { codigoCompanhia: '', numeroVooDigitos: '', codigoAeroporto: '', companhiaAerea: '' };

  return {
    endereco: r.endereco || '',
    cidade: r.cidade || '',
    estado: r.estado || '',
    lat: r.lat != null ? Number(r.lat) : null,
    lon: r.lon != null ? Number(r.lon) : null,
    horarioEmbarque: r.horarioEmbarque ? r.horarioEmbarque.slice(0, 16) : '',
    horarioVoo: opts.incluirVoo && r.horarioVoo ? r.horarioVoo.slice(0, 16) : '',
    numeroVoo: opts.incluirVoo ? (r.numeroVoo || '') : '',
    companhiaAerea: opts.incluirVoo ? (vooParsed.companhiaAerea || r.companhiaAerea || '') : '',
    codigoCompanhia: opts.incluirVoo ? vooParsed.codigoCompanhia : '',
    numeroVooDigitos: opts.incluirVoo ? vooParsed.numeroVooDigitos : '',
    codigoAeroporto: opts.incluirVoo ? vooParsed.codigoAeroporto : '',
  };
}

function mapRotaPayload(r, incluirVoo) {
  const base = {
    endereco: r.endereco || '',
    cidade: r.cidade || '',
    estado: r.estado || '',
    lat: r.lat != null ? Number(r.lat) : null,
    lon: r.lon != null ? Number(r.lon) : null,
    horarioEmbarque: r.horarioEmbarque || null,
  };

  if (!incluirVoo) {
    return { ...base, horarioVoo: null, numeroVoo: null, companhiaAerea: null };
  }

  const { numeroVoo, companhiaAerea } = serializeVooRotaFields(r);
  return {
    ...base,
    horarioVoo: r.horarioVoo || null,
    numeroVoo: numeroVoo || null,
    companhiaAerea: companhiaAerea || null,
  };
}

function montarExtraItensPayload(form, extrasCatalogo = []) {
  return (form.extrasSelecionados || [])
    .filter((item) => item.extraId && Number(item.quantidade) > 0)
    .map((item) => {
      const extra = extrasCatalogo.find((e) => e.id === Number(item.extraId));
      const valorUnit = extra ? reaisParaCentavos(extra.valor) : reaisParaCentavos(item.valorUnitario);
      return {
        extraId: Number(item.extraId),
        quantidade: Math.max(1, Number(item.quantidade) || 1),
        valorUnitarioCentavos: valorUnit || 0,
      };
    });
}

function coordsAusentes(rota) {
  if (!rota?.endereco?.trim()) return false;
  const lat = rota.lat != null ? Number(rota.lat) : null;
  const lon = rota.lon != null ? Number(rota.lon) : null;
  return !Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0);
}

async function geocodificarRotaForm(rota) {
  if (!coordsAusentes(rota)) return rota;
  const query = [rota.endereco, rota.cidade, rota.estado].filter(Boolean).join(', ');
  const coords = await geocodificarEndereco(query);
  if (!coords) return rota;
  return { ...rota, lat: coords.lat, lon: coords.lon };
}

/** Preenche lat/lon ausentes antes de salvar a transfer. */
export async function garantirCoordsForm(form) {
  const pickup = await geocodificarRotaForm(form.pickup);
  const dropoff = await geocodificarRotaForm(form.dropoff);
  const paradas = await Promise.all((form.paradas || []).map((p) => geocodificarRotaForm(p)));
  const returnPickup = form.returnPickup ? await geocodificarRotaForm(form.returnPickup) : form.returnPickup;
  const returnDropoff = form.returnDropoff ? await geocodificarRotaForm(form.returnDropoff) : form.returnDropoff;
  return { ...form, pickup, dropoff, paradas, returnPickup, returnDropoff };
}

export function montarPayloadTransfer(form, { manterRascunho = false, extrasCatalogo = [] } = {}) {
  const {
    valorReais, valorVoltaReais, kmEstimados, kmVoltaEstimados, horasEstimadas, pickup, dropoff,
    returnPickup, returnDropoff, paradas,
    passageiroId, motoristaId, veiculoId, categoriaVeiculoId, tarifaId, operadorId,
    tipoServico, tipoPrecificacao, origemReserva, referenciaExterna, parceiroId,
    passageiros, bagagens, tipoPagamento, observacao,
    valorManual, valorBase, valorUnitario,
    formaPagamento, modalidadePagamento, dataPagamento, numeroParcelas, valorParcela,
    comprovantePagamento, statusAprovacao, motivoNegacao,
  } = form;

  const centavosIda = reaisParaCentavos(form.valorIdaReais ?? valorReais);
  const centavosVolta = reaisParaCentavos(valorVoltaReais);
  const centavosTotal = reaisParaCentavos(valorReais);
  const parcelas = numeroParcelas !== '' && numeroParcelas != null ? Number(numeroParcelas) : null;
  const valorParcelaFinal = modalidadePagamento === 'Parcelado' && parcelas && centavosTotal
    ? (centavosTotal / 100) / parcelas
    : (valorParcela !== '' && valorParcela != null ? Number(valorParcela) : null);
  const rotas = sanitizarRotasPorTipo(tipoServico, pickup, dropoff, returnPickup, returnDropoff);
  const cfg = getConfigTipoTransfer(tipoServico);
  const incluiVolta = tipoServico === 'round_trip';
  const extraItens = montarExtraItensPayload(form, extrasCatalogo);

  const pickupPayload = mapRotaPayload(rotas.pickup, cfg.vooPickup);
  const dropoffPayload = mapRotaPayload(rotas.dropoff, cfg.vooDropoff);
  const returnPickupPayload = incluiVolta && rotas.returnPickup
    ? mapRotaPayload(rotas.returnPickup, cfg.vooVoltaPickup)
    : null;
  const returnDropoffPayload = incluiVolta && rotas.returnDropoff
    ? mapRotaPayload(rotas.returnDropoff, cfg.vooVoltaDropoff)
    : null;

  return {
    manterRascunho,
    passageiroId,
    motoristaId,
    veiculoId,
    categoriaVeiculoId,
    tarifaId: tarifaId || null,
    operadorId: operadorId || null,
    tipoServico,
    origemReserva,
    referenciaExterna,
    parceiroId: parceiroId || null,
    passageiros,
    bagagens,
    tipoPagamento: resolverTipoPagamento(formaPagamento, tipoPagamento),
    observacao,
    pedidosEspeciais: serializarPedidosEspeciais(form),
    tipoPrecificacao: tipoPrecificacao || 'fixed',
    valorBaseCentavos: reaisParaCentavos(valorBase),
    valorUnitarioCentavos: reaisParaCentavos(valorUnitario),
    valorManual: !!valorManual,
    incluiVolta,
    valorCentavos: centavosIda,
    valorVoltaCentavos: centavosVolta,
    valorTotalCentavos: centavosTotal,
    horasEstimadas: horasEstimadas !== '' && horasEstimadas != null ? Number(horasEstimadas) : null,
    kmEstimados: kmEstimados !== '' && kmEstimados != null ? Number(kmEstimados) : null,
    kmVoltaEstimados: kmVoltaEstimados !== '' && kmVoltaEstimados != null ? Number(kmVoltaEstimados) : null,
    pickup: pickupPayload,
    dropoff: dropoffPayload,
    returnPickup: returnPickupPayload,
    returnDropoff: returnDropoffPayload,
    paradas,
    extraItens,
    formaPagamento: formaPagamento || null,
    modalidadePagamento: modalidadePagamento || null,
    dataPagamento: dataPagamento || null,
    numeroParcelas: parcelas,
    valorParcela: valorParcelaFinal,
    comprovantePagamento: comprovantePagamento || null,
    statusAprovacao: statusAprovacao || undefined,
    motivoNegacao: motivoNegacao || null,
    passeioVinculoTipo: null,
    passeioVinculoId: null,
  };
}

export function montarPontosMapa(form) {
  const pontos = [];
  const cfg = getConfigTipoTransfer(form.tipoServico);

  if (form.pickup?.endereco) {
    pontos.push({
      tipo: 'pickup', perna: 'ida', rotulo: 'Ida · partida',
      endereco: form.pickup.endereco, lat: form.pickup.lat, lon: form.pickup.lon,
    });
  }

  form.paradas.forEach((parada, indice) => {
    if (parada.endereco) {
      pontos.push({
        tipo: 'stopping_point', perna: 'ida', rotulo: `Ida · parada ${indice + 1}`,
        endereco: parada.endereco, lat: parada.lat, lon: parada.lon,
      });
    }
  });

  if (form.dropoff?.endereco) {
    pontos.push({
      tipo: 'dropoff', perna: 'ida', rotulo: 'Ida · destino',
      endereco: form.dropoff.endereco, lat: form.dropoff.lat, lon: form.dropoff.lon,
    });
  }

  if (cfg.pernaVolta && form.returnPickup?.endereco) {
    pontos.push({
      tipo: 'pickup', perna: 'volta', rotulo: 'Volta · partida',
      endereco: form.returnPickup.endereco, lat: form.returnPickup.lat, lon: form.returnPickup.lon,
    });
  }
  if (cfg.pernaVolta && form.returnDropoff?.endereco) {
    pontos.push({
      tipo: 'dropoff', perna: 'volta', rotulo: 'Volta · destino',
      endereco: form.returnDropoff.endereco, lat: form.returnDropoff.lat, lon: form.returnDropoff.lon,
    });
  }

  return pontos;
}

export function reservaTransferParaForm(reserva, { parceiros = [] } = {}) {
  const cfg = getConfigTipoTransfer(reserva.tipoServico);
  const pickup = reserva.rotas?.find((r) => r.grupoRota === 'pickup') || {};
  const dropoff = reserva.rotas?.find((r) => r.grupoRota === 'dropoff') || {};
  const returnPickup = reserva.rotas?.find((r) => r.grupoRota === 'return_pickup') || {};
  const returnDropoff = reserva.rotas?.find((r) => r.grupoRota === 'return_dropoff') || {};
  const paradas = (reserva.rotas || [])
    .filter((r) => r.grupoRota === 'stopping_point')
    .sort((a, b) => a.ordem - b.ordem)
    .map((r) => ({
      endereco: r.endereco || '',
      cidade: r.cidade || '',
      estado: r.estado || '',
      lat: r.lat != null ? Number(r.lat) : null,
      lon: r.lon != null ? Number(r.lon) : null,
    }));

  const extras = parsePedidosEspeciais(reserva.pedidosEspeciais);
  const extrasSelecionados = (reserva.extraItens || []).map((item) => ({
    extraId: String(item.extraId),
    quantidade: String(item.quantidade),
    valorUnitario: centavosParaReais(item.valorUnitarioCentavos),
  }));

  const parceiroId = reserva.parceiroId || reserva.parceiroOta?.id
    || (reserva.parceiro && parceiros.find((p) => p.nome === reserva.parceiro)?.id)
    || '';

  return {
    passageiroId: reserva.passageiroId || '',
    motoristaId: reserva.motoristaId || '',
    veiculoId: reserva.veiculoId || '',
    categoriaVeiculoId: reserva.categoriaVeiculoId || '',
    tarifaId: reserva.tarifaId || '',
    operadorId: reserva.operadorId || '',
    parceiroId: parceiroId ? String(parceiroId) : '',
    tipoServico: reserva.tipoServico || 'transfer_in',
    origemReserva: reserva.origemReserva || 'website',
    referenciaExterna: reserva.referenciaExterna || '',
    passageiros: String(reserva.passageiros ?? 1),
    bagagens: String(reserva.bagagens ?? 0),
    tipoPrecificacao: reserva.tipoPrecificacao || 'fixed',
    valorBase: centavosParaReais(reserva.valorBaseCentavos),
    valorUnitario: centavosParaReais(reserva.valorUnitarioCentavos),
    horasEstimadas: reserva.horasEstimadas != null ? String(reserva.horasEstimadas) : '',
    valorReais: centavosParaReais(reserva.valorTotalCentavos ?? reserva.valorCentavos),
    valorIdaReais: centavosParaReais(reserva.valorCentavos),
    valorVoltaReais: centavosParaReais(reserva.valorVoltaCentavos),
    valorManual: !!reserva.valorManual,
    kmEstimados: reserva.kmEstimados != null ? String(reserva.kmEstimados) : '',
    kmVoltaEstimados: reserva.kmVoltaEstimados != null ? String(reserva.kmVoltaEstimados) : '',
    tipoPagamento: reserva.tipoPagamento || 'pix',
    observacao: reserva.observacao || '',
    formaPagamento: reserva.formaPagamento || '',
    modalidadePagamento: reserva.modalidadePagamento || '',
    dataPagamento: reserva.dataPagamento ? reserva.dataPagamento.slice(0, 10) : '',
    numeroParcelas: reserva.numeroParcelas != null ? String(reserva.numeroParcelas) : '',
    valorParcela: reserva.valorParcela != null ? String(reserva.valorParcela) : '',
    comprovantePagamento: reserva.comprovantePagamento || '',
    statusAprovacao: reserva.statusAprovacao || 'Pendente',
    motivoNegacao: reserva.motivoNegacao || '',
    extrasSelecionados,
    pedidosEspeciais: reserva.pedidosEspeciais || '',
    ...extras,
    pickup: mapRotaForm(pickup, { incluirVoo: cfg.vooPickup }),
    dropoff: mapRotaForm(dropoff, { incluirVoo: cfg.vooDropoff }),
    returnPickup: mapRotaForm(returnPickup, { incluirVoo: cfg.vooVoltaPickup }),
    returnDropoff: mapRotaForm(returnDropoff, { incluirVoo: cfg.vooVoltaDropoff }),
    paradas,
  };
}
