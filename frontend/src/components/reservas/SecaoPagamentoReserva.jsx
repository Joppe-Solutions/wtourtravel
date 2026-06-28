import { FORMAS_PAGAMENTO_PASSEIO, MODALIDADES_PAGAMENTO_PASSEIO, INPUT } from './constants';
import { isPagamentoPreenchido } from '../../utils/voucherTemplate';

export default function SecaoPagamentoReserva({
  form,
  onChange,
  onComprovante,
  valorTotalParaParcela = 0,
  showTitle = true,
}) {
  const pagamentoPreenchido = isPagamentoPreenchido(form);

  const valorParcela = form.modalidadePagamento === 'Parcelado' && form.numeroParcelas
    ? (valorTotalParaParcela / Number(form.numeroParcelas)).toFixed(2)
    : '';

  function handleField(name, value) {
    if (name === 'modalidadePagamento' && value === 'À Vista') {
      onChange({ modalidadePagamento: value, dataPagamento: '', numeroParcelas: '' });
      return;
    }
    onChange({ [name]: value });
  }

  const campos = (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Forma de pagamento</label>
          <select value={form.formaPagamento} onChange={(e) => handleField('formaPagamento', e.target.value)} className={INPUT}>
            <option value="">Selecione</option>
            {FORMAS_PAGAMENTO_PASSEIO.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Modalidade</label>
          <select value={form.modalidadePagamento} onChange={(e) => handleField('modalidadePagamento', e.target.value)} className={INPUT}>
            <option value="">Selecione</option>
            {MODALIDADES_PAGAMENTO_PASSEIO.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        {form.modalidadePagamento === 'Parcelado' && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Data de pagamento</label>
            <input type="date" value={form.dataPagamento} onChange={(e) => handleField('dataPagamento', e.target.value)} className={INPUT} />
          </div>
        )}
      </div>

      {form.modalidadePagamento === 'Parcelado' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Número de parcelas</label>
            <input type="number" min="2" value={form.numeroParcelas} onChange={(e) => handleField('numeroParcelas', e.target.value)} className={INPUT} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Valor por parcela (calculado)</label>
            <input type="text" readOnly value={valorParcela ? `R$ ${valorParcela}` : '—'} className={`${INPUT} bg-slate-100 cursor-not-allowed`} />
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Comprovante de pagamento (PDF)</label>
        <input type="file" accept="application/pdf" onChange={onComprovante}
          className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition-all" />
        {form.comprovantePagamento && (
          <p className="text-xs text-emerald-600 mt-1"><i className="fas fa-check-circle mr-1"></i>Comprovante carregado</p>
        )}
      </div>
    </>
  );

  if (!showTitle) {
    return <div className="space-y-6">{campos}</div>;
  }

  return (
    <div className="pt-6 border-t border-slate-100">
      <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">
        Informações de Pagamento
        {!pagamentoPreenchido && (
          <span className="ml-3 align-middle text-[10px] font-bold normal-case tracking-normal text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
            Pendente — documento será orçamento
          </span>
        )}
      </h3>
      <div className="space-y-6">{campos}</div>
    </div>
  );
}
