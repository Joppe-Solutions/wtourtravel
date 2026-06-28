import BadgeStatusOperacional from './BadgeStatusOperacional';
import MenuAcoesReserva from './MenuAcoesReserva';
import { centavosParaReais, rotuloTipoServico } from './utils';
import { obterIniciais } from '../../utils';
import { isPagamentoPreenchido } from '../../utils/voucherTemplate';
import {
  formatAgendamento,
  formatContagem,
  getReservaTransferSummary,
  getVooResumo,
  rotuloOrigemReserva,
  statusFinanceiroReserva,
} from '../../pages/reservas/transferTableUtils';
import { TIPOS_TRANSFER } from '../../pages/reservas/transferTypesConfig';
import { transferPodeEditar, transferSelecionavel } from '../../pages/reservas/transferStatusActions';

function AvatarIniciais({ nome, className = 'bg-indigo-100 text-indigo-700' }) {
  return (
    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold shrink-0 ${className}`}>
      {obterIniciais(nome || '?')}
    </span>
  );
}

function CelulaReserva({ reserva }) {
  const tipoRotulo = rotuloTipoServico(reserva.tipoServico, TIPOS_TRANSFER);
  const categoria = reserva.categoriaVeiculo?.nome || reserva.veiculo?.categoriaVeiculo?.nome;

  return (
    <div className="min-w-[118px] space-y-1">
      <strong className="font-mono font-bold text-slate-800">{reserva.codigo}</strong>
      {reserva.referenciaExterna && (
        <p className="text-[11px] text-slate-500 truncate max-w-[140px]" title={reserva.referenciaExterna}>
          {reserva.referenciaExterna}
        </p>
      )}
      <div className="flex flex-col gap-1">
        <span className="text-[11px] text-slate-500">{rotuloOrigemReserva(reserva.origemReserva)}</span>
        <div className="flex flex-wrap gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
            {tipoRotulo}
          </span>
          {categoria && (
            <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {categoria}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function CelulaAgendamento({ scheduledAt }) {
  const ag = formatAgendamento(scheduledAt);
  if (!ag) return <span className="text-slate-400">—</span>;
  return (
    <div className="flex flex-col gap-1.5 text-sm text-slate-600 font-medium whitespace-nowrap">
      <span><i className="fas fa-calendar-alt text-slate-400 mr-2 w-4"></i>{ag.data}</span>
      <span><i className="fas fa-clock text-slate-400 mr-2 w-4"></i>{ag.hora}</span>
    </div>
  );
}

function CelulaCliente({ reserva }) {
  const nome = reserva.passageiro?.nome || '—';
  return (
    <div className="flex items-center gap-3 min-w-[200px]">
      <AvatarIniciais nome={nome} />
      <div className="min-w-0">
        <p className="font-semibold text-slate-800 truncate">{nome}</p>
        <p className="text-xs text-slate-500">{reserva.passageiro?.telefone || '—'}</p>
        <p className="text-[11px] text-slate-400 mt-0.5">
          {formatContagem(reserva.passageiros, 'passageiro', 'passageiros')} ·{' '}
          {formatContagem(reserva.bagagens, 'bagagem', 'bagagens')}
        </p>
      </div>
    </div>
  );
}

function CelulaRota({ reserva }) {
  const summary = getReservaTransferSummary(reserva);
  const voo = getVooResumo(reserva);

  return (
    <div className="flex flex-col gap-2 min-w-[280px] max-w-[420px]">
      <div className="flex items-start gap-2">
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-white text-[10px] font-bold shrink-0 mt-0.5">A</span>
        <div className="min-w-0">
          <span className="block text-[10px] font-semibold uppercase text-emerald-600">Embarque</span>
          <strong className="block text-sm text-slate-800 leading-snug break-words">{summary.pickupLabel}</strong>
        </div>
      </div>
      {summary.dropoff?.endereco && (
        <div className="flex items-start gap-2">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold shrink-0 mt-0.5">B</span>
          <div className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase text-rose-600">Destino</span>
            <strong className="block text-sm text-slate-800 leading-snug break-words">{summary.dropoffLabel}</strong>
          </div>
        </div>
      )}
      {voo && (
        <div className="ml-7 flex flex-wrap items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs">
          <i className="fas fa-plane text-indigo-500"></i>
          <strong className="text-slate-800">{voo.codigo}</strong>
          {voo.companhia && <span className="text-slate-500">{voo.companhia}</span>}
          {voo.aeroporto && <span className="text-indigo-600 font-semibold">{voo.aeroporto}</span>}
        </div>
      )}
    </div>
  );
}

function CelulaOperacao({ reserva }) {
  const motorista = reserva.motorista?.nome;
  const veiculo = reserva.veiculo
    ? [reserva.veiculo.placa, reserva.veiculo.modelo].filter(Boolean).join(' · ')
    : null;

  if (!motorista && !veiculo) {
    return <span className="text-slate-400 text-sm">Não atribuído</span>;
  }

  return (
    <div className="flex items-center gap-3 min-w-[160px]">
      <AvatarIniciais nome={motorista || 'M'} className="bg-slate-200 text-slate-700" />
      <div className="min-w-0">
        <p className="font-semibold text-slate-800 truncate">{motorista || '—'}</p>
        <p className="text-xs text-slate-500 truncate">{veiculo || '—'}</p>
      </div>
    </div>
  );
}

function CelulaFinanceiro({ reserva }) {
  const financeiro = statusFinanceiroReserva(reserva);
  const valor = reserva.valorTotalCentavos != null ? `R$ ${centavosParaReais(reserva.valorTotalCentavos)}` : '—';

  return (
    <div className="min-w-[100px] whitespace-nowrap">
      <p className="text-slate-800 font-semibold">{valor}</p>
      <span className={`inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${financeiro.classe}`}>
        {financeiro.rotulo}
      </span>
    </div>
  );
}

export default function TransferTabelaReservas({
  reservas,
  abaAtiva = 'todas',
  selectedIds = [],
  onSelectionChange,
  onVerDetalhes,
  onGerarDocumento,
  onEditar,
  onAtribuir,
  onDuplicar,
  onAcaoStatus,
  onExcluir,
}) {
  const idsPagina = reservas.map((r) => r.id);
  const selecionaveis = reservas.filter((r) => transferSelecionavel(r, abaAtiva));
  const todosSelecionados = selecionaveis.length > 0 && selecionaveis.every((r) => selectedIds.includes(r.id));
  const algunsSelecionados = selecionaveis.some((r) => selectedIds.includes(r.id)) && !todosSelecionados;

  function toggleTodos() {
    if (todosSelecionados) {
      onSelectionChange(selectedIds.filter((id) => !idsPagina.includes(id)));
    } else {
      const novos = new Set([...selectedIds, ...selecionaveis.map((r) => r.id)]);
      onSelectionChange([...novos]);
    }
  }

  function toggleUm(id) {
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((x) => x !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  }

  if (reservas.length === 0) {
    return (
      <p className="px-6 py-10 text-center text-slate-400 text-sm">Nenhum registro encontrado.</p>
    );
  }

  return (
    <table className="w-full text-left transfers-datatable min-w-[1240px]">
      <thead>
        <tr className="bg-slate-50 border-b">
          <th className="px-3 py-3 w-10 no-print">
            <input
              type="checkbox"
              checked={todosSelecionados}
              ref={(el) => { if (el) el.indeterminate = algunsSelecionados; }}
              onChange={toggleTodos}
              disabled={selecionaveis.length === 0}
              className="rounded border-slate-300"
              title="Selecionar todos"
            />
          </th>
          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Reserva</th>
          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Agendamento</th>
          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Cliente</th>
          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Parceiro B2B</th>
          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase min-w-[300px]">Rota</th>
          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Operação</th>
          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Status</th>
          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Financeiro</th>
          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase text-right no-print min-w-[140px]">Ações</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {reservas.map((reserva) => {
          const parceiro = reserva.parceiroOta?.nome || reserva.parceiro;
          const summary = getReservaTransferSummary(reserva);
          const podeEditar = transferPodeEditar(reserva);
          const selecionavel = transferSelecionavel(reserva, abaAtiva);

          return (
            <tr key={reserva.id} className="table-row-highlight transition-colors align-top">
              <td className="px-3 py-4 no-print">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(reserva.id)}
                  disabled={!selecionavel}
                  onChange={() => toggleUm(reserva.id)}
                  className="rounded border-slate-300 disabled:opacity-30"
                />
              </td>
              <td className="px-4 py-4"><CelulaReserva reserva={reserva} /></td>
              <td className="px-4 py-4"><CelulaAgendamento scheduledAt={summary.scheduledAt} /></td>
              <td className="px-4 py-4"><CelulaCliente reserva={reserva} /></td>
              <td className="px-4 py-4 text-sm text-slate-600 whitespace-nowrap">{parceiro || '—'}</td>
              <td className="px-4 py-4"><CelulaRota reserva={reserva} /></td>
              <td className="px-4 py-4"><CelulaOperacao reserva={reserva} /></td>
              <td className="px-4 py-4">
                <BadgeStatusOperacional status={reserva.status} />
                {reserva.status === 'no_show' && reserva.motivoNoShow && (
                  <p className="text-[10px] text-orange-700 mt-1 max-w-[140px] line-clamp-2" title={reserva.motivoNoShow}>
                    {reserva.motivoNoShow}
                  </p>
                )}
              </td>
              <td className="px-4 py-4"><CelulaFinanceiro reserva={reserva} /></td>
              <td className="px-4 py-4 text-right no-print">
                <div className="flex justify-end items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onVerDetalhes(reserva)}
                    title="Ver detalhes"
                    className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
                  >
                    <i className="fas fa-eye"></i>
                  </button>
                  {podeEditar && (
                    <button
                      type="button"
                      onClick={() => onEditar(reserva)}
                      title="Editar"
                      className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onGerarDocumento(reserva)}
                    title={isPagamentoPreenchido(reserva) ? 'Imprimir Voucher' : 'Imprimir Orçamento'}
                    className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
                  >
                    <i className="fas fa-print"></i>
                  </button>
                  <MenuAcoesReserva
                    reserva={reserva}
                    onEditar={onEditar}
                    onAtribuir={onAtribuir}
                    onDuplicar={onDuplicar}
                    onAcaoStatus={onAcaoStatus}
                    onExcluir={onExcluir}
                  />
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
