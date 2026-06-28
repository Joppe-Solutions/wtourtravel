import { mensagemConfirmacaoAcao, DEFINICOES_ACAO } from '../../pages/reservas/transferStatusActions';

export default function ModalConfirmacaoTransfer({
  aberto,
  acaoKey,
  quantidade = 1,
  codigoReferencia,
  processando = false,
  onConfirmar,
  onFechar,
}) {
  if (!aberto || !acaoKey) return null;

  const def = DEFINICOES_ACAO[acaoKey];
  const titulo = def?.label || 'Confirmar ação';
  const perigo = def?.perigo;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
        <h3 className="text-lg font-bold text-slate-800 mb-2">{titulo}</h3>
        {codigoReferencia && quantidade === 1 && (
          <p className="text-sm text-slate-500 mb-2">
            Transfer <strong>{codigoReferencia}</strong>
          </p>
        )}
        <p className="text-sm text-slate-600 mb-6">{mensagemConfirmacaoAcao(acaoKey, quantidade)}</p>
        {acaoKey === 'cancel' && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mb-4">
            O transfer permanecerá no sistema com status cancelado.
          </p>
        )}
        {acaoKey === 'archive' && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mb-4">
            O transfer sairá das listagens ativas e ficará na aba Arquivadas.
          </p>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            disabled={processando}
            onClick={onConfirmar}
            className={`flex-1 py-3 rounded-xl font-semibold text-white transition-colors disabled:opacity-60 ${
              perigo ? 'bg-rose-600 hover:bg-rose-700' : 'gradient-btn'
            }`}
          >
            {processando ? 'Processando...' : 'Confirmar'}
          </button>
          <button
            type="button"
            disabled={processando}
            onClick={onFechar}
            className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl font-semibold hover:bg-slate-200 transition-colors disabled:opacity-60"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
