import { INPUT } from './constants';

export default function TransferFormExtrasCatalogo({
  extras = [],
  selecionados = [],
  onToggle,
  onQuantidadeChange,
  erroCarregamento = '',
}) {
  const ativos = extras.filter((e) => e.ativo !== false);

  return (
    <div className="pt-6 border-t border-slate-100 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Extras opcionais</h3>
        <p className="text-xs text-slate-500 mt-1">Itens adicionais cobrados à parte (cadastro em Cadastro → Extras).</p>
      </div>

      {erroCarregamento && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-100 text-sm text-rose-700">
          <i className="fas fa-exclamation-circle mr-2"></i>
          {erroCarregamento}
        </div>
      )}

      {!erroCarregamento && ativos.length === 0 && (
        <p className="text-sm text-slate-400">Nenhum extra cadastrado. Cadastre em Cadastro → Extras.</p>
      )}

      {ativos.length > 0 && (
        <div className="space-y-3">
          {ativos.map((extra) => {
            const sel = selecionados.find((s) => Number(s.extraId) === extra.id);
            const marcado = !!sel;
            const qtd = sel?.quantidade || '1';
            const subtotal = marcado ? (Number(extra.valor) || 0) * Math.max(1, Number(qtd)) : 0;

            return (
              <div key={extra.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                <label className="flex items-start gap-3 flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={marcado}
                    onChange={(e) => onToggle(extra.id, e.target.checked)}
                    className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    <span className="font-medium text-slate-800">{extra.nome}</span>
                    {extra.descricao && <span className="block text-xs text-slate-500 mt-0.5">{extra.descricao}</span>}
                    <span className="block text-sm text-indigo-600 font-semibold mt-1">R$ {Number(extra.valor || 0).toFixed(2)} / un.</span>
                  </span>
                </label>
                {marcado && (
                  <div className="flex items-center gap-3 shrink-0">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Qtd</label>
                      <input
                        type="number"
                        min="1"
                        value={qtd}
                        onChange={(e) => onQuantidadeChange(extra.id, e.target.value)}
                        className={`${INPUT} w-20 py-1.5`}
                      />
                    </div>
                    <div className="text-right min-w-[90px]">
                      <span className="block text-xs text-slate-500">Subtotal</span>
                      <span className="font-semibold text-slate-800">R$ {subtotal.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
