import { useState, useEffect } from 'react';
import { listar, atualizar, patchComId } from '../api';
import { centavosParaReais, formatarDataHora, rotuloTipoServico } from '../components/reservas/utils';
import { RECURSO_TRANSFER } from '../components/reservas/constants';
import { abrirDocumentoPasseio, isPagamentoPreenchido } from '../utils/voucherTemplate';
import { abrirDocumentoTransfer, montarDadosDocumentoTransfer } from '../utils/voucherTransferTemplate';
import { useEmpresaBranding } from '../EmpresaBrandingContext';
import { TIPOS_TRANSFER } from './reservas/transferTypesConfig';

const MOTIVOS_NEGACAO = [
  'Desistência do cliente',
  'Condições climáticas adversas',
  'Veículo indisponível',
  'Guia indisponível',
  'Pagamento não confirmado',
  'Problema operacional',
  'Solicitação fora do prazo',
  'Valor fora do tarifário',
  'Outros',
];

const ITENS_POR_PAGINA = 10;

function BadgeStatus({ status }) {
  if (status === 'Aprovado') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
      <i className="fas fa-check-circle"></i> Aprovado
    </span>
  );
  if (status === 'Negado') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
      <i className="fas fa-times-circle"></i> Negado
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
      <i className="fas fa-clock"></i> Pendente
    </span>
  );
}

