export default function TabelaPreviaTransfer({ previa, form, onAplicarCalculado }) {
  return (
    <div>
      <h4 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">Prévia de custo</h4>
      <div className="border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 border-b">
              <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Item</th>
              <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {previa.linhas.length === 0 ? (
              <tr>
                <td colSpan={2} className="px-4 py-3 text-sm text-slate-400">Informe os valores acima para calcular a prévia.</td>
              </tr>
            ) : (
              previa.linhas.map((linha, idx) => (
                <tr key={`${linha.item}-${idx}`} className={linha.destaque ? 'bg-amber-50' : ''}>
                  <td className={`px-4 py-2 ${linha.informativo ? 'text-slate-500 text-sm italic' : 'text-slate-700'}`}>{linha.item}</td>
                  <td className="px-4 py-2 text-slate-600 text-right">
                    {linha.informativo ? '—' : `R$ ${linha.valor.toFixed(2)}`}
                  </td>
                </tr>
              ))
            )}
            {previa.subtotalServico > 0 && (
              <tr className="bg-slate-50">
                <td className="px-4 py-2 text-slate-600 text-sm font-medium">Subtotal (serviço + extras)</td>
                <td className="px-4 py-2 text-slate-600 text-right font-medium">R$ {previa.subtotalServico.toFixed(2)}</td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t-2 border-indigo-200">
              <td className="px-4 py-3 font-bold text-slate-700">Valor total calculado</td>
              <td className="px-4 py-3 font-bold text-indigo-600 text-lg text-right">R$ {previa.valorTotal.toFixed(2)}</td>
            </tr>
            {form.valorManual && Number(form.valorReais) > 0 && (
              <tr className="bg-amber-50">
                <td className="px-4 py-3 text-sm text-amber-800">Valor informado manualmente</td>
                <td className="px-4 py-3 text-sm font-semibold text-amber-800 text-right">R$ {Number(form.valorReais).toFixed(2)}</td>
              </tr>
            )}
          </tfoot>
        </table>
      </div>
      {form.valorManual && previa.valorTotal > 0 && onAplicarCalculado && (
        <button type="button" onClick={onAplicarCalculado} className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800">
          Usar valor calculado (R$ {previa.valorTotal.toFixed(2)})
        </button>
      )}
    </div>
  );
}
