import { LABEL_ACAO_STATUS, TRANSICOES_STATUS } from '../../components/reservas/constants';

/** @typedef {'request'|'schedule'|'start_progress'|'no_show'|'cancel'|'archive'|'restore'|'finish'} TransferAcaoKey */

/** @type {Record<TransferAcaoKey, { statusAlvo?: string; label: string; icone: string; perigo?: boolean; requerNoShow?: boolean; restaurar?: boolean }>} */
export const DEFINICOES_ACAO = {
  request: { statusAlvo: 'requested', label: LABEL_ACAO_STATUS.requested, icone: 'fa-paper-plane' },
  schedule: { statusAlvo: 'scheduled', label: LABEL_ACAO_STATUS.scheduled, icone: 'fa-calendar-check' },
  start_progress: { statusAlvo: 'in_progress', label: LABEL_ACAO_STATUS.in_progress, icone: 'fa-play' },
  no_show: { statusAlvo: 'no_show', label: LABEL_ACAO_STATUS.no_show, icone: 'fa-user-slash', perigo: true, requerNoShow: true },
  cancel: { statusAlvo: 'canceled', label: LABEL_ACAO_STATUS.canceled, icone: 'fa-ban', perigo: true },
  archive: { statusAlvo: 'archived', label: LABEL_ACAO_STATUS.archived, icone: 'fa-archive', perigo: true },
  finish: { statusAlvo: 'finished', label: LABEL_ACAO_STATUS.finished, icone: 'fa-check-circle' },
  restore: { label: 'Restaurar', icone: 'fa-undo', restaurar: true },
};

/** @type {Record<string, TransferAcaoKey[]>} */
const ACOES_POR_STATUS = {
  draft: ['request', 'schedule', 'cancel', 'archive'],
  requested: ['schedule', 'cancel', 'archive'],
  scheduled: ['start_progress', 'no_show', 'cancel', 'archive', 'finish'],
  in_progress: ['no_show', 'cancel', 'archive', 'finish'],
  no_show: ['archive'],
  canceled: ['archive'],
  archived: ['restore', 'finish'],
  finished: [],
};

const ACOES_BULK_ATIVAS = ['request', 'schedule', 'start_progress', 'no_show', 'cancel', 'archive', 'finish'];
const ACOES_BULK_ARQUIVADAS = ['restore', 'finish'];

const MAP_STATUS_PARA_ACAO = {
  requested: 'request',
  scheduled: 'schedule',
  in_progress: 'start_progress',
  no_show: 'no_show',
  canceled: 'cancel',
  archived: 'archive',
  finished: 'finish',
};

export function transferPodeEditar(reserva) {
  return !['archived', 'canceled', 'finished', 'no_show'].includes(reserva.status);
}

export function transferSelecionavel(reserva, aba) {
  if (aba === 'arquivadas') return reserva.status === 'archived';
  return reserva.status !== 'archived';
}

export function getAcoesLinha(reserva) {
  const chaves = ACOES_POR_STATUS[reserva.status] || [];
  return chaves.map((key) => ({ key, ...DEFINICOES_ACAO[key] }));
}

export function getAcoesBulk(abaArquivadas) {
  const chaves = abaArquivadas ? ACOES_BULK_ARQUIVADAS : ACOES_BULK_ATIVAS;
  return chaves.map((key) => ({ key, ...DEFINICOES_ACAO[key] }));
}

export function transferPodeAcao(reserva, acaoKey) {
  const def = DEFINICOES_ACAO[acaoKey];
  if (!def) return false;
  if (def.restaurar) return reserva.status === 'archived';
  if (def.statusAlvo) {
    return (TRANSICOES_STATUS[reserva.status] || []).includes(def.statusAlvo);
  }
  return false;
}

export function filtrarTransfersParaAcao(transfers, acaoKey) {
  return transfers.filter((t) => transferPodeAcao(t, acaoKey));
}

export function acaoKeyParaStatus(acaoKey) {
  return DEFINICOES_ACAO[acaoKey]?.statusAlvo || null;
}

export function statusParaAcaoKey(status) {
  return MAP_STATUS_PARA_ACAO[status] || null;
}

export function mensagemConfirmacaoAcao(acaoKey, quantidade) {
  const def = DEFINICOES_ACAO[acaoKey];
  if (!def) return '';
  const n = quantidade;
  const uma = n === 1;

  const map = {
    request: uma ? 'Marcar este transfer como solicitado?' : `Marcar ${n} transfers como solicitados?`,
    schedule: uma ? 'Agendar este transfer?' : `Agendar ${n} transfers selecionados?`,
    start_progress: uma ? 'Iniciar este transfer (em andamento)?' : `Iniciar ${n} transfers (em andamento)?`,
    no_show: uma
      ? 'O passageiro não compareceu. Será necessário informar o motivo.'
      : `Marcar ${n} transfers como No Show. O mesmo motivo será aplicado a todos.`,
    cancel: uma ? 'Cancelar este transfer?' : `Cancelar ${n} transfers selecionados?`,
    archive: uma
      ? 'Arquivar este transfer? Ele sairá das listagens ativas.'
      : `Arquivar ${n} transfers selecionados?`,
    finish: uma ? 'Finalizar este transfer?' : `Finalizar ${n} transfers selecionados?`,
    restore: uma
      ? 'Restaurar este transfer ao status anterior ao arquivamento?'
      : `Restaurar ${n} transfers arquivados?`,
  };
  return map[acaoKey] || `Confirmar ação em ${n} transfer(s)?`;
}
