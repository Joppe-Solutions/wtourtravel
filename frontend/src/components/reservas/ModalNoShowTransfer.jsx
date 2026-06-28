import { useState } from 'react';
import { INPUT, MOTIVOS_NO_SHOW } from './constants';

export default function ModalNoShowTransfer({
  aberto,
  transfers = [],
  processando = false,
  onConfirmar,
  onFechar,
}) {
  const [motivo, setMotivo] = useState('');
  const [motivoOutro, setMotivoOutro] = useState('');

  if (!aberto) return null;

  const quantidade = transfers.length;
  const motivoFinal = motivo === 'Outro' ? motivoOutro.trim() : motivo;
  const podeConfirmar = motivo && (motivo !== 'Outro' || motivoOutro.trim());

  function fechar() {
    setMotivo('');
    setMotivoOutro('');
    onFechar();
  }

  function confirmar() {
    if (!podeConfirmar) return;
    onConfirmar(motivoFinal);
    setMotivo('');
    setMotivoOutro('');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-lg w-full">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
            <i className="fas fa-user-slash text-orange-600"></i>
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">Marcar No Show</h3>
            <p className="text-sm text-slate-500 mt-1">
              {quantidade === 1
                ? `Transfer ${transfers[0]?.codigo || ''} — o passageiro não compareceu.`
                : `${quantidade} transfers selecionados — informe o motivo (aplicado a todos).`}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Motivo do No Show <span className="text-rose-500">*</span>
            </label>
            <div className="space-y-2">
              {MOTIVOS_NO_SHOW.map((opcao) => (
                <label
                  key={opcao}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    motivo === opcao ? 'border-orange-400 bg-orange-50' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="motivoNoShow"
                    value={opcao}
                    checked={motivo === opcao}
                    onChange={() => setMotivo(opcao)}
                    className="mt-0.5"
                  />
                  <span className="text-sm text-slate-700">{opcao}</span>
                </label>
              ))}
            </div>
          </div>

          {motivo === 'Outro' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Descreva o motivo</label>
              <textarea
                value={motivoOutro}
                onChange={(e) => setMotivoOutro(e.target.value)}
                rows={3}
                placeholder="Explique o que aconteceu..."
                className={`${INPUT} resize-none`}
              />
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-8">
          <button
            type="button"
            disabled={!podeConfirmar || processando}
            onClick={confirmar}
            className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-xl font-semibold disabled:opacity-50 transition-colors"
          >
            {processando ? 'Salvando...' : 'Confirmar No Show'}
          </button>
          <button
            type="button"
            disabled={processando}
            onClick={fechar}
            className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl font-semibold hover:bg-slate-200 transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
