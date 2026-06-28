export function formatarDataHora(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function centavosParaReais(centavos) {
  if (centavos == null || centavos === '') return '';
  return (Number(centavos) / 100).toFixed(2);
}

export function reaisParaCentavos(reais) {
  if (reais === '' || reais == null) return null;
  return Math.round(Number(String(reais).replace(',', '.')) * 100);
}

export function obterHorarioEmbarque(reserva) {
  const pickup = reserva.rotas?.find((r) => r.grupoRota === 'pickup');
  return pickup?.horarioEmbarque ? new Date(pickup.horarioEmbarque) : null;
}

export function reservaNaAba(reserva, aba) {
  const status = reserva.status;
  const embarque = obterHorarioEmbarque(reserva);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  if (aba === 'arquivadas') return status === 'archived';
  if (status === 'archived') return false;

  if (aba === 'rascunhos') return status === 'draft';
  if (aba === 'em_andamento') return status === 'in_progress';
  if (aba === 'no_show') return status === 'no_show';

  if (aba === 'proximas') {
    if (!['requested', 'scheduled'].includes(status)) return false;
    if (!embarque) return true;
    const diaEmbarque = new Date(embarque);
    diaEmbarque.setHours(0, 0, 0, 0);
    return diaEmbarque >= hoje;
  }

  if (aba === 'concluidas') {
    if (['finished', 'canceled'].includes(status)) return true;
    if (status === 'scheduled' && embarque) {
      const diaEmbarque = new Date(embarque);
      diaEmbarque.setHours(0, 0, 0, 0);
      return diaEmbarque < hoje;
    }
    return false;
  }

  return true;
}

export function rotuloTipoServico(valor, tipos) {
  return tipos.find((t) => t.valor === valor)?.rotulo || valor;
}

export function reservaNaAbaAprovacao(registro, aba) {
  const status = registro.statusAprovacao || 'Pendente';
  if (aba === 'pendentes') return status === 'Pendente';
  if (aba === 'aprovadas') return status === 'Aprovado';
  if (aba === 'negadas') return status === 'Negado';
  return true;
}