export default function Gerente() {
  const { branding } = useEmpresaBranding();
  const [privativos, setPrivativos] = useState([]);
  const [compartilhados, setCompartilhados] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [aba, setAba] = useState('privativos'); // 'privativos' | 'compartilhados' | 'transfers'

  // filtros
  const [buscaPriv, setBuscaPriv] = useState('');
  const [statusFiltroPriv, setStatusFiltroPriv] = useState('');
  const [paginaPriv, setPaginaPriv] = useState(1);

  const [buscaComp, setBuscaComp] = useState('');
  const [statusFiltroComp, setStatusFiltroComp] = useState('');
  const [paginaComp, setPaginaComp] = useState(1);

  const [buscaTrans, setBuscaTrans] = useState('');
  const [statusFiltroTrans, setStatusFiltroTrans] = useState('');
  const [paginaTrans, setPaginaTrans] = useState(1);

  // modal negação
  const [modalNegacao, setModalNegacao] = useState({ visivel: false, id: null, tipo: null });
  const [motivoNegacao, setMotivoNegacao] = useState('');

  // modal detalhes
  const [modalDetalhes, setModalDetalhes] = useState({ visivel: false, registro: null, tipo: null });

  // item 2 — modal de escolha entre Orçamento e Voucher (quando o pagamento já está cadastrado)
  const [modalEscolhaImpressao, setModalEscolhaImpressao] = useState({ visivel: false, dados: null, id: null, tipo: null });

  useEffect(() => {
    carregarDados();
  }, []);

  async function carregarDados() {
    const [priv, comp, transfersLista] = await Promise.all([
      listar('itinerarios'),
      listar('passeios-compartilhados'),
      listar(RECURSO_TRANSFER),
    ]);
    setPrivativos(priv);
    setCompartilhados(comp);
    setTransfers(transfersLista);
  }

  // ---- Ações ----

  async function handleAprovar(id, tipo) {
    if (tipo === 'transfer') {
      await patchComId(RECURSO_TRANSFER, id, 'aprovacao', { statusAprovacao: 'Aprovado' });
    } else {
      const endpoint = tipo === 'privativo' ? 'itinerarios' : 'passeios-compartilhados';
      await atualizar(endpoint, id, { statusAprovacao: 'Aprovado' });
    }
    carregarDados();
  }

  async function confirmarNegacao() {
    if (!motivoNegacao) { alert('Selecione o motivo da negação.'); return; }
    if (modalNegacao.tipo === 'transfer') {
      await patchComId(RECURSO_TRANSFER, modalNegacao.id, 'aprovacao', {
        statusAprovacao: 'Negado',
        motivoNegacao,
      });
    } else {
      const endpoint = modalNegacao.tipo === 'privativo' ? 'itinerarios' : 'passeios-compartilhados';
      await atualizar(endpoint, modalNegacao.id, { statusAprovacao: 'Negado', motivoNegacao });
    }
    setModalNegacao({ visivel: false, id: null, tipo: null });
    setMotivoNegacao('');
    carregarDados();
  }

  // 🔧 CORREÇÃO item 1/2 — antes esta função montava um HTML "Voucher" fixo, ignorando se
  // o pagamento estava preenchido. Agora reaproveita o mesmo template usado em Passeios
  // Privativos/Compartilhados, respeitando a regra de negócio (voucher só com pagamento).
  function montarDadosDocumento(registro, tipo) {
    const isPrivativo = tipo === 'privativo';
    if (isPrivativo) {
      return {
        dataHora: registro.dataHora,
        categoriaSelecionada: registro.categoriaVeiculo || null,
        guiaSelecionado: registro.guia || null,
        valorHorarioSelecionado: registro.guiaValorHorario || null,
        operador: registro.operador || null,
        atracoes: (registro.passeios || []).map((p) => ({ nome: p.nome, cidade: p.cidade })),
        restaurantes: registro.restaurantes || [],
        passageiro: registro.passageiro || null,
        formaPagamento: registro.formaPagamento,
        modalidadePagamento: registro.modalidadePagamento,
        numeroParcelas: registro.numeroParcelas,
        valorParcela: registro.valorParcela,
        previa: {
          adultos: registro.quantidadeAdultos || 0,
          criancas: registro.quantidadeCriancas || 0,
          idosos: registro.quantidadeIdosos || 0,
          totalAdultos: Number(registro.totalAdultos || 0),
          totalCriancas: Number(registro.totalCriancas || 0),
          totalIdosos: Number(registro.totalIdosos || 0),
          valorGuia: Number(registro.valorGuia || 0),
          valorCategoriaVeiculo: Number(registro.valorCategoriaVeiculo || 0),
          valorTotal: Number(registro.valorTotal || 0),
        },
      };
    }
    return {
      atracaoNome: registro.atracao?.nome || '-',
      fornecedorNome: registro.atracao?.fornecedor?.nomeFantasia || registro.atracao?.fornecedor?.razaoSocial || '-',
      tarifaNome: registro.tarifa?.nomeTarifa || '-',
      operador: registro.operador || null,
      passageiro: registro.passageiro || null,
      formaPagamento: registro.formaPagamento,
      modalidadePagamento: registro.modalidadePagamento,
      numeroParcelas: registro.numeroParcelas,
      valorParcela: registro.valorParcela,
      previa: {
        adultos: registro.quantidadeAdultos || 0,
        criancas: registro.quantidadeCriancas || 0,
        idosos: registro.quantidadeIdosos || 0,
        totalAdultos: Number(registro.totalAdultos || 0),
        totalCriancas: Number(registro.totalCriancas || 0),
        totalIdosos: Number(registro.totalIdosos || 0),
        valorTotal: Number(registro.valorTotal || 0),
      },
    };
  }

  // item 2 — clicar em imprimir: se há pagamento cadastrado, pergunta Orçamento ou Voucher;
  // sem pagamento, só existe Orçamento, então imprime direto.
  function handleImprimir(registro, tipo) {
    if (tipo === 'transfer') {
      const dados = montarDadosDocumentoTransfer(registro, null);
      if (isPagamentoPreenchido(dados)) {
        setModalEscolhaImpressao({ visivel: true, dados, id: registro.id, tipo: 'transfer' });
      } else {
        abrirDocumentoTransfer(dados, registro.id, 'orcamento', branding);
      }
      return;
    }
    const dados = montarDadosDocumento(registro, tipo);
    if (isPagamentoPreenchido(dados)) {
      setModalEscolhaImpressao({ visivel: true, dados, id: registro.id, tipo });
    } else {
      abrirDocumentoPasseio(dados, tipo, registro.id, 'orcamento');
    }
  }

  function imprimirDocumentoEscolhido(tipoDocumento) {
    const { dados, id, tipo } = modalEscolhaImpressao;
    if (tipo === 'transfer') {
      abrirDocumentoTransfer(dados, id, tipoDocumento, branding);
    } else {
      abrirDocumentoPasseio(dados, tipo, id, tipoDocumento);
    }
    setModalEscolhaImpressao({ visivel: false, dados: null, id: null, tipo: null });
  }

  // ---- Filtro e paginação ----

  function filtrar(lista, busca, statusFiltro) {
    return lista.filter((r) => {
      const texto = `${r.passageiro?.nome || ''} ${r.guia?.nome || ''} ${r.atracao?.nome || ''} ${r.operador?.nome || ''}`.toLowerCase();
      const matchBusca = texto.includes(busca.toLowerCase());
      const matchStatus = statusFiltro ? (r.statusAprovacao || 'Pendente') === statusFiltro : true;
      return matchBusca && matchStatus;
    });
  }

  function filtrarTransfer(lista, busca, statusFiltro) {
    return lista.filter((r) => {
      const pickup = r.rotas?.find((ro) => ro.grupoRota === 'pickup');
      const dropoff = r.rotas?.find((ro) => ro.grupoRota === 'dropoff');
      const texto = [
        r.codigo, r.passageiro?.nome, r.operador?.nome, r.parceiro, r.parceiroOta?.nome,
        pickup?.endereco, dropoff?.endereco, pickup?.numeroVoo,
      ].filter(Boolean).join(' ').toLowerCase();
      const matchBusca = texto.includes(busca.toLowerCase());
      const matchStatus = statusFiltro ? (r.statusAprovacao || 'Pendente') === statusFiltro : true;
      return matchBusca && matchStatus;
    });
  }

  const todosPendentes = [...privativos, ...compartilhados, ...transfers]
    .filter((r) => (r.statusAprovacao || 'Pendente') === 'Pendente').length;
  const todosAprovados = [...privativos, ...compartilhados, ...transfers]
    .filter((r) => r.statusAprovacao === 'Aprovado').length;

  const privFiltrados = filtrar(privativos, buscaPriv, statusFiltroPriv);
  const totalPaginasPriv = Math.max(1, Math.ceil(privFiltrados.length / ITENS_POR_PAGINA));
  const paginaPrivAtual = Math.min(paginaPriv, totalPaginasPriv);
  const inicioPriv = (paginaPrivAtual - 1) * ITENS_POR_PAGINA;
  const privPagina = privFiltrados.slice(inicioPriv, inicioPriv + ITENS_POR_PAGINA);

  const compFiltrados = filtrar(compartilhados, buscaComp, statusFiltroComp);
  const totalPaginasComp = Math.max(1, Math.ceil(compFiltrados.length / ITENS_POR_PAGINA));
  const paginaCompAtual = Math.min(paginaComp, totalPaginasComp);
  const inicioComp = (paginaCompAtual - 1) * ITENS_POR_PAGINA;
  const compPagina = compFiltrados.slice(inicioComp, inicioComp + ITENS_POR_PAGINA);

  const transFiltrados = filtrarTransfer(transfers, buscaTrans, statusFiltroTrans);
  const totalPaginasTrans = Math.max(1, Math.ceil(transFiltrados.length / ITENS_POR_PAGINA));
  const paginaTransAtual = Math.min(paginaTrans, totalPaginasTrans);
  const inicioTrans = (paginaTransAtual - 1) * ITENS_POR_PAGINA;
  const transPagina = transFiltrados.slice(inicioTrans, inicioTrans + ITENS_POR_PAGINA);

  // ---- Render ----

  function Paginacao({ pagina, setPagina, total }) {
    if (total <= 1) return null;
    const atual = Math.min(pagina, total);
    return (
      <div className="flex items-center gap-2">
        <button onClick={() => setPagina((p) => Math.max(1, p - 1))} disabled={atual === 1}
          className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
          <i className="fas fa-chevron-left"></i>
        </button>
        {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
          <button key={n} onClick={() => setPagina(n)}
            className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${n === atual ? 'bg-indigo-600 border-indigo-600 text-white font-semibold' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {n}
          </button>
        ))}
        <button onClick={() => setPagina((p) => Math.min(total, p + 1))} disabled={atual === total}
          className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
          <i className="fas fa-chevron-right"></i>
        </button>
      </div>
    );
  }

  function BotoesAcao({ registro, tipo }) {
    const status = registro.statusAprovacao || 'Pendente';
    return (
      <div className="flex justify-end gap-2">
        {/* Visualizar */}
        <button
          onClick={() => setModalDetalhes({ visivel: true, registro, tipo })}
          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors" title="Visualizar">
          <i className="fas fa-eye"></i>
        </button>

        {/* Aprovar — só se Pendente */}
        {status === 'Pendente' && (
          <button
            onClick={() => handleAprovar(registro.id, tipo)}
            className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Aprovar">
            <i className="fas fa-check"></i>
          </button>
        )}

        {/* Negar — só se Pendente ou Aprovado */}
        {status !== 'Negado' && (
          <button
            onClick={() => setModalNegacao({ visivel: true, id: registro.id, tipo })}
            className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Negar">
            <i className="fas fa-times"></i>
          </button>
        )}

        {/* item 1/2 — Imprimir: sempre disponível. Antes ficava restrito a status === 'Aprovado',
            o que escondia o voucher mesmo com o pagamento já cadastrado. */}
        <button
          onClick={() => handleImprimir(registro, tipo)}
          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
          title={isPagamentoPreenchido(registro) ? 'Imprimir Voucher/Orçamento' : 'Imprimir Orçamento'}>
          <i className="fas fa-print"></i>
        </button>
      </div>
    );
  }

  return (
    <>
      {/* item 2 — Modal de escolha: Orçamento ou Voucher (pagamento já cadastrado) */}
      {modalEscolhaImpressao.visivel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 flex flex-col items-center gap-6">
            <div className="w-14 h-14 rounded-full bg-indigo-100 flex items-center justify-center">
              <i className="fas fa-print text-2xl text-indigo-600"></i>
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-800 mb-1">O que deseja imprimir?</h3>
              <p className="text-slate-500 text-sm">
                {modalEscolhaImpressao.tipo === 'transfer'
                  ? 'Este transfer já possui pagamento cadastrado. Escolha o documento desejado.'
                  : 'Este passeio já possui pagamento cadastrado. Escolha o documento desejado.'}
              </p>
            </div>
            <div className="flex gap-3 w-full">
              <button
                onClick={() => imprimirDocumentoEscolhido('orcamento')}
                className="bg-amber-500 hover:bg-amber-600 text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors">
                Orçamento
              </button>
              <button
                onClick={() => imprimirDocumentoEscolhido('voucher')}
                className="gradient-btn text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2">
                Voucher
              </button>
            </div>
            <button onClick={() => setModalEscolhaImpressao({ visivel: false, dados: null, id: null, tipo: null })}
              className="text-slate-400 text-sm hover:text-slate-600 transition-colors">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Modal de negação */}
      {modalNegacao.visivel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">Motivo da Negação</h3>
            <select
              value={motivoNegacao}
              onChange={(e) => setMotivoNegacao(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50"
            >
              <option value="">Selecione o motivo</option>
              {MOTIVOS_NEGACAO.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <div className="flex gap-3">
              <button onClick={confirmarNegacao}
                className="flex-1 bg-rose-600 text-white py-2.5 rounded-xl font-semibold hover:bg-rose-700 transition-colors">
                Confirmar
              </button>
              <button onClick={() => { setModalNegacao({ visivel: false, id: null, tipo: null }); setMotivoNegacao(''); }}
                className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl font-semibold hover:bg-slate-200 transition-colors">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de detalhes */}
      {modalDetalhes.visivel && modalDetalhes.registro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-800">
                Detalhes — {modalDetalhes.tipo === 'transfer'
                  ? 'Transfer'
                  : `Passeio ${modalDetalhes.tipo === 'privativo' ? 'Privativo' : 'Compartilhado'}`}
              </h3>
              <button onClick={() => setModalDetalhes({ visivel: false, registro: null, tipo: null })}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg transition-colors">
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>

            {(() => {
              const r = modalDetalhes.registro;
              const isPriv = modalDetalhes.tipo === 'privativo';
              const isTransfer = modalDetalhes.tipo === 'transfer';
              const pickup = r.rotas?.find((ro) => ro.grupoRota === 'pickup');
              const dropoff = r.rotas?.find((ro) => ro.grupoRota === 'dropoff');
              return (
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Status</span>
                    <BadgeStatus status={r.statusAprovacao || 'Pendente'} />
                  </div>
                  {isTransfer && (
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500 font-medium">Código</span>
                      <span className="text-slate-700 font-mono font-semibold">{r.codigo || '-'}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Passageiro</span>
                    <span className="text-slate-700 font-semibold">{r.passageiro?.nome || '-'}</span>
                  </div>
                  {isTransfer && (
                    <>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Serviço</span>
                        <span className="text-slate-700">{rotuloTipoServico(r.tipoServico, TIPOS_TRANSFER)}</span>
                      </div>
                      <div className="py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium block mb-1">Partida</span>
                        <span className="text-slate-700">{pickup?.endereco || '-'}</span>
                        {pickup?.horarioEmbarque && (
                          <p className="text-xs text-slate-400 mt-1">Embarque: {formatarDataHora(pickup.horarioEmbarque)}</p>
                        )}
                      </div>
                      <div className="py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium block mb-1">Destino</span>
                        <span className="text-slate-700">{dropoff?.endereco || '-'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Operador</span>
                        <span className="text-slate-700">{r.operador?.nome || '-'}</span>
                      </div>
                      {r.valorManual && (
                        <div className="flex justify-between py-2 border-b border-slate-100">
                          <span className="text-slate-500 font-medium">Precificação</span>
                          <span className="text-amber-600 font-semibold text-xs bg-amber-50 px-2 py-1 rounded-full">Valor manual</span>
                        </div>
                      )}
                    </>
                  )}
                  {isPriv && (
                    <>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Data/Hora</span>
                        <span className="text-slate-700">{r.dataHora ? new Date(r.dataHora).toLocaleString('pt-BR') : '-'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Guia</span>
                        <span className="text-slate-700">{r.guia?.nome || '-'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Operador</span>
                        <span className="text-slate-700">{r.operador?.nome || '-'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Categoria veículo</span>
                        <span className="text-slate-700">{r.categoriaVeiculo?.nome || '-'}</span>
                      </div>
                      <div className="py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium block mb-1">Atrações</span>
                        <ul className="list-disc list-inside text-slate-700 space-y-0.5">
                          {(r.passeios || []).map((p, i) => <li key={i}>{p.nome} — {p.cidade}</li>)}
                          {(!r.passeios || r.passeios.length === 0) && <li className="text-slate-400">Nenhuma</li>}
                        </ul>
                      </div>
                    </>
                  )}
                  {!isPriv && !isTransfer && (
                    <>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Atração</span>
                        <span className="text-slate-700">{r.atracao?.nome || '-'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Tarifário</span>
                        <span className="text-slate-700">{r.tarifa?.nomeTarifa || '-'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Operador</span>
                        <span className="text-slate-700">{r.operador?.nome || '-'}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Forma de pagamento</span>
                    <span className="text-slate-700">{r.formaPagamento || '-'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Modalidade</span>
                    <span className="text-slate-700">{r.modalidadePagamento || '-'}</span>
                  </div>
                  {r.numeroParcelas && (
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500 font-medium">Parcelamento</span>
                      <span className="text-slate-700">{r.numeroParcelas}x de R$ {Number(r.valorParcela || 0).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Valor total</span>
                    <span className="text-slate-700 font-bold text-base text-indigo-600">
                      {isTransfer
                        ? (r.valorTotalCentavos != null ? `R$ ${centavosParaReais(r.valorTotalCentavos)}` : '-')
                        : `R$ ${Number(r.valorTotal || 0).toFixed(2)}`}
                    </span>
                  </div>
                  {r.motivoNegacao && (
                    <div className="py-2">
                      <span className="text-slate-500 font-medium block mb-1">Motivo da negação</span>
                      <span className="text-rose-600">{r.motivoNegacao}</span>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => handleImprimir(modalDetalhes.registro, modalDetalhes.tipo)}
                className="gradient-btn text-white flex-1 py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2">
                <i className="fas fa-print"></i>
                {isPagamentoPreenchido(modalDetalhes.registro) ? 'Imprimir Voucher/Orçamento' : 'Imprimir Orçamento'}
              </button>
              <button onClick={() => setModalDetalhes({ visivel: false, registro: null, tipo: null })}
                className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl font-semibold hover:bg-slate-200 transition-colors">
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cabeçalho da página */}
      <div className="glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 border-b pb-4 mb-6">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-tasks text-xl"></i>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-800">Painel do Gerente</h2>
            <p className="text-xs text-slate-400">Aprovar, negar e emitir vouchers de passeios e transfers</p>
          </div>
          {/* Contadores resumidos */}
          <div className="ml-auto flex gap-3">
            <span className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold">
              <i className="fas fa-clock mr-1"></i>
              {todosPendentes} pendentes
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">
              <i className="fas fa-check-circle mr-1"></i>
              {todosAprovados} aprovados
            </span>
          </div>
        </div>

        {/* Abas */}
        <div className="flex gap-1 bg-slate-100 rounded-xl p-1 w-fit">
          <button
            onClick={() => setAba('privativos')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${aba === 'privativos' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <i className="fas fa-route mr-2"></i>Privativos ({privativos.length})
          </button>
          <button
            onClick={() => setAba('compartilhados')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${aba === 'compartilhados' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <i className="fas fa-users-cog mr-2"></i>Compartilhados ({compartilhados.length})
          </button>
          <button
            onClick={() => setAba('transfers')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${aba === 'transfers' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <i className="fas fa-shuttle-van mr-2"></i>Transfers ({transfers.length})
          </button>
        </div>
      </div>

      {/* Tabela — Privativos */}
      {aba === 'privativos' && (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="p-6 border-b bg-white space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">Passeios Privativos</h3>
              <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                {privFiltrados.length} {privFiltrados.length === 1 ? 'Registro' : 'Registros'}
              </span>
            </div>
            <div className="flex gap-3">
              <div className="relative flex-1">
                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input type="text" placeholder="Buscar por passageiro, guia ou operador..." value={buscaPriv}
                  onChange={(e) => { setBuscaPriv(e.target.value); setPaginaPriv(1); }}
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all" />
              </div>
              <select value={statusFiltroPriv} onChange={(e) => { setStatusFiltroPriv(e.target.value); setPaginaPriv(1); }}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-600 input-focus">
                <option value="">Todos os status</option>
                <option value="Pendente">Pendente</option>
                <option value="Aprovado">Aprovado</option>
                <option value="Negado">Negado</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Passageiro</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Data/Hora</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Operador</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Valor</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {privPagina.length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-400 text-sm">Nenhum registro encontrado.</td></tr>
                ) : privPagina.map((r) => (
                  <tr key={r.id} className="table-row-highlight transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-700">{r.passageiro?.nome || '-'}</td>
                    <td className="px-6 py-4 text-slate-600 text-sm">{r.dataHora ? new Date(r.dataHora).toLocaleString('pt-BR') : '-'}</td>
                    <td className="px-6 py-4 text-slate-600">{r.operador?.nome || '-'}</td>
                    <td className="px-6 py-4 text-slate-600">R$ {Number(r.valorTotal || 0).toFixed(2)}</td>
                    <td className="px-6 py-4"><BadgeStatus status={r.statusAprovacao || 'Pendente'} /></td>
                    <td className="px-6 py-4 text-right"><BotoesAcao registro={r} tipo="privativo" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPaginasPriv > 1 && (
            <div className="p-4 border-t flex items-center justify-between bg-white">
              <p className="text-xs text-slate-500">
                Exibindo {inicioPriv + 1}–{Math.min(inicioPriv + ITENS_POR_PAGINA, privFiltrados.length)} de {privFiltrados.length} registros
              </p>
              <Paginacao pagina={paginaPriv} setPagina={setPaginaPriv} total={totalPaginasPriv} />
            </div>
          )}
        </div>
      )}

      {/* Tabela — Compartilhados */}
      {aba === 'compartilhados' && (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="p-6 border-b bg-white space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">Passeios Compartilhados</h3>
              <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                {compFiltrados.length} {compFiltrados.length === 1 ? 'Registro' : 'Registros'}
              </span>
            </div>
            <div className="flex gap-3">
              <div className="relative flex-1">
                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input type="text" placeholder="Buscar por passageiro, atração ou operador..." value={buscaComp}
                  onChange={(e) => { setBuscaComp(e.target.value); setPaginaComp(1); }}
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all" />
              </div>
              <select value={statusFiltroComp} onChange={(e) => { setStatusFiltroComp(e.target.value); setPaginaComp(1); }}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-600 input-focus">
                <option value="">Todos os status</option>
                <option value="Pendente">Pendente</option>
                <option value="Aprovado">Aprovado</option>
                <option value="Negado">Negado</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Passageiro</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Atração</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Operador</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Valor</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {compPagina.length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-400 text-sm">Nenhum registro encontrado.</td></tr>
                ) : compPagina.map((r) => (
                  <tr key={r.id} className="table-row-highlight transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-700">{r.passageiro?.nome || '-'}</td>
                    <td className="px-6 py-4 text-slate-600">{r.atracao?.nome || '-'}</td>
                    <td className="px-6 py-4 text-slate-600">{r.operador?.nome || '-'}</td>
                    <td className="px-6 py-4 text-slate-600">R$ {Number(r.valorTotal || 0).toFixed(2)}</td>
                    <td className="px-6 py-4"><BadgeStatus status={r.statusAprovacao || 'Pendente'} /></td>
                    <td className="px-6 py-4 text-right"><BotoesAcao registro={r} tipo="compartilhado" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPaginasComp > 1 && (
            <div className="p-4 border-t flex items-center justify-between bg-white">
              <p className="text-xs text-slate-500">
                Exibindo {inicioComp + 1}–{Math.min(inicioComp + ITENS_POR_PAGINA, compFiltrados.length)} de {compFiltrados.length} registros
              </p>
              <Paginacao pagina={paginaComp} setPagina={setPaginaComp} total={totalPaginasComp} />
            </div>
          )}
        </div>
      )}

      {/* Tabela — Transfers */}
      {aba === 'transfers' && (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="p-6 border-b bg-white space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">Transfers</h3>
              <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                {transFiltrados.length} {transFiltrados.length === 1 ? 'Registro' : 'Registros'}
              </span>
            </div>
            <div className="flex gap-3">
              <div className="relative flex-1">
                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input type="text" placeholder="Buscar por código, cliente, rota, voo ou operador..." value={buscaTrans}
                  onChange={(e) => { setBuscaTrans(e.target.value); setPaginaTrans(1); }}
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all" />
              </div>
              <select value={statusFiltroTrans} onChange={(e) => { setStatusFiltroTrans(e.target.value); setPaginaTrans(1); }}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-600 input-focus">
                <option value="">Todos os status</option>
                <option value="Pendente">Pendente</option>
                <option value="Aprovado">Aprovado</option>
                <option value="Negado">Negado</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Código</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Passageiro</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Serviço</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Embarque</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Valor</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transPagina.length === 0 ? (
                  <tr><td colSpan={7} className="px-6 py-8 text-center text-slate-400 text-sm">Nenhum registro encontrado.</td></tr>
                ) : transPagina.map((r) => {
                  const pickup = r.rotas?.find((ro) => ro.grupoRota === 'pickup');
                  return (
                    <tr key={r.id} className="table-row-highlight transition-colors">
                      <td className="px-6 py-4 font-mono font-semibold text-indigo-700">{r.codigo}</td>
                      <td className="px-6 py-4 font-medium text-slate-700">{r.passageiro?.nome || '-'}</td>
                      <td className="px-6 py-4 text-slate-600">
                        <span>{rotuloTipoServico(r.tipoServico, TIPOS_TRANSFER)}</span>
                        {r.valorManual && (
                          <span className="ml-2 text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">Manual</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-600 text-sm whitespace-nowrap">{formatarDataHora(pickup?.horarioEmbarque)}</td>
                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        {r.valorTotalCentavos != null ? `R$ ${centavosParaReais(r.valorTotalCentavos)}` : '-'}
                      </td>
                      <td className="px-6 py-4"><BadgeStatus status={r.statusAprovacao || 'Pendente'} /></td>
                      <td className="px-6 py-4 text-right"><BotoesAcao registro={r} tipo="transfer" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPaginasTrans > 1 && (
            <div className="p-4 border-t flex items-center justify-between bg-white">
              <p className="text-xs text-slate-500">
                Exibindo {inicioTrans + 1}–{Math.min(inicioTrans + ITENS_POR_PAGINA, transFiltrados.length)} de {transFiltrados.length} registros
              </p>
              <Paginacao pagina={paginaTrans} setPagina={setPaginaTrans} total={totalPaginasTrans} />
            </div>
          )}
        </div>
      )}
    </>
  );
}