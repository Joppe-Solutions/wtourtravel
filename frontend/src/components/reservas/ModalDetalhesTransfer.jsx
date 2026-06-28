import BadgeStatusOperacional from './BadgeStatusOperacional';
import { centavosParaReais, formatarDataHora, rotuloTipoServico } from './utils';
import { getReservaTransferSummary, getVooResumo, rotuloOrigemReserva, statusFinanceiroReserva } from '../../pages/reservas/transferTableUtils';
import { TIPOS_TRANSFER } from '../../pages/reservas/transferTypesConfig';

export default function ModalDetalhesTransfer({ aberto, reserva, onFechar, onEditar }) {
  if (!aberto || !reserva) return null;

  const summary = getReservaTransferSummary(reserva);
  const voo = getVooResumo(reserva);
  const financeiro = statusFinanceiroReserva(reserva);
  const parceiro = reserva.parceiroOta?.nome || reserva.parceiro;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-800 font-mono">{reserva.codigo}</h3>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <BadgeStatusOperacional status={reserva.status} />
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${financeiro.classe}`}>
                {financeiro.rotulo}
              </span>
            </div>
          </div>
          <button type="button" onClick={onFechar} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg">
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm">
          <Secao titulo="Cliente">
            <Linha label="Nome" valor={reserva.passageiro?.nome} />
            <Linha label="Telefone" valor={reserva.passageiro?.telefone} />
            <Linha label="Passageiros / bagagens" valor={`${reserva.passageiros} / ${reserva.bagagens}`} />
          </Secao>

          <Secao titulo="Serviço">
            <Linha label="Tipo" valor={rotuloTipoServico(reserva.tipoServico, TIPOS_TRANSFER)} />
            <Linha label="Origem" valor={rotuloOrigemReserva(reserva.origemReserva)} />
            <Linha label="Parceiro B2B" valor={parceiro} />
            <Linha label="Ref. externa" valor={reserva.referenciaExterna} />
            <Linha label="Agendamento" valor={formatarDataHora(summary.scheduledAt)} />
          </Secao>

          <Secao titulo="Rota">
            <Linha label="Embarque" valor={summary.pickupLabel} />
            <Linha label="Destino" valor={summary.dropoffLabel} />
            {voo && (
              <Linha label="Voo" valor={[voo.codigo, voo.companhia, voo.aeroporto].filter(Boolean).join(' · ')} />
            )}
          </Secao>

          <Secao titulo="Operação">
            <Linha label="Motorista" valor={reserva.motorista?.nome} />
            <Linha
              label="Veículo"
              valor={reserva.veiculo ? [reserva.veiculo.placa, reserva.veiculo.modelo].filter(Boolean).join(' · ') : null}
            />
          </Secao>

          <Secao titulo="Financeiro">
            <Linha
              label="Valor total"
              valor={reserva.valorTotalCentavos != null ? `R$ ${centavosParaReais(reserva.valorTotalCentavos)}` : null}
            />
            <Linha label="Forma pagamento" valor={reserva.formaPagamento} />
          </Secao>

          {reserva.status === 'no_show' && reserva.motivoNoShow && (
            <Secao titulo="No Show">
              <p className="text-slate-700 bg-orange-50 border border-orange-100 rounded-lg px-3 py-2">
                {reserva.motivoNoShow}
              </p>
            </Secao>
          )}

          {reserva.observacao && (
            <Secao titulo="Observações">
              <p className="text-slate-600 whitespace-pre-wrap">{reserva.observacao}</p>
            </Secao>
          )}
        </div>

        <div className="border-t px-6 py-4 flex gap-3 justify-end">
          {onEditar && (
            <button
              type="button"
              onClick={() => { onFechar(); onEditar(reserva); }}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
            >
              <i className="fas fa-edit mr-2"></i>Editar
            </button>
          )}
          <button type="button" onClick={onFechar} className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200">
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

function Secao({ titulo, children }) {
  return (
    <div>
      <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-2">{titulo}</h4>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function Linha({ label, valor }) {
  return (
    <div className="flex gap-2 py-0.5">
      <span className="text-slate-400 shrink-0 w-36">{label}</span>
      <span className="text-slate-800 font-medium">{valor || '—'}</span>
    </div>
  );
}
