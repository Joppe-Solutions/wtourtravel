export default function BulkActionBar({ selectedCount, itemLabel = 'transfers', onClear, actions = [] }) {
  if (selectedCount <= 0) return null;

  return (
    <div className="bulk-action-bar">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-indigo-900">
          {selectedCount} {itemLabel} selecionado{selectedCount !== 1 ? 's' : ''}
        </span>
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-slate-500 hover:text-slate-700 underline"
        >
          Limpar seleção
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions.map((acao) => (
          <button
            key={acao.key}
            type="button"
            onClick={acao.onClick}
            disabled={acao.disabled}
            className={`bulk-action-btn ${acao.perigo ? 'bulk-action-btn-danger' : ''}`}
          >
            <i className={`fas ${acao.icone} text-xs`}></i>
            {acao.label}
          </button>
        ))}
      </div>
    </div>
  );
}
