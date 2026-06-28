import { ORIGENS_RESERVA } from '../../components/reservas/constants';
import { splitStoredFlightNumber, parseFlightCode } from '../../lib/flight-code';
import { isPagamentoPreenchido } from '../../utils/voucherTemplate';
import { getConfigTipoTransfer } from './transferTypesConfig';

export function findRota(reserva, grupoRota) {
  return reserva.rotas?.find((r) => r.grupoRota === grupoRota) || null;
}

export function formatEnderecoRota(rota) {
  if (!rota?.endereco?.trim()) return '—';
  return rota.endereco.trim();
}

export function getReservaTransferSummary(reserva) {
  const pickup = findRota(reserva, 'pickup');
  const dropoff = findRota(reserva, 'dropoff');
  const scheduledAt = pickup?.horarioEmbarque || pickup?.horarioVoo || reserva.criadoEm;

  return {
    pickup,
    dropoff,
    pickupLabel: formatEnderecoRota(pickup),
    dropoffLabel: formatEnderecoRota(dropoff),
    scheduledAt,
  };
}

export function getVooResumo(reserva) {
  const cfg = getConfigTipoTransfer(reserva.tipoServico);
  const candidatos = [];
  if (cfg.vooPickup) candidatos.push(findRota(reserva, 'pickup'));
  if (cfg.vooDropoff) candidatos.push(findRota(reserva, 'dropoff'));
  if (cfg.vooVoltaDropoff) candidatos.push(findRota(reserva, 'return_dropoff'));
  if (cfg.vooVoltaPickup) candidatos.push(findRota(reserva, 'return_pickup'));

  const rota = candidatos.find((r) => r?.numeroVoo?.trim())
    || reserva.rotas?.find((r) => r.numeroVoo?.trim());

  if (!rota?.numeroVoo?.trim()) return null;

  const { flightCode, airportCode } = splitStoredFlightNumber(rota.numeroVoo);
  const parsed = parseFlightCode(flightCode);

  return {
    codigo: parsed?.formatted || flightCode,
    companhia: rota.companhiaAerea?.trim() || '',
    aeroporto: airportCode || '',
    horarioVoo: rota.horarioVoo,
  };
}

export function formatAgendamento(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return {
    data: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    hora: d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  };
}

export function rotuloOrigemReserva(valor) {
  return ORIGENS_RESERVA.find((o) => o.valor === valor)?.rotulo || valor || '—';
}

export function statusFinanceiroReserva(reserva) {
  if (isPagamentoPreenchido(reserva)) {
    return {
      rotulo: reserva.formaPagamento || 'Pago',
      classe: 'bg-emerald-100 text-emerald-700',
    };
  }
  return { rotulo: 'Pendente', classe: 'bg-amber-100 text-amber-700' };
}

export function formatContagem(qtd, singular, plural) {
  const n = Number(qtd) || 0;
  return `${n} ${n === 1 ? singular : plural}`;
}

export function textoBuscaReserva(reserva) {
  const summary = getReservaTransferSummary(reserva);
  const voo = getVooResumo(reserva);
  return [
    reserva.codigo,
    reserva.referenciaExterna,
    reserva.passageiro?.nome,
    reserva.passageiro?.telefone,
    reserva.motorista?.nome,
    reserva.veiculo?.placa,
    reserva.parceiroOta?.nome,
    reserva.parceiro,
    summary.pickupLabel,
    summary.dropoffLabel,
    voo?.codigo,
    voo?.companhia,
    voo?.aeroporto,
  ].filter(Boolean).join(' ').toLowerCase();
}
