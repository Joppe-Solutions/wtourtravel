import { useEffect, useRef, useState } from 'react';
import { getAcoesLinha, transferPodeEditar } from '../../pages/reservas/transferStatusActions';

export default function MenuAcoesReserva({
  reserva,
  onEditar,
  onAtribuir,
  onDuplicar,
  onAcaoStatus,
  onExcluir,
}) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef(null);
  const acoesStatus = getAcoesLinha(reserva);
  const bloqueado = !transferPodeEditar(reserva);

  useEffect(() => {
    function fechar(e) {
      if (ref.current && !ref.current.contains(e.target)) setAberto(false);
    }
    document.addEventListener('mousedown', fechar);
    return () => document.removeEventListener('mousedown', fechar);
  }, []);

  function executar(fn) {
    setAberto(false);
    fn();
  }

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-colors"
        title="Mais ações"
      >
        <i className="fas fa-ellipsis-v"></i>
      </button>

      {aberto && (
        <div className="table-actions-menu">
          {!bloqueado && (
            <>
              <button type="button" className="table-actions-item" onClick={() => executar(() => onEditar(reserva))}>
                <i className="fas fa-edit text-indigo-600 w-4"></i> Editar
              </button>
              <button type="button" className="table-actions-item" onClick={() => executar(() => onAtribuir(reserva))}>
                <i className="fas fa-user-check text-slate-600 w-4"></i> Atribuir motorista/veículo
              </button>
              <button type="button" className="table-actions-item" onClick={() => executar(() => onDuplicar(reserva))}>
                <i className="fas fa-copy text-slate-600 w-4"></i> Duplicar como rascunho
              </button>
              {acoesStatus.length > 0 && <div className="border-t border-slate-100 my-1"></div>}
            </>
          )}

          {acoesStatus.map((acao) => (
            <button
              key={acao.key}
              type="button"
              className={`table-actions-item ${acao.perigo ? 'text-rose-600' : ''}`}
              onClick={() => executar(() => onAcaoStatus(acao.key, [reserva]))}
            >
              <i className={`fas ${acao.icone} w-4`}></i>
              {acao.label}
            </button>
          ))}

          {reserva.status === 'draft' && (
            <>
              <div className="border-t border-slate-100 my-1"></div>
              <button type="button" className="table-actions-item text-rose-600" onClick={() => executar(() => onExcluir(reserva))}>
                <i className="fas fa-trash-alt w-4"></i> Excluir rascunho
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
