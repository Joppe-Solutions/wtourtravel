import { useState, useEffect, useRef } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { abrirDocumentoPasseio, isPagamentoPreenchido } from '../utils/voucherTemplate';
import ComboboxPassageiro from '../components/reservas/ComboboxPassageiro';
import ReservaModuloHeader from '../components/reservas/ReservaModuloHeader';
import SeletorCliente from '../components/reservas/SeletorCliente';
import ReservaErroBanner from '../components/reservas/ReservaErroBanner';
import BadgeStatusAprovacao from '../components/reservas/BadgeStatusAprovacao';
import {
  ABAS_APROVACAO,
  INPUT,
  ITENS_POR_PAGINA,
  NOVO_CLIENTE_VAZIO,
} from '../components/reservas/constants';
import { formatarDataHora, reservaNaAbaAprovacao } from '../components/reservas/utils';

const FORM_VAZIO = {
  passageiroId: '', atracaoId: '', tarifaId: '',
  quantidadeAdultos: '', quantidadeCriancas: '', quantidadeIdosos: '',
  operadorId: '',
  guiaId: '', guiaValorHorarioId: '',
  duracao: '',
  itinerarioIds: [],
  formaPagamento: '', modalidadePagamento: '', dataPagamento: '',
  numeroParcelas: '', comprovantePagamento: '',
};

const MOTIVOS_NEGACAO = [
  'Desistência do cliente', 'Condições climáticas adversas', 'Veículo indisponível',
  'Guia indisponível', 'Pagamento não confirmado', 'Problema operacional',
  'Solicitação fora do prazo', 'Outros',
];

