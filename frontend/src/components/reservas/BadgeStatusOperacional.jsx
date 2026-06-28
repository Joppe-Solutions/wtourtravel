import { CORES_STATUS_OPERACIONAL, LABEL_STATUS_OPERACIONAL } from './constants';

export default function BadgeStatusOperacional({ status }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${CORES_STATUS_OPERACIONAL[status] || 'bg-slate-100 text-slate-600'}`}>
      {LABEL_STATUS_OPERACIONAL[status] || status}
    </span>
  );
}
