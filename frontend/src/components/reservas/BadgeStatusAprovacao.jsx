import { CORES_STATUS_APROVACAO, LABEL_STATUS_APROVACAO } from './constants';

export default function BadgeStatusAprovacao({ status = 'Pendente' }) {
  const rotulo = LABEL_STATUS_APROVACAO[status] || status;
  const cores = CORES_STATUS_APROVACAO[status] || 'bg-slate-100 text-slate-600';
  const icone = status === 'Aprovado' ? 'fa-check-circle' : status === 'Negado' ? 'fa-times-circle' : 'fa-clock';

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${cores}`}>
      <i className={`fas ${icone}`}></i> {rotulo}
    </span>
  );
}