export default function PasseiosCompartilhados() {
  const [registros, setRegistros] = useState([]);
  const [passageiros, setPassageiros] = useState([]);
  const [atracoes, setAtracoes] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [tarifas, setTarifas] = useState([]);
  const [impostoConfig, setImpostoConfig] = useState(null);
  const [funcionarios, setFuncionarios] = useState([]);
  const [guias, setGuias] = useState([]);
  const [passeiosCatalogo, setPasseiosCatalogo] = useState([]); // para itinerários

  const [form, setForm] = useState(FORM_VAZIO);
  const [fornecedorFiltro, setFornecedorFiltro] = useState('');
  const [temporadaFiltro, setTemporadaFiltro] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [modoCliente, setModoCliente] = useState('existente');
  const [novoCliente, setNovoCliente] = useState(NOVO_CLIENTE_VAZIO);
  const [itinerarioSelecionado, setItinerarioSelecionado] = useState('');

  const [modalNegacao, setModalNegacao] = useState({ visivel: false, id: null });
  const [motivoNegacao, setMotivoNegacao] = useState('');
  const [modalDocumento, setModalDocumento] = useState({ visivel: false, dados: null, id: null });
  const [modalEscolhaImpressao, setModalEscolhaImpressao] = useState({ visivel: false, dados: null, id: null });
  const [busca, setBusca] = useState('');
  const [aba, setAba] = useState('todas');
  const [pagina, setPagina] = useState(1);

  const formRef = useRef(null);

  useEffect(() => {
    carregarRegistros(); carregarPassageiros(); carregarAtracoes();
    carregarFornecedores(); carregarTarifas(); carregarImposto();
    carregarFuncionarios(); carregarGuias(); carregarPasseiosCatalogo();
  }, []);

  async function carregarRegistros() {
    try {
      const lista = await listar('passeios-compartilhados');
      setRegistros(Array.isArray(lista) ? lista : []);
    } catch (e) {
      setRegistros([]);
      setErro(e.message || 'Erro ao carregar passeios compartilhados.');
    }
  }
  async function carregarPassageiros() { setPassageiros(await listar('passageiros')); }
  async function carregarAtracoes() { const todos = await listar('passeios'); setAtracoes(todos.filter((a) => a.tipo === 'compartilhado')); }
  async function carregarFornecedores() { setFornecedores(await listar('fornecedores')); }
  async function carregarTarifas() { setTarifas(await listar('tarifas')); }
  async function carregarImposto() { setImpostoConfig(await listar('impostos')); }
  async function carregarFuncionarios() { setFuncionarios(await listar('funcionarios')); }
  async function carregarGuias() { try { setGuias(await listar('guias')); } catch { setGuias([]); } }
  async function carregarPasseiosCatalogo() { try { const todos = await listar('passeios'); setPasseiosCatalogo(todos.filter((a) => a.tipo === 'compartilhado')); } catch { setPasseiosCatalogo([]); } }

  const operadores = funcionarios.filter((f) => f.cargo?.nome?.toUpperCase() === 'OPERADOR');

  const atracoesComFornecedor = atracoes.filter((a) => a.fornecedorId);
  const atracoesFiltradas = fornecedorFiltro
    ? atracoesComFornecedor.filter((a) => a.fornecedorId === Number(fornecedorFiltro))
    : atracoesComFornecedor;

  const tarifasCompartilhadas = tarifas.filter((t) => t.tipoPasseio === 'Compartilhado');
  const tarifasFiltradas = temporadaFiltro
    ? tarifasCompartilhadas.filter((t) => t.temporada === temporadaFiltro)
    : tarifasCompartilhadas;

  const guiaSelecionado = guias.find((g) => g.id === Number(form.guiaId));
  const valoresHorario = guiaSelecionado?.valoresHorario || [];
  const guiaValorSelecionado = valoresHorario.find((v) => v.id === Number(form.guiaValorHorarioId));

  // Itinerários: passeios do catálogo excluindo o atracaoId já selecionado e os já na lista
  const itinerariosDisponiveis = passeiosCatalogo.filter(
    (p) => !form.itinerarioIds.includes(p.id) && p.id !== Number(form.atracaoId),
  );

  function handleChangeFornecedorFiltro(e) { setFornecedorFiltro(e.target.value); setForm({ ...form, atracaoId: '' }); }
  function handleChangeTemporadaFiltro(e) { setTemporadaFiltro(e.target.value); setForm({ ...form, tarifaId: '' }); }

  function handleChange(e) {
    const { name, value } = e.target;
    if (name === 'modalidadePagamento' && value === 'À Vista') {
      setForm({ ...form, modalidadePagamento: value, dataPagamento: '', numeroParcelas: '' });
      return;
    }
    if (name === 'guiaId') {
      setForm({ ...form, guiaId: value, guiaValorHorarioId: '' });
      return;
    }
    setForm({ ...form, [name]: value });
    setErro('');
  }

  function handleComprovante(e) {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    if (arquivo.type !== 'application/pdf') { alert('Somente arquivos PDF são aceitos.'); e.target.value = ''; return; }
    const reader = new FileReader();
    reader.onload = (ev) => setForm((f) => ({ ...f, comprovantePagamento: ev.target.result }));
    reader.readAsDataURL(arquivo);
  }

  function adicionarItinerario() {
    if (!itinerarioSelecionado) return;
    const id = Number(itinerarioSelecionado);
    if (form.itinerarioIds.includes(id)) return;
    setForm((f) => ({ ...f, itinerarioIds: [...f.itinerarioIds, id] }));
    setItinerarioSelecionado('');
  }

  function removerItinerario(id) {
    setForm((f) => ({ ...f, itinerarioIds: f.itinerarioIds.filter((x) => x !== id) }));
  }

  function moverItinerario(idx, direcao) {
    const lista = [...form.itinerarioIds];
    const novoIdx = idx + direcao;
    if (novoIdx < 0 || novoIdx >= lista.length) return;
    [lista[idx], lista[novoIdx]] = [lista[novoIdx], lista[idx]];
    setForm((f) => ({ ...f, itinerarioIds: lista }));
  }

  const atracaoSelecionada = atracoes.find((a) => a.id === Number(form.atracaoId));
  const tarifaSelecionada = tarifas.find((t) => t.id === Number(form.tarifaId));

  function calcularPrevia() {
    const componentesTarifa = tarifaSelecionada
      ? Number(tarifaSelecionada.valorWtt || 0) + Number(tarifaSelecionada.valorVendedor || 0) + Number(tarifaSelecionada.valorGerente || 0)
      : 0;
    const percImposto = impostoConfig?.valorImposto ? Number(impostoConfig.valorImposto) : 0;
    const percMaquina = impostoConfig?.valorMaquina ? Number(impostoConfig.valorMaquina) : 0;
    function aplicarPercentuais(sub) { return sub + (sub * percImposto) / 100 + (sub * percMaquina) / 100; }

    const subtotalParcialAdulto = Number(atracaoSelecionada?.valorAdulto || 0) + componentesTarifa;
    const subtotalParcialCrianca = Number(atracaoSelecionada?.valorCrianca || 0) + componentesTarifa;
    const subtotalParcialIdoso = Number(atracaoSelecionada?.valorIdoso || 0) + componentesTarifa;

    const adultos = Number(form.quantidadeAdultos) || 0;
    const criancas = Number(form.quantidadeCriancas) || 0;
    const idosos = Number(form.quantidadeIdosos) || 0;

    const totalAdultos = aplicarPercentuais(subtotalParcialAdulto) * adultos;
    const totalCriancas = aplicarPercentuais(subtotalParcialCrianca) * criancas;
    const totalIdosos = aplicarPercentuais(subtotalParcialIdoso) * idosos;
    const valorGuia = guiaValorSelecionado ? Number(guiaValorSelecionado.valor || 0) : 0;

    return {
      subtotalParcialAdulto, subtotalParcialCrianca, subtotalParcialIdoso,
      adultos, criancas, idosos, totalAdultos, totalCriancas, totalIdosos,
      valorGuia,
      valorTotal: totalAdultos + totalCriancas + totalIdosos + valorGuia,
    };
  }

  const previa = calcularPrevia();
  const valorParcela = form.numeroParcelas && previa.valorTotal
    ? (previa.valorTotal / Number(form.numeroParcelas)).toFixed(2) : null;

  async function handleSubmit(e) {
    e.preventDefault();
    setCarregando(true);
    setErro('');
    try {
      let passageiroId = form.passageiroId;

      if (modoCliente === 'novo') {
        if (!novoCliente.nome.trim()) throw new Error('Informe o nome do novo cliente.');
        const criado = await criar('passageiros', {
          nome: novoCliente.nome.trim(),
          telefone: novoCliente.telefone || null,
          email: novoCliente.email || null,
          cpf: novoCliente.cpf || null,
          nacionalidade: 'Brasileira',
        });
        passageiroId = criado.id;
        setPassageiros((lista) => [criado, ...lista]);
      } else if (!passageiroId) {
        throw new Error('Selecione o cliente ou cadastre um novo.');
      }

      const dados = {
        ...form,
        passageiroId,
        valorParcela: valorParcela ? Number(valorParcela) : null,
        itinerarioIds: form.itinerarioIds,
      };
      if (editandoId) {
        await atualizar('passeios-compartilhados', editandoId, dados);
      } else {
        await criar('passeios-compartilhados', dados);
      }

      const itinerariosDoc = form.itinerarioIds.map((id) => {
        const p = passeiosCatalogo.find((x) => x.id === id);
        return { nome: p?.nome || '—', cidade: p?.cidade || null };
      });

      const dadosDoc = {
        passageiro: passageiros.find((p) => p.id === Number(passageiroId)) || null,
        atracaoNome: atracaoSelecionada?.nome || '—',
        fornecedorNome: atracaoSelecionada?.fornecedor?.nomeFantasia || atracaoSelecionada?.fornecedor?.razaoSocial || '—',
        tarifaNome: tarifaSelecionada?.nomeTarifa || '—',
        operador: operadores.find((o) => o.id === Number(form.operadorId)) || null,
        guiaNome: guiaSelecionado?.nome || null,
        guiaHoras: guiaValorSelecionado?.horas || null,
        duracao: form.duracao || null,
        itinerarios: itinerariosDoc,
        previa: { ...previa },
        formaPagamento: form.formaPagamento,
        modalidadePagamento: form.modalidadePagamento,
        numeroParcelas: form.numeroParcelas,
        valorParcela,
      };
      const idSalvo = editandoId;
      limparFormulario();
      await carregarRegistros();
      setModalDocumento({ visivel: true, dados: dadosDoc, id: idSalvo });
    } catch (error) {
      setErro(error.message || 'Erro ao salvar.');
    } finally {
      setCarregando(false);
    }
  }

  function handleGerarDocumentoDaListagem(r) {
    const passageiro = passageiros.find((p) => p.id === r.passageiroId) || r.passageiro || null;
    const dados = {
      passageiro,
      atracaoNome: r.atracao?.nome || '-',
      fornecedorNome: r.atracao?.fornecedor?.nomeFantasia || '-',
      tarifaNome: r.tarifa?.nomeTarifa || '-',
      operador: r.operador || operadores.find((o) => o.id === r.operadorId) || null,
      guiaNome: r.guia?.nome || null,
      guiaHoras: r.guiaValorHorario?.horas || null,
      duracao: r.duracao || null,
      itinerarios: r.itinerarios || [],
      formaPagamento: r.formaPagamento,
      modalidadePagamento: r.modalidadePagamento,
      numeroParcelas: r.numeroParcelas,
      valorParcela: r.valorParcela,
      previa: {
        adultos: r.quantidadeAdultos || 0, criancas: r.quantidadeCriancas || 0, idosos: r.quantidadeIdosos || 0,
        totalAdultos: Number(r.totalAdultos || 0), totalCriancas: Number(r.totalCriancas || 0),
        totalIdosos: Number(r.totalIdosos || 0),
        valorGuia: r.guiaValorHorario ? Number(r.guiaValorHorario.valor || 0) : 0,
        valorTotal: Number(r.valorTotal || 0),
      },
    };
    if (isPagamentoPreenchido(dados)) {
      setModalEscolhaImpressao({ visivel: true, dados, id: r.id });
    } else {
      abrirDocumentoPasseio(dados, 'compartilhado', r.id, 'orcamento');
    }
  }

  async function handleAprovar(id) {
    await atualizar('passeios-compartilhados', id, { statusAprovacao: 'Aprovado' });
    carregarRegistros();
  }

  async function handleNegar() {
    if (!motivoNegacao) { alert('Selecione o motivo da negação.'); return; }
    await atualizar('passeios-compartilhados', modalNegacao.id, { statusAprovacao: 'Negado', motivoNegacao });
    setModalNegacao({ visivel: false, id: null });
    setMotivoNegacao('');
    carregarRegistros();
  }

  function handleEditar(r) {
    setForm({
      passageiroId: r.passageiroId, atracaoId: r.atracaoId, tarifaId: r.tarifaId,
      quantidadeAdultos: r.quantidadeAdultos ?? '', quantidadeCriancas: r.quantidadeCriancas ?? '',
      quantidadeIdosos: r.quantidadeIdosos ?? '', operadorId: r.operadorId ?? '',
      guiaId: r.guiaId ?? '', guiaValorHorarioId: r.guiaValorHorarioId ?? '',
      duracao: r.duracao ?? '',
      itinerarioIds: (r.itinerarios || []).map((it) => it.passeioId || it.id),
      formaPagamento: r.formaPagamento || '', modalidadePagamento: r.modalidadePagamento || '',
      dataPagamento: r.dataPagamento ? r.dataPagamento.substring(0, 10) : '',
      numeroParcelas: r.numeroParcelas ?? '', comprovantePagamento: r.comprovantePagamento || '',
    });
    setFornecedorFiltro('');
    setTemporadaFiltro('');
    setEditandoId(r.id);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  async function handleExcluir(id) {
    await excluir('passeios-compartilhados', id);
    carregarRegistros();
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setFornecedorFiltro('');
    setTemporadaFiltro('');
    setEditandoId(null);
    setErro('');
    setModoCliente('existente');
    setNovoCliente(NOVO_CLIENTE_VAZIO);
    setItinerarioSelecionado('');
  }

  useEffect(() => { setPagina(1); }, [aba, busca]);

  const registrosFiltrados = (Array.isArray(registros) ? registros : []).filter((r) => {
    if (!reservaNaAbaAprovacao(r, aba)) return false;
    if (!busca.trim()) return true;
    const termo = busca.toLowerCase();
    return [
      r.codigo, r.passageiro?.nome, r.atracao?.nome, r.tarifa?.nomeTarifa,
    ].some((v) => v && String(v).toLowerCase().includes(termo));
  });
  const totalPaginas = Math.max(1, Math.ceil(registrosFiltrados.length / ITENS_POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
  const registrosPagina = registrosFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA);

  const registroEmEdicao = editandoId ? registros.find((r) => r.id === editandoId) : null;
  const pagamentoPreenchidoAtual = registroEmEdicao ? isPagamentoPreenchido(registroEmEdicao) : false;

  return (
    <>
      {/* Modal negação */}
      {modalNegacao.visivel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">Motivo da Negação</h3>
            <select value={motivoNegacao} onChange={(e) => setMotivoNegacao(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50">
              <option value="">Selecione o motivo</option>
              {MOTIVOS_NEGACAO.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <div className="flex gap-3">
              <button onClick={handleNegar} className="flex-1 bg-rose-600 text-white py-2.5 rounded-xl font-semibold hover:bg-rose-700 transition-colors">Confirmar</button>
              <button onClick={() => { setModalNegacao({ visivel: false, id: null }); setMotivoNegacao(''); }}
                className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl font-semibold hover:bg-slate-200 transition-colors">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal escolha Orçamento/Voucher */}
      {modalEscolhaImpressao.visivel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 flex flex-col items-center gap-6">
            <div className="w-14 h-14 rounded-full bg-indigo-100 flex items-center justify-center">
              <i className="fas fa-print text-2xl text-indigo-600"></i>
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-800 mb-1">O que deseja imprimir?</h3>
              <p className="text-slate-500 text-sm">Este passeio já possui pagamento cadastrado. Escolha o documento desejado.</p>
            </div>
            <div className="flex gap-3 w-full">
              <button onClick={() => { abrirDocumentoPasseio(modalEscolhaImpressao.dados, 'compartilhado', modalEscolhaImpressao.id, 'orcamento'); setModalEscolhaImpressao({ visivel: false, dados: null, id: null }); }}
                className="bg-amber-500 hover:bg-amber-600 text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors">
                Orçamento
              </button>
              <button onClick={() => { abrirDocumentoPasseio(modalEscolhaImpressao.dados, 'compartilhado', modalEscolhaImpressao.id, 'voucher'); setModalEscolhaImpressao({ visivel: false, dados: null, id: null }); }}
                className="gradient-btn text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2">
                Voucher
              </button>
            </div>
            <button onClick={() => setModalEscolhaImpressao({ visivel: false, dados: null, id: null })}
              className="text-slate-400 text-sm hover:text-slate-600 transition-colors">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Modal pós-salvamento */}
      {modalDocumento.visivel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 flex flex-col items-center gap-6">
            <div className="w-14 h-14 rounded-full bg-indigo-100 flex items-center justify-center">
              <i className="fas fa-file-alt text-2xl text-indigo-600"></i>
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-800 mb-1">Passeio salvo com sucesso!</h3>
              <p className="text-slate-500 text-sm">
                {isPagamentoPreenchido(modalDocumento.dados) ? 'Deseja imprimir o voucher?' : 'Deseja imprimir o orçamento?'}
              </p>
            </div>
            <div className="flex gap-3 w-full">
              <button onClick={() => { abrirDocumentoPasseio(modalDocumento.dados, 'compartilhado', modalDocumento.id); setModalDocumento({ visivel: false, dados: null, id: null }); }}
                className="gradient-btn text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2">
                <i className="fas fa-print"></i> Sim, imprimir
              </button>
              <button onClick={() => setModalDocumento({ visivel: false, dados: null, id: null })}
                className="bg-slate-100 text-slate-700 flex-1 py-3 rounded-xl font-semibold hover:bg-slate-200 transition-colors">
                Não, obrigado
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Formulário */}
      <div ref={formRef} className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <ReservaModuloHeader
          icone="fa-users-cog"
          titulo="Passeios Compartilhados"
          subtitulo="Venda comercial de passeios compartilhados"
        />
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <ReservaErroBanner erro={erro} />

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {/* Seção: Cliente */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cliente <span className="text-rose-500">*</span></label>
            {editandoId ? (
              <ComboboxPassageiro
                passageiros={passageiros}
                value={form.passageiroId}
                onChange={(id) => { setForm({ ...form, passageiroId: id }); setErro(''); }}
              />
            ) : (
              <SeletorCliente
                passageiros={passageiros}
                passageiroId={form.passageiroId}
                modoCliente={modoCliente}
                onModoChange={setModoCliente}
                novoCliente={novoCliente}
                onNovoChange={setNovoCliente}
                onSelect={(id) => { setForm({ ...form, passageiroId: id }); setErro(''); }}
              />
            )}
          </div>

          {/* Seção: Dados do passeio */}
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Dados do passeio</h3>

            {/* Row 1: Fornecedor + Passeio + Duração */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Fornecedor (filtro)</label>
                <select value={fornecedorFiltro} onChange={handleChangeFornecedorFiltro} className={INPUT}>
                  <option value="">Todos os fornecedores</option>
                  {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nomeFantasia || f.razaoSocial}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Passeio <span className="text-rose-500">*</span></label>
                <select name="atracaoId" value={form.atracaoId} onChange={handleChange} required className={INPUT}>
                  <option value="">Selecione</option>
                  {atracoesFiltradas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Duração (horas)</label>
                <input name="duracao" type="number" min="0" step="0.5" value={form.duracao} onChange={handleChange}
                  placeholder="Ex: 4" className={INPUT} />
              </div>
            </div>

            {/* Row 2: Temporada + Tarifário + Operador */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Temporada (filtro)</label>
                <select value={temporadaFiltro} onChange={handleChangeTemporadaFiltro} className={INPUT}>
                  <option value="">Todas as temporadas</option>
                  <option value="Alta">Alta temporada</option>
                  <option value="Baixa">Baixa temporada</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tarifário <span className="text-rose-500">*</span></label>
                <select name="tarifaId" value={form.tarifaId} onChange={handleChange} required className={INPUT}>
                  <option value="">Selecione</option>
                  {tarifasFiltradas.map((t) => <option key={t.id} value={t.id}>{t.nomeTarifa}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Operador</label>
                <select name="operadorId" value={form.operadorId} onChange={handleChange} className={INPUT}>
                  <option value="">Sem operador vinculado</option>
                  {operadores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                </select>
              </div>
            </div>

            {/* Row 3: Quantidades */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Qtd. adultos</label>
                <input name="quantidadeAdultos" type="number" min="0" value={form.quantidadeAdultos} onChange={handleChange} className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Qtd. crianças</label>
                <input name="quantidadeCriancas" type="number" min="0" value={form.quantidadeCriancas} onChange={handleChange} className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Qtd. idosos</label>
                <input name="quantidadeIdosos" type="number" min="0" value={form.quantidadeIdosos} onChange={handleChange} className={INPUT} />
              </div>
            </div>
          </div>

          {/* Seção: Guia */}
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Guia (opcional)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Guia</label>
                <select name="guiaId" value={form.guiaId} onChange={handleChange} className={INPUT}>
                  <option value="">Sem guia vinculado</option>
                  {guias.filter((g) => g.ativo !== false).map((g) => <option key={g.id} value={g.id}>{g.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor / Horário do guia</label>
                <select name="guiaValorHorarioId" value={form.guiaValorHorarioId} onChange={handleChange}
                  className={INPUT} disabled={!form.guiaId || valoresHorario.length === 0}>
                  <option value="">Selecione o horário</option>
                  {valoresHorario.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.horas}h — R$ {Number(v.valor).toFixed(2)}
                    </option>
                  ))}
                </select>
                {form.guiaId && valoresHorario.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">Este guia não possui horários/valores cadastrados.</p>
                )}
              </div>
            </div>
          </div>

          {/* Seção: Itinerários */}
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Itinerários incluídos</h3>
            <div className="flex gap-2">
              <select value={itinerarioSelecionado} onChange={(e) => setItinerarioSelecionado(e.target.value)} className={`${INPUT} flex-1`}>
                <option value="">Selecione um passeio para adicionar</option>
                {itinerariosDisponiveis.map((p) => (
                  <option key={p.id} value={p.id}>{p.nome}{p.cidade ? ` — ${p.cidade}` : ''}</option>
                ))}
              </select>
              <button type="button" onClick={adicionarItinerario}
                disabled={!itinerarioSelecionado}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold text-sm hover:bg-indigo-700 transition-colors disabled:opacity-40 whitespace-nowrap">
                <i className="fas fa-plus mr-1"></i> Adicionar
              </button>
            </div>

            {form.itinerarioIds.length > 0 ? (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b">
                      <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase w-10">#</th>
                      <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Passeio / Atração</th>
                      <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Cidade</th>
                      <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {form.itinerarioIds.map((id, idx) => {
                      const p = passeiosCatalogo.find((x) => x.id === id);
                      return (
                        <tr key={id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-2 font-mono text-slate-500">{idx + 1}</td>
                          <td className="px-4 py-2 font-medium text-slate-700">{p?.nome || '—'}</td>
                          <td className="px-4 py-2 text-slate-500">{p?.cidade || '—'}</td>
                          <td className="px-4 py-2 text-right">
                            <div className="flex justify-end gap-1">
                              <button type="button" onClick={() => moverItinerario(idx, -1)} disabled={idx === 0}
                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded disabled:opacity-30" title="Mover para cima">
                                <i className="fas fa-arrow-up text-xs"></i>
                              </button>
                              <button type="button" onClick={() => moverItinerario(idx, 1)} disabled={idx === form.itinerarioIds.length - 1}
                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded disabled:opacity-30" title="Mover para baixo">
                                <i className="fas fa-arrow-down text-xs"></i>
                              </button>
                              <button type="button" onClick={() => removerItinerario(id)}
                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded" title="Remover">
                                <i className="fas fa-times text-xs"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-slate-400 italic">Nenhum itinerário adicionado.</p>
            )}
          </div>

          {/* Seção: Prévia de custo */}
          <div className="pt-6 border-t border-slate-100">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">Prévia de custo</h3>
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left">
                <thead><tr className="bg-slate-50 border-b">
                  <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Faixa</th>
                  <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Subtotal parcial</th>
                  <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Quantidade</th>
                  <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Total cobrado</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2 text-slate-700">Adulto</td>
                    <td className="px-4 py-2 text-slate-600">R$ {previa.subtotalParcialAdulto.toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600">{previa.adultos}</td>
                    <td className="px-4 py-2 text-slate-600">R$ {previa.totalAdultos.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-slate-700">Criança</td>
                    <td className="px-4 py-2 text-slate-600">R$ {previa.subtotalParcialCrianca.toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600">{previa.criancas}</td>
                    <td className="px-4 py-2 text-slate-600">R$ {previa.totalCriancas.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-slate-700">Idoso</td>
                    <td className="px-4 py-2 text-slate-600">R$ {previa.subtotalParcialIdoso.toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600">{previa.idosos}</td>
                    <td className="px-4 py-2 text-slate-600">R$ {previa.totalIdosos.toFixed(2)}</td>
                  </tr>
                  {previa.valorGuia > 0 && (
                    <tr>
                      <td className="px-4 py-2 text-slate-700" colSpan={2}>Guia ({guiaSelecionado?.nome}{guiaValorSelecionado ? ` — ${guiaValorSelecionado.horas}h` : ''})</td>
                      <td className="px-4 py-2 text-slate-600">1</td>
                      <td className="px-4 py-2 text-slate-600">R$ {previa.valorGuia.toFixed(2)}</td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t">
                    <td colSpan={3} className="px-4 py-3 font-bold text-slate-700">Valor cobrado final</td>
                    <td className="px-4 py-3 font-bold text-indigo-600">R$ {previa.valorTotal.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Seção: Pagamento — só ao editar */}
          {editandoId && (
            <div className="pt-6 border-t border-slate-100">
              <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">
                Informações de Pagamento
                {!pagamentoPreenchidoAtual && (
                  <span className="ml-3 align-middle text-[10px] font-bold normal-case tracking-normal text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    Pendente de cadastro — disponível apenas como orçamento
                  </span>
                )}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Forma de pagamento</label>
                  <select name="formaPagamento" value={form.formaPagamento} onChange={handleChange} className={INPUT}>
                    <option value="">Selecione</option>
                    <option value="Dinheiro">Dinheiro</option>
                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                    <option value="Cartão de Débito">Cartão de Débito</option>
                    <option value="PIX">PIX</option>
                    <option value="Transferência">Transferência</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Modalidade</label>
                  <select name="modalidadePagamento" value={form.modalidadePagamento} onChange={handleChange} className={INPUT}>
                    <option value="">Selecione</option>
                    <option value="À Vista">À Vista</option>
                    <option value="Parcelado">Parcelado</option>
                  </select>
                </div>
                {form.modalidadePagamento === 'Parcelado' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Data de pagamento <span className="text-rose-500">*</span></label>
                    <input name="dataPagamento" type="date" value={form.dataPagamento} onChange={handleChange} required className={INPUT} />
                  </div>
                )}
              </div>
              {form.modalidadePagamento === 'Parcelado' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Número de parcelas <span className="text-rose-500">*</span></label>
                    <input name="numeroParcelas" type="number" min="2" value={form.numeroParcelas} onChange={handleChange} required className={INPUT} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Valor por parcela (calculado)</label>
                    <input type="text" readOnly value={valorParcela ? `R$ ${valorParcela}` : '—'}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-100 text-slate-600 cursor-not-allowed" />
                  </div>
                </div>
              )}
              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 mb-1">Comprovante de pagamento (PDF)</label>
                <input type="file" accept="application/pdf" onChange={handleComprovante}
                  className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition-all" />
                {form.comprovantePagamento && (
                  <p className="text-xs text-emerald-600 mt-1"><i className="fas fa-check-circle mr-1"></i>Comprovante carregado</p>
                )}
              </div>
            </div>
          )}

          <div className="pt-4 flex gap-3 flex-wrap">
            <button type="submit" disabled={carregando} className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold text-lg flex items-center gap-2 disabled:opacity-70">
              <i className="fas fa-save"></i> {carregando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Cadastrar'}
            </button>
            {editandoId && (
              <button type="button"
                onClick={() => { const r = registros.find((x) => x.id === editandoId); if (r) handleGerarDocumentoDaListagem(r); }}
                className="bg-slate-100 text-slate-700 px-8 py-3 rounded-xl font-semibold text-lg flex items-center gap-2 hover:bg-slate-200 transition-colors">
                <i className="fas fa-print"></i>
                {pagamentoPreenchidoAtual ? 'Imprimir Voucher' : 'Imprimir Orçamento'}
              </button>
            )}
            {editandoId && (
              <button type="button" onClick={limparFormulario}
                className="bg-slate-100 text-slate-700 px-8 py-3 rounded-xl font-semibold text-lg hover:bg-slate-200 transition-colors">
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Listagem */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b bg-white space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Passeios compartilhados cadastrados</h3>
              <span className="badge-active inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                {registrosFiltrados.length} {registrosFiltrados.length === 1 ? 'Registro' : 'Registros'}
              </span>
            </div>
            <div className="flex gap-1 bg-slate-100 rounded-xl p-1 flex-wrap">
              {ABAS_APROVACAO.map((item) => (
                <button key={item.id} type="button" onClick={() => setAba(item.id)}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${aba === item.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                  {item.rotulo}
                </button>
              ))}
            </div>
          </div>
          <div className="relative">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
            <input type="text" placeholder="Buscar por código, cliente, passeio ou tarifário..." value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Código</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Cliente</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Passeio</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tarifário</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Valor total</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registrosPagina.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-8 text-center text-slate-400 text-sm">Nenhum registro encontrado.</td></tr>
              ) : registrosPagina.map((r) => (
                <tr key={r.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4 font-mono font-semibold text-indigo-700">{r.codigo || '—'}</td>
                  <td className="px-6 py-4 text-slate-700 font-medium">{r.passageiro?.nome || '—'}</td>
                  <td className="px-6 py-4 text-slate-600">{r.atracao?.nome || '—'}</td>
                  <td className="px-6 py-4 text-slate-600">{r.tarifa?.nomeTarifa || '—'}</td>
                  <td className="px-6 py-4 text-slate-600">R$ {r.valorTotal !== null ? Number(r.valorTotal).toFixed(2) : '0.00'}</td>
                  <td className="px-6 py-4"><BadgeStatusAprovacao status={r.statusAprovacao || 'Pendente'} /></td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleGerarDocumentoDaListagem(r)}
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        title={isPagamentoPreenchido(r) ? 'Imprimir Voucher' : 'Imprimir Orçamento'}>
                        <i className="fas fa-print"></i>
                      </button>
                      <button onClick={() => handleEditar(r)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Editar">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button onClick={() => handleExcluir(r.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Excluir">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPaginas > 1 && (
          <div className="p-4 border-t bg-white flex items-center justify-center gap-2">
            <button type="button" onClick={() => setPagina((p) => Math.max(1, p - 1))} disabled={paginaAtual === 1}
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40">
              <i className="fas fa-chevron-left"></i>
            </button>
            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" onClick={() => setPagina(n)}
                className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${n === paginaAtual ? 'bg-indigo-600 border-indigo-600 text-white font-semibold' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                {n}
              </button>
            ))}
            <button type="button" onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))} disabled={paginaAtual === totalPaginas}
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40">
              <i className="fas fa-chevron-right"></i>
            </button>
          </div>
        )}
      </div>
    </>
  );
}