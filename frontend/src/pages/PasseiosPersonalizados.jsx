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
  descricao: '', dataHora: '', status: 'Planejado', observacoes: '',
  categoriaVeiculoId: '', guiaId: '', guiaValorHorarioId: '', guiaHorarioApresentacao: '',
  duracaoPasseio: '',
  tarifaId: '', temporada: '',
  quantidadeAdultosBR: '', quantidadeCriancasBR: '', quantidadeIdososBR: '',
  quantidadeAdultosEXT: '', quantidadeCriancasEXT: '', quantidadeIdososEXT: '',
  passageiroId: '', operadorId: '',
  locaisEmbarque: '', localDesembarque: '', observacoesEmbarque: '', valorAdicional: '',
  formaPagamento: '', modalidadePagamento: '', dataPagamento: '',
  numeroParcelas: '', comprovantePagamento: '',
};

const MOTIVOS_NEGACAO = [
  'Desistência do cliente', 'Condições climáticas adversas', 'Veículo indisponível',
  'Guia indisponível', 'Pagamento não confirmado', 'Problema operacional',
  'Solicitação fora do prazo', 'Outros',
];

// Seção colapsável reutilizável
function Secao({ numero, titulo, icone, cor = 'indigo', children, defaultOpen = true }) {
  const [aberta, setAberta] = useState(defaultOpen);
  const cores = {
    indigo: 'bg-indigo-600',
    emerald: 'bg-emerald-600',
    amber: 'bg-amber-600',
    violet: 'bg-violet-600',
    sky: 'bg-sky-600',
    rose: 'bg-rose-600',
  };
  return (
    <div className="border border-slate-200 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setAberta((v) => !v)}
        className={`w-full flex items-center gap-4 px-6 py-4 text-left ${aberta ? 'bg-slate-50' : 'bg-white'} hover:bg-slate-50 transition-colors`}
      >
        <span className={`w-8 h-8 rounded-full ${cores[cor]} text-white flex items-center justify-center text-sm font-bold flex-shrink-0`}>
          {numero}
        </span>
        <span className="flex-1 font-bold text-slate-800 text-base flex items-center gap-2">
          <i className={`fas ${icone} text-sm opacity-70`}></i>
          {titulo}
        </span>
        <i className={`fas fa-chevron-${aberta ? 'up' : 'down'} text-slate-400 text-sm`}></i>
      </button>
      {aberta && <div className="p-6 space-y-5 bg-white border-t border-slate-100">{children}</div>}
    </div>
  );
}

export default function PasseiosPersonalizados() {
  const [roteiros, setRoteiros] = useState([]);
  const [categoriasVeiculo, setCategoriasVeiculo] = useState([]);
  const [guias, setGuias] = useState([]);
  const [restaurantesDisponiveis, setRestaurantesDisponiveis] = useState([]);
  const [tarifas, setTarifas] = useState([]);
  const [impostoConfig, setImpostoConfig] = useState(null);
  const [cadastroItinerarios, setCadastroItinerarios] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [passageiros, setPassageiros] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [modoCliente, setModoCliente] = useState('existente');
  const [novoCliente, setNovoCliente] = useState(NOVO_CLIENTE_VAZIO);

  const [form, setForm] = useState(FORM_VAZIO);
  const [restaurantesSelecionados, setRestaurantesSelecionados] = useState([]);
  const [restauranteParaAdicionar, setRestauranteParaAdicionar] = useState('');
  const [itinerariosSelecionados, setItinerariosSelecionados] = useState([]);
  const [itinerarioParaAdicionar, setItinerarioParaAdicionar] = useState('');
  const [editandoId, setEditandoId] = useState(null);

  const [modalNegacao, setModalNegacao] = useState({ visivel: false, id: null });
  const [motivoNegacao, setMotivoNegacao] = useState('');
  const [modalDocumento, setModalDocumento] = useState({ visivel: false, dados: null, id: null });
  const [modalEscolhaImpressao, setModalEscolhaImpressao] = useState({ visivel: false, dados: null, id: null });

  const [busca, setBusca] = useState('');
  const [aba, setAba] = useState('todas');
  const [pagina, setPagina] = useState(1);

  const formRef = useRef(null);

  useEffect(() => {
    carregarRoteiros();
    carregarCategoriasVeiculo();
    carregarGuias();
    carregarRestaurantes();
    carregarTarifas();
    carregarImposto();
    carregarPassageiros();
    carregarFuncionarios();
    carregarCadastroItinerarios();
  }, []);

  async function carregarRoteiros() {
    try {
      const lista = await listar('passeios-personalizados');
      setRoteiros(Array.isArray(lista) ? lista : []);
    } catch (e) {
      setRoteiros([]);
      setErro(e.message || 'Erro ao carregar passeios personalizados.');
    }
  }
  async function carregarCategoriasVeiculo() { setCategoriasVeiculo(await listar('categorias-veiculo')); }
  async function carregarGuias() { setGuias(await listar('guias')); }
  async function carregarRestaurantes() { setRestaurantesDisponiveis(await listar('restaurantes')); }
  async function carregarTarifas() { setTarifas(await listar('tarifas')); }
  async function carregarImposto() { setImpostoConfig(await listar('impostos')); }
  async function carregarPassageiros() { setPassageiros(await listar('passageiros')); }
  async function carregarFuncionarios() { setFuncionarios(await listar('funcionarios')); }
  async function carregarCadastroItinerarios() {
    try { setCadastroItinerarios(await listar('cadastro-itinerarios')); } catch { setCadastroItinerarios([]); }
  }

  const operadores = funcionarios.filter((f) => f.cargo?.nome?.toUpperCase() === 'AGENTE DE VIAGEM');
  const tarifasPrivadas = tarifas.filter((t) => t.tipoPasseio === 'Privado');
  const tarifasFiltradas = form.temporada
    ? tarifasPrivadas.filter((t) => t.temporada === form.temporada)
    : tarifasPrivadas;

  function handleChange(e) {
    const { name, value } = e.target;

    if (name === 'guiaId') {
      setForm({ ...form, guiaId: value, guiaValorHorarioId: '', duracaoPasseio: '' });
      return;
    }

    if (name === 'temporada') {
      setForm({ ...form, temporada: value, tarifaId: '' });
      return;
    }

    if (name === 'modalidadePagamento' && value === 'À Vista') {
      setForm({ ...form, modalidadePagamento: value, dataPagamento: '', numeroParcelas: '' });
      return;
    }

    if (name === 'duracaoPasseio') {
      const duracao = parseFloat(value);
      if (!isNaN(duracao) && form.guiaId && valoresHorarioDoGuia.length > 0) {
        const exato = valoresHorarioDoGuia.find((v) => Number(v.horas) === duracao);
        if (exato) {
          setForm({ ...form, duracaoPasseio: value, guiaValorHorarioId: String(exato.id) });
        } else {
          const maisProximo = valoresHorarioDoGuia.reduce((prev, curr) =>
            Math.abs(Number(curr.horas) - duracao) < Math.abs(Number(prev.horas) - duracao) ? curr : prev
          );
          setForm({ ...form, duracaoPasseio: value, guiaValorHorarioId: String(maisProximo.id) });
        }
      } else {
        setForm({ ...form, duracaoPasseio: value });
      }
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

  function handleAdicionarRestaurante() {
    if (!restauranteParaAdicionar) return;
    const restaurante = restaurantesDisponiveis.find((r) => r.id === Number(restauranteParaAdicionar));
    if (!restaurante || restaurantesSelecionados.some((r) => r.id === restaurante.id)) return;
    setRestaurantesSelecionados([...restaurantesSelecionados, restaurante]);
    setRestauranteParaAdicionar('');
  }
  function handleRemoverRestaurante(indice) { setRestaurantesSelecionados(restaurantesSelecionados.filter((_, i) => i !== indice)); }

  function handleAdicionarItinerario() {
    if (!itinerarioParaAdicionar) return;
    const it = cadastroItinerarios.find((x) => x.id === Number(itinerarioParaAdicionar));
    if (!it || itinerariosSelecionados.some((x) => x.id === it.id)) return;
    setItinerariosSelecionados([...itinerariosSelecionados, it]);
    setItinerarioParaAdicionar('');
  }
  function handleRemoverItinerario(indice) { setItinerariosSelecionados(itinerariosSelecionados.filter((_, i) => i !== indice)); }

  const guiaSelecionado = guias.find((g) => g.id === Number(form.guiaId));
  const valoresHorarioDoGuia = guiaSelecionado?.valoresHorario || [];
  const valorHorarioSelecionado = valoresHorarioDoGuia.find((v) => v.id === Number(form.guiaValorHorarioId));
  const categoriaSelecionada = categoriasVeiculo.find((c) => c.id === Number(form.categoriaVeiculoId));
  const tarifaSelecionada = tarifasPrivadas.find((t) => t.id === Number(form.tarifaId));
  const passageiroSelecionado = passageiros.find((p) => p.id === Number(form.passageiroId)) || null;

  const totalAdultos = (Number(form.quantidadeAdultosBR) || 0) + (Number(form.quantidadeAdultosEXT) || 0);
  const totalCriancas = (Number(form.quantidadeCriancasBR) || 0) + (Number(form.quantidadeCriancasEXT) || 0);
  const totalIdosos = (Number(form.quantidadeIdososBR) || 0) + (Number(form.quantidadeIdososEXT) || 0);
  const totalPassageiros = totalAdultos + totalCriancas + totalIdosos;

  // ✅ NOVO: cálculo que inclui os valores dos itinerários (cadastro_itinerarios)
  function calcularPrevia() {
    const componentesTarifa = tarifaSelecionada
      ? Number(tarifaSelecionada.valorWtt || 0) + Number(tarifaSelecionada.valorVendedor || 0) + Number(tarifaSelecionada.valorGerente || 0)
      : 0;
    const percImposto = impostoConfig?.valorImposto ? Number(impostoConfig.valorImposto) : 0;
    const percMaquina = impostoConfig?.valorMaquina ? Number(impostoConfig.valorMaquina) : 0;
    function aplicarPercentuais(sub) { return sub + (sub * percImposto) / 100 + (sub * percMaquina) / 100; }

    // ✅ Valores dos itinerários (cadastro_itinerarios) substituem os valores das atrações
    const somaItinerarioAdultoBR = itinerariosSelecionados.reduce((s, it) => s + Number(it.valorAdultoBrasileiro || 0), 0);
    const somaItinerarioCriancaBR = itinerariosSelecionados.reduce((s, it) => s + Number(it.valorCriancaBrasileiro || 0), 0);
    const somaItinerarioIdosoBR = itinerariosSelecionados.reduce((s, it) => s + Number(it.valorIdosoBrasileiro || 0), 0);
    const somaItinerarioAdultoEXT = itinerariosSelecionados.reduce((s, it) => s + Number(it.valorAdultoEstrangeiro || 0), 0);
    const somaItinerarioCriancaEXT = itinerariosSelecionados.reduce((s, it) => s + Number(it.valorCriancaEstrangeiro || 0), 0);
    const somaItinerarioIdosoEXT = itinerariosSelecionados.reduce((s, it) => s + Number(it.valorIdosoEstrangeiro || 0), 0);

    const somaRestAdulto = restaurantesSelecionados.reduce((s, r) => s + Number(r.valorAdulto || 0), 0);
    const somaRestCrianca = restaurantesSelecionados.reduce((s, r) => s + Number(r.valorCrianca || 0), 0);
    const somaRestIdoso = restaurantesSelecionados.reduce((s, r) => s + Number(r.valorIdoso || 0), 0);

    // Brasileiros: usam valores BR do itinerário
    const subtotalParcialAdultoBR = somaItinerarioAdultoBR + somaRestAdulto + componentesTarifa;
    const subtotalParcialCriancaBR = somaItinerarioCriancaBR + somaRestCrianca + componentesTarifa;
    const subtotalParcialIdosoBR = somaItinerarioIdosoBR + somaRestIdoso + componentesTarifa;

    // Estrangeiros: usam valores EXT do itinerário
    const subtotalParcialAdultoEXT = somaItinerarioAdultoEXT + somaRestAdulto + componentesTarifa;
    const subtotalParcialCriancaEXT = somaItinerarioCriancaEXT + somaRestCrianca + componentesTarifa;
    const subtotalParcialIdosoEXT = somaItinerarioIdosoEXT + somaRestIdoso + componentesTarifa;

    const tABR = aplicarPercentuais(subtotalParcialAdultoBR) * (Number(form.quantidadeAdultosBR) || 0);
    const tCBR = aplicarPercentuais(subtotalParcialCriancaBR) * (Number(form.quantidadeCriancasBR) || 0);
    const tIBR = aplicarPercentuais(subtotalParcialIdosoBR) * (Number(form.quantidadeIdososBR) || 0);
    const tAEXT = aplicarPercentuais(subtotalParcialAdultoEXT) * (Number(form.quantidadeAdultosEXT) || 0);
    const tCEXT = aplicarPercentuais(subtotalParcialCriancaEXT) * (Number(form.quantidadeCriancasEXT) || 0);
    const tIEXT = aplicarPercentuais(subtotalParcialIdosoEXT) * (Number(form.quantidadeIdososEXT) || 0);

    const valorGuia = valorHorarioSelecionado ? Number(valorHorarioSelecionado.valor) : 0;
    const valorCategoriaVeiculo = categoriaSelecionada ? Number(categoriaSelecionada.valor || 0) : 0;
    const valorAdicionalNum = Number(form.valorAdicional) || 0;

    const totalAdultosVal = tABR + tAEXT;
    const totalCriancasVal = tCBR + tCEXT;
    const totalIdososVal = tIBR + tIEXT;

    return {
      subtotalParcialAdulto: subtotalParcialAdultoBR,
      subtotalParcialCrianca: subtotalParcialCriancaBR,
      subtotalParcialIdoso: subtotalParcialIdosoBR,
      adultos: totalAdultos, criancas: totalCriancas, idosos: totalIdosos,
      totalAdultos: totalAdultosVal,
      totalCriancas: totalCriancasVal,
      totalIdosos: totalIdososVal,
      valorGuia,
      valorCategoriaVeiculo,
      valorAdicional: valorAdicionalNum,
      valorTotal: totalAdultosVal + totalCriancasVal + totalIdososVal + valorGuia + valorCategoriaVeiculo + valorAdicionalNum,
    };
  }

  const previa = calcularPrevia();
  const valorParcela = form.numeroParcelas && previa.valorTotal
    ? (previa.valorTotal / Number(form.numeroParcelas)).toFixed(2) : null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (itinerariosSelecionados.length === 0) { setErro('Selecione ao menos um local para o itinerário.'); return; }
    setCarregando(true); setErro('');
    try {
      let passageiroId = form.passageiroId;
      if (modoCliente === 'novo') {
        if (!novoCliente.nome.trim()) throw new Error('Informe o nome do novo cliente.');
        const criado = await criar('passageiros', { nome: novoCliente.nome.trim(), telefone: novoCliente.telefone || null, email: novoCliente.email || null, cpf: novoCliente.cpf || null, nacionalidade: 'Brasileira' });
        passageiroId = criado.id;
        setPassageiros((lista) => [criado, ...lista]);
      } else if (!passageiroId) {
        throw new Error('Selecione o cliente ou cadastre um novo.');
      }
      const dados = {
        descricao: form.descricao,
        dataHora: form.dataHora,
        status: form.status,
        observacoes: form.observacoes,
        categoriaVeiculoId: form.categoriaVeiculoId || null,
        guiaId: form.guiaId || null,
        guiaValorHorarioId: form.guiaValorHorarioId || null,
        tarifaId: form.tarifaId || null,
        quantidadeAdultos: totalAdultos,
        quantidadeCriancas: totalCriancas,
        quantidadeIdosos: totalIdosos,
        passageiroId,
        operadorId: form.operadorId || null,
        formaPagamento: form.formaPagamento || null,
        modalidadePagamento: form.modalidadePagamento || null,
        dataPagamento: form.dataPagamento || null,
        numeroParcelas: form.numeroParcelas || null,
        comprovantePagamento: form.comprovantePagamento || null,
        valorParcela: valorParcela ? Number(valorParcela) : null,
        itinerarioIds: itinerariosSelecionados.map((it) => it.id),
        restauranteIds: restaurantesSelecionados.map((r) => r.id),
        guiaHorarioApresentacao: form.guiaHorarioApresentacao || null,
        locaisEmbarque: form.locaisEmbarque || null,
        localDesembarque: form.localDesembarque || null,
        observacoesEmbarque: form.observacoesEmbarque || null,
        valorAdicional: form.valorAdicional ? Number(form.valorAdicional) : 0,
      };
      if (editandoId) { await atualizar('passeios-personalizados', editandoId, dados); }
      else { await criar('passeios-personalizados', dados); }

      const dadosDoc = {
        dataHora: form.dataHora,
        categoriaSelecionada,
        guiaSelecionado,
        valorHorarioSelecionado,
        operador: operadores.find((o) => o.id === Number(form.operadorId)) || null,
        restaurantes: [...restaurantesSelecionados],
        itinerarios: [...itinerariosSelecionados],
        locaisEmbarque: form.locaisEmbarque,
        localDesembarque: form.localDesembarque,
        observacoesEmbarque: form.observacoesEmbarque,
        previa: { ...previa },
        passageiro: passageiros.find((p) => p.id === Number(passageiroId)) || passageiroSelecionado,
        formaPagamento: form.formaPagamento, modalidadePagamento: form.modalidadePagamento,
        numeroParcelas: form.numeroParcelas, valorParcela,
      };
      const idSalvo = editandoId;
      limparFormulario();
      await carregarRoteiros();
      setModalDocumento({ visivel: true, dados: dadosDoc, id: idSalvo });
    } catch (err) { setErro(err.message); }
    finally { setCarregando(false); }
  }

  function handleGerarDocumentoDaListagem(r) {
    const guiaDoRoteiro = guias.find((g) => g.id === r.guiaId);
    const categoriaDoRoteiro = categoriasVeiculo.find((c) => c.id === r.categoriaVeiculoId);
    const valorHorarioDoRoteiro = guiaDoRoteiro?.valoresHorario?.find((v) => v.id === r.guiaValorHorarioId);
    const dados = {
      dataHora: r.dataHora,
      categoriaSelecionada: categoriaDoRoteiro || r.categoriaVeiculo || null,
      guiaSelecionado: guiaDoRoteiro || r.guia || null,
      valorHorarioSelecionado: valorHorarioDoRoteiro || null,
      operador: r.operador || operadores.find((o) => o.id === r.operadorId) || null,
      restaurantes: r.restaurantes?.map((rr) => rr.restaurante) || [],
      itinerarios: r.itinerarios?.map((it) => it.itinerario) || [],
      locaisEmbarque: r.localEmbarque || '',
      localDesembarque: r.localDesembarque || '',
      observacoesEmbarque: r.observacoesEmbarque || '',
      passageiro: r.passageiro || null,
      formaPagamento: r.formaPagamento, modalidadePagamento: r.modalidadePagamento,
      numeroParcelas: r.numeroParcelas, valorParcela: r.valorParcela,
      previa: {
        adultos: r.quantidadeAdultos || 0, criancas: r.quantidadeCriancas || 0, idosos: r.quantidadeIdosos || 0,
        totalAdultos: r.totalAdultos || 0, totalCriancas: r.totalCriancas || 0, totalIdosos: r.totalIdosos || 0,
        valorGuia: r.valorGuia || 0, valorCategoriaVeiculo: r.valorCategoriaVeiculo || 0,
        valorAdicional: r.valorAdicional ? Number(r.valorAdicional) : 0,
        valorTotal: r.valorTotal || 0,
      },
    };
    if (isPagamentoPreenchido(dados)) { setModalEscolhaImpressao({ visivel: true, dados, id: r.id }); }
    else { abrirDocumentoPasseio(dados, 'personalizado', r.id, 'orcamento'); }
  }

  async function handleAprovar(id) { await atualizar('passeios-personalizados', id, { statusAprovacao: 'Aprovado' }); carregarRoteiros(); }
  async function handleNegar() {
    if (!motivoNegacao) { alert('Selecione o motivo da negação.'); return; }
    await atualizar('passeios-personalizados', modalNegacao.id, { statusAprovacao: 'Negado', motivoNegacao });
    setModalNegacao({ visivel: false, id: null }); setMotivoNegacao(''); carregarRoteiros();
  }

  function formatarParaInputTime(valor) {
    if (!valor) return '';
    if (/^\d{2}:\d{2}$/.test(valor)) return valor;
    const date = new Date(valor);
    if (isNaN(date.getTime())) return '';
    return date.toISOString().substring(11, 16);
  }

  function handleEditar(r) {
    const guiaDoRoteiro = guias.find((g) => g.id === r.guiaId);
    const valorHorario = guiaDoRoteiro?.valoresHorario?.find((v) => v.id === r.guiaValorHorarioId);

    setForm({
      descricao: r.descricao || '',
      dataHora: r.dataHora ? r.dataHora.substring(0, 16) : '',
      status: r.status || 'Planejado',
      observacoes: r.observacoes || '',
      categoriaVeiculoId: r.categoriaVeiculoId ?? '',
      guiaId: r.guiaId ?? '',
      guiaValorHorarioId: r.guiaValorHorarioId ?? '',
      duracaoPasseio: valorHorario ? String(valorHorario.horas) : '',
      guiaHorarioApresentacao: formatarParaInputTime(r.guiaHorarioApresentacao),
      tarifaId: r.tarifaId ?? '',
      temporada: '',
      quantidadeAdultosBR: r.quantidadeAdultos ?? '',
      quantidadeCriancasBR: r.quantidadeCriancas ?? '',
      quantidadeIdososBR: r.quantidadeIdosos ?? '',
      quantidadeAdultosEXT: '',
      quantidadeCriancasEXT: '',
      quantidadeIdososEXT: '',
      passageiroId: r.passageiro?.id ?? '',
      operadorId: r.operadorId ?? '',
      locaisEmbarque: r.localEmbarque ?? '',
      localDesembarque: r.localDesembarque ?? '',
      observacoesEmbarque: r.observacoesEmbarque ?? '',
      valorAdicional: r.valorAdicional ? String(Number(r.valorAdicional)) : '',
      formaPagamento: r.formaPagamento || '',
      modalidadePagamento: r.modalidadePagamento || '',
      dataPagamento: r.dataPagamento ? r.dataPagamento.substring(0, 10) : '',
      numeroParcelas: r.numeroParcelas ?? '',
      comprovantePagamento: r.comprovantePagamento || '',
    });
    setRestaurantesSelecionados(r.restaurantes?.map((rr) => rr.restaurante) || []);
    setItinerariosSelecionados(r.itinerarios?.map((it) => it.itinerario) || []);
    setEditandoId(r.id);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  async function handleExcluir(id) { await excluir('passeios-personalizados', id); carregarRoteiros(); }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setRestaurantesSelecionados([]); setRestauranteParaAdicionar('');
    setItinerariosSelecionados([]); setItinerarioParaAdicionar('');
    setEditandoId(null); setErro('');
    setModoCliente('existente'); setNovoCliente(NOVO_CLIENTE_VAZIO);
  }

  useEffect(() => { setPagina(1); }, [aba, busca]);

  const roteirosFiltrados = (Array.isArray(roteiros) ? roteiros : []).filter((r) => {
    if (!reservaNaAbaAprovacao(r, aba)) return false;
    if (!busca.trim()) return true;
    const termo = busca.toLowerCase();
    return [r.codigo, r.passageiro?.nome, r.guia?.nome, r.categoriaVeiculo?.nome, r.descricao]
      .some((v) => v && String(v).toLowerCase().includes(termo));
  });
  const totalPaginas = Math.max(1, Math.ceil(roteirosFiltrados.length / ITENS_POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
  const roteirosPagina = roteirosFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA);

  const roteiroEmEdicao = editandoId ? roteiros.find((r) => r.id === editandoId) : null;
  const pagamentoPreenchidoAtual = roteiroEmEdicao ? isPagamentoPreenchido(roteiroEmEdicao) : false;

  return (
    <>
      {/* ── Modal de negação ── */}
      {modalNegacao.visivel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">Motivo da Negação</h3>
            <select value={motivoNegacao} onChange={(e) => setMotivoNegacao(e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50">
              <option value="">Selecione o motivo</option>
              {MOTIVOS_NEGACAO.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <div className="flex gap-3">
              <button onClick={handleNegar} className="flex-1 bg-rose-600 text-white py-2.5 rounded-xl font-semibold hover:bg-rose-700 transition-colors">Confirmar</button>
              <button onClick={() => { setModalNegacao({ visivel: false, id: null }); setMotivoNegacao(''); }} className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-xl font-semibold hover:bg-slate-200 transition-colors">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal escolha Orçamento/Voucher ── */}
      {modalEscolhaImpressao.visivel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 flex flex-col items-center gap-6">
            <div className="w-14 h-14 rounded-full bg-indigo-100 flex items-center justify-center"><i className="fas fa-print text-2xl text-indigo-600"></i></div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-800 mb-1">O que deseja imprimir?</h3>
              <p className="text-slate-500 text-sm">Este passeio já possui pagamento cadastrado. Escolha o documento desejado.</p>
            </div>
            <div className="flex gap-3 w-full">
              <button onClick={() => { abrirDocumentoPasseio(modalEscolhaImpressao.dados, 'personalizado', modalEscolhaImpressao.id, 'orcamento'); setModalEscolhaImpressao({ visivel: false, dados: null, id: null }); }} className="bg-amber-500 hover:bg-amber-600 text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors">Orçamento</button>
              <button onClick={() => { abrirDocumentoPasseio(modalEscolhaImpressao.dados, 'personalizado', modalEscolhaImpressao.id, 'voucher'); setModalEscolhaImpressao({ visivel: false, dados: null, id: null }); }} className="gradient-btn text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2">Voucher</button>
            </div>
            <button onClick={() => setModalEscolhaImpressao({ visivel: false, dados: null, id: null })} className="text-slate-400 text-sm hover:text-slate-600 transition-colors">Cancelar</button>
          </div>
        </div>
      )}

      {/* ── Modal pós-salvamento ── */}
      {modalDocumento.visivel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 flex flex-col items-center gap-6">
            <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center"><i className="fas fa-check text-2xl text-emerald-600"></i></div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-800 mb-1">Passeio salvo com sucesso!</h3>
              <p className="text-slate-500 text-sm">{isPagamentoPreenchido(modalDocumento.dados) ? 'Deseja imprimir o voucher deste passeio?' : 'Deseja imprimir o orçamento deste passeio?'}</p>
            </div>
            <div className="flex gap-3 w-full">
              <button onClick={() => { abrirDocumentoPasseio(modalDocumento.dados, 'personalizado', modalDocumento.id); setModalDocumento({ visivel: false, dados: null, id: null }); }} className="gradient-btn text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2"><i className="fas fa-print"></i> Sim, imprimir</button>
              <button onClick={() => setModalDocumento({ visivel: false, dados: null, id: null })} className="bg-slate-100 text-slate-700 flex-1 py-3 rounded-xl font-semibold hover:bg-slate-200 transition-colors">Não, obrigado</button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════ FORMULÁRIO ══════════════════════ */}
      <div ref={formRef} className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <ReservaModuloHeader
          icone="fa-route"
          titulo="Passeios Personalizados"
          subtitulo="Venda comercial de roteiros personalizados"
        />
        <p className="text-xs text-slate-400 mt-4 mb-6">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <ReservaErroBanner erro={erro} />

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">

          {/* ── SEÇÃO 1 — Informações Gerais da Reserva ── */}
          <Secao numero="1" titulo="Informações Gerais da Reserva" icone="fa-clipboard-list" cor="indigo">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Dados do Cliente</p>
              {editandoId ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Cliente <span className="text-rose-500">*</span></label>
                  <ComboboxPassageiro
                    passageiros={passageiros}
                    value={form.passageiroId}
                    onChange={(id) => { setForm((f) => ({ ...f, passageiroId: id })); setErro(''); }}
                  />
                </div>
              ) : (
                <SeletorCliente
                  passageiros={passageiros}
                  passageiroId={form.passageiroId}
                  modoCliente={modoCliente}
                  onModoChange={setModoCliente}
                  novoCliente={novoCliente}
                  onNovoChange={setNovoCliente}
                  onSelect={(id) => { setForm((f) => ({ ...f, passageiroId: id })); setErro(''); }}
                />
              )}
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Dados da Operação</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Data e hora do passeio <span className="text-rose-500">*</span></label>
                  <input name="dataHora" type="datetime-local" value={form.dataHora} onChange={handleChange} required className={INPUT} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Agente de Viagens</label>
                  <select name="operadorId" value={form.operadorId} onChange={handleChange} className={INPUT}>
                    <option value="">Sem agente vinculado</option>
                    {operadores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Temporada (filtro)</label>
                  <select name="temporada" value={form.temporada} onChange={handleChange} className={INPUT}>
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
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 mb-1">Observações internas</label>
                <textarea name="observacoes" rows="2" value={form.observacoes} onChange={handleChange}
                  placeholder="Anotações internas sobre a reserva..."
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
              </div>
            </div>
          </Secao>

          {/* ── SEÇÃO 2 — Logística do Passeio ── */}
          <Secao numero="2" titulo="Logística do Passeio" icone="fa-cogs" cor="violet">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Veículo</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Categoria de veículo</label>
                  <select name="categoriaVeiculoId" value={form.categoriaVeiculoId} onChange={handleChange} className={INPUT}>
                    <option value="">Sem veículo vinculado</option>
                    {categoriasVeiculo.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </div>
                {categoriaSelecionada && (
                  <div className="flex items-end">
                    <div className="w-full bg-indigo-50 border border-indigo-100 rounded-lg px-4 py-2.5 text-sm text-indigo-700 font-medium">
                      <i className="fas fa-bus mr-2 opacity-60"></i>
                      {categoriaSelecionada.nome}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Guia de Turismo</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Guia responsável</label>
                  <select name="guiaId" value={form.guiaId} onChange={handleChange} className={INPUT}>
                    <option value="">Sem guia vinculado</option>
                    {guias.map((g) => <option key={g.id} value={g.id}>{g.nome}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Duração total do passeio (h)</label>
                  <input name="duracaoPasseio" type="number" min="0" step="0.5" value={form.duracaoPasseio} onChange={handleChange}
                    disabled={!form.guiaId} placeholder={form.guiaId ? 'Ex: 4' : 'Escolha um guia primeiro'}
                    className={`w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all disabled:opacity-50 ${INPUT}`} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Valor/horário do guia</label>
                  <select name="guiaValorHorarioId" value={form.guiaValorHorarioId} onChange={handleChange}
                    disabled={!form.guiaId}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all disabled:opacity-50">
                    <option value="">{form.guiaId ? 'Selecione' : 'Escolha um guia primeiro'}</option>
                    {valoresHorarioDoGuia.map((v) => (
                      <option key={v.id} value={v.id}>{v.horas}h — R$ {v.valor}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Horário de apresentação</label>
                  <input name="guiaHorarioApresentacao" type="time" value={form.guiaHorarioApresentacao} onChange={handleChange} className={INPUT} />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Participantes</p>
              <p className="text-xs font-semibold text-slate-500 mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                    <i className="fas fa-flag text-[10px]"></i>
                    Brasileiros
                  </span>
              </p>
              <div className="grid grid-net-green grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Adultos</label>
                  <input name="quantidadeAdultosBR" type="number" min="0" value={form.quantidadeAdultosBR} onChange={handleChange}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all text-center" placeholder="0" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Crianças</label>
                  <input name="quantidadeCriancasBR" type="number" min="0" value={form.quantidadeCriancasBR} onChange={handleChange}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all text-center" placeholder="0" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Idosos</label>
                  <input name="quantidadeIdososBR" type="number" min="0" value={form.quantidadeIdososBR} onChange={handleChange}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all text-center" placeholder="0" />
                </div>
              </div>

              <p className="text-xs font-semibold text-slate-500 mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
                    <i className="fas fa-globe text-[10px]"></i>
                    Estrangeiros
                  </span>
              </p>
              <div className="grid grid-net grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Adultos</label>
                  <input name="quantidadeAdultosEXT" type="number" min="0" value={form.quantidadeAdultosEXT} onChange={handleChange}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all text-center" placeholder="0" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Crianças</label>
                  <input name="quantidadeCriancasEXT" type="number" min="0" value={form.quantidadeCriancasEXT} onChange={handleChange}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all text-center" placeholder="0" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Idosos</label>
                  <input name="quantidadeIdososEXT" type="number" min="0" value={form.quantidadeIdososEXT} onChange={handleChange}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all text-center" placeholder="0" />
                </div>
              </div>

              <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3">
                <i className="fas fa-users text-indigo-400"></i>
                <span className="text-sm text-slate-600">Total de passageiros:</span>
                <span className="text-sm font-bold text-indigo-700">{totalPassageiros} pax</span>
                <span className="text-xs text-slate-400 ml-1">({totalAdultos} adultos · {totalCriancas} crianças · {totalIdosos} idosos)</span>
              </div>
            </div>
          </Secao>

          {/* ── SEÇÃO 3 — Produto Turístico (SEM Passeio Contratado) ── */}
          <Secao numero="3" titulo="Produto Turístico" icone="fa-map-marked-alt" cor="emerald">

            {/* ✅ Locais Visitados — Itinerário (COM valores) */}
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Locais Visitados — Itinerário <span className="text-rose-500">*</span>
              </p>
              <div className="flex gap-3 mb-3">
                <select value={itinerarioParaAdicionar} onChange={(e) => setItinerarioParaAdicionar(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione um local / ponto do itinerário</option>
                  {cadastroItinerarios.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.nome}{it.classificacao ? ` — ${it.classificacao}` : ''}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={handleAdicionarItinerario}
                  className="gradient-btn text-white px-5 rounded-lg font-semibold flex items-center gap-2 whitespace-nowrap">
                  <i className="fas fa-plus"></i> Adicionar
                </button>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 mb-1">Descrição complementar</label>
                <textarea name="descricao" rows="2" value={form.descricao} onChange={handleChange}
                  placeholder="Detalhes adicionais do roteiro..."
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
              </div>

              {/* ✅ Tabela de itinerários COM valores */}
              {itinerariosSelecionados.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-hidden mt-3">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50 border-b">
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">#</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Local / Ponto do Itinerário</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Classificação</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Adulto BR</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Criança BR</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Idoso BR</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Adulto EXT</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Criança EXT</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Idoso EXT</th>
                        <th className="px-4 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {itinerariosSelecionados.map((it, i) => (
                        <tr key={`it-${it.id}-${i}`} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-2 text-slate-400 text-xs font-mono">{i + 1}</td>
                          <td className="px-4 py-2 text-slate-700 font-medium">{it.nome}</td>
                          <td className="px-4 py-2">
                            {it.classificacao ? (
                              <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{it.classificacao}</span>
                            ) : '—'}
                          </td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {(Number(it.valorAdultoBrasileiro) || 0).toFixed(2)}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {(Number(it.valorCriancaBrasileiro) || 0).toFixed(2)}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {(Number(it.valorIdosoBrasileiro) || 0).toFixed(2)}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {(Number(it.valorAdultoEstrangeiro) || 0).toFixed(2)}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {(Number(it.valorCriancaEstrangeiro) || 0).toFixed(2)}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {(Number(it.valorIdosoEstrangeiro) || 0).toFixed(2)}</td>
                          <td className="px-4 py-2 text-right">
                            <button type="button" onClick={() => handleRemoverItinerario(i)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                              <i className="fas fa-trash-alt text-xs"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic py-2">Nenhum local adicionado ao itinerário.</p>
              )}
            </div>

            {/* Restaurantes */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Serviços de Alimentação</p>
              <div className="flex gap-3 mb-3">
                <select value={restauranteParaAdicionar} onChange={(e) => setRestauranteParaAdicionar(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione um restaurante/bar</option>
                  {restaurantesDisponiveis.map((r) => <option key={r.id} value={r.id}>{r.nome} — {r.cidade}</option>)}
                </select>
                <button type="button" onClick={handleAdicionarRestaurante}
                  className="gradient-btn text-white px-5 rounded-lg font-semibold flex items-center gap-2 whitespace-nowrap">
                  <i className="fas fa-plus"></i> Adicionar
                </button>
              </div>
              {restaurantesSelecionados.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50 border-b">
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Restaurante/Bar</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Adulto</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Criança</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Idoso</th>
                        <th className="px-4 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {restaurantesSelecionados.map((r, i) => (
                        <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-2 text-slate-700 font-medium">{r.nome}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {r.valorAdulto ?? '0.00'}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {r.valorCrianca ?? '0.00'}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {r.valorIdoso ?? '0.00'}</td>
                          <td className="px-4 py-2 text-right">
                            <button type="button" onClick={() => handleRemoverRestaurante(i)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                              <i className="fas fa-trash-alt text-xs"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Embarque e Desembarque */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Embarque e Desembarque</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Local de Embarque</label>
                  <input name="locaisEmbarque" value={form.locaisEmbarque} onChange={handleChange}
                    className={INPUT} placeholder="Ex: Aeroporto de Guarulhos" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Local de Desembarque</label>
                  <input name="localDesembarque" value={form.localDesembarque} onChange={handleChange}
                    className={INPUT} placeholder="Ex: Hotel Unique" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Valor Adicional (R$)</label>
                  <input type="number" name="valorAdicional" value={form.valorAdicional} onChange={handleChange}
                    min="0" step="0.01"
                    className={INPUT} placeholder="0,00" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Observações de Embarque</label>
                <textarea name="observacoesEmbarque" rows="2" value={form.observacoesEmbarque} onChange={handleChange}
                  placeholder="Instruções para o embarque..."
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
              </div>
            </div>
          </Secao>

          {/* ── SEÇÃO 4 — Pagamento ── */}
          <Secao numero="4" titulo="Informações de Pagamento" icone="fa-credit-card" cor="amber" defaultOpen={false}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Forma de pagamento</label>
                <select name="formaPagamento" value={form.formaPagamento} onChange={handleChange} className={INPUT}>
                  <option value="">Não informado</option>
                  <option value="PIX">PIX</option>
                  <option value="Cartão de Crédito">Cartão de Crédito</option>
                  <option value="Cartão de Débito">Cartão de Débito</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Transferência Bancária">Transferência Bancária</option>
                  <option value="Boleto">Boleto</option>
                  <option value="Cortesia">Cortesia</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Modalidade</label>
                <select name="modalidadePagamento" value={form.modalidadePagamento} onChange={handleChange} className={INPUT}>
                  <option value="">Não informado</option>
                  <option value="À Vista">À Vista</option>
                  <option value="Parcelado">Parcelado</option>
                </select>
              </div>
              {form.modalidadePagamento === 'À Vista' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Data do pagamento</label>
                  <input name="dataPagamento" type="date" value={form.dataPagamento} onChange={handleChange} className={INPUT} />
                </div>
              )}
              {form.modalidadePagamento === 'Parcelado' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Número de parcelas</label>
                  <input name="numeroParcelas" type="number" min="1" value={form.numeroParcelas} onChange={handleChange} className={INPUT} />
                </div>
              )}
            </div>
            {form.numeroParcelas && valorParcela && (
              <div className="mt-3 bg-amber-50 border border-amber-100 rounded-lg px-4 py-2.5 text-sm text-amber-800">
                {form.numeroParcelas}x de <strong>R$ {valorParcela}</strong>
              </div>
            )}
            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 mb-1">Comprovante (PDF)</label>
              <input type="file" accept=".pdf" onChange={handleComprovante}
                className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
            </div>
          </Secao>

          {/* ── PRÉVIA ── */}
          <div className="bg-slate-900 rounded-2xl p-6 text-white">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">Prévia do Valor Total</h3>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex items-center gap-6 flex-wrap">
                <div className="text-center">
                  <div className="text-3xl font-extrabold">{previa.adultos}</div>
                  <div className="text-xs text-slate-400 mt-1 uppercase">Adultos</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-extrabold">{previa.criancas}</div>
                  <div className="text-xs text-slate-400 mt-1 uppercase">Crianças</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-extrabold">{previa.idosos}</div>
                  <div className="text-xs text-slate-400 mt-1 uppercase">Idosos</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400 uppercase tracking-wider">Valor Total</div>
                <div className="text-4xl font-extrabold text-amber-400">R$ {previa.valorTotal.toFixed(2)}</div>
              </div>
            </div>
          </div>

          {/* ── BOTÕES ── */}
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={carregando}
              className="gradient-btn text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 disabled:opacity-50">
              {carregando ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-save"></i>}
              {editandoId ? 'Atualizar Passeio' : 'Salvar Passeio'}
            </button>
            {editandoId && (
              <button type="button" onClick={limparFormulario}
                className="bg-slate-100 text-slate-700 px-6 py-3 rounded-xl font-semibold hover:bg-slate-200 transition-colors">
                Cancelar edição
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ══════════════════════ LISTAGEM ══════════════════════ */}
      <div className="glass-card rounded-2xl p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h2 className="text-xl font-bold text-slate-800">
            <i className="fas fa-list mr-2 text-indigo-500"></i>
            Passeios Personalizados
          </h2>
          <div className="flex gap-2 flex-wrap">
            {ABAS_APROVACAO.map(({ id, rotulo }) => (
              <button key={id} onClick={() => setAba(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${aba === id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {rotulo}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <input type="text" placeholder="Buscar..." value={busca} onChange={(e) => setBusca(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
        </div>

        {roteirosPagina.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <i className="fas fa-inbox text-4xl mb-3 block"></i>
            Nenhum passeio personalizado encontrado.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-3 text-xs font-bold text-slate-400 uppercase">Passageiro</th>
                    <th className="px-3 py-3 text-xs font-bold text-slate-400 uppercase">Data/Hora</th>
                    <th className="px-3 py-3 text-xs font-bold text-slate-400 uppercase">Veículo</th>
                    <th className="px-3 py-3 text-xs font-bold text-slate-400 uppercase">Guia</th>
                    <th className="px-3 py-3 text-xs font-bold text-slate-400 uppercase">Status</th>
                    <th className="px-3 py-3 text-xs font-bold text-slate-400 uppercase">Aprovação</th>
                    <th className="px-3 py-3 text-xs font-bold text-slate-400 uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {roteirosPagina.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-3 py-3 text-sm font-medium text-slate-800">{r.passageiro?.nome || '—'}</td>
                      <td className="px-3 py-3 text-sm text-slate-600">{formatarDataHora(r.dataHora)}</td>
                      <td className="px-3 py-3 text-sm text-slate-600">{r.categoriaVeiculo?.nome || '—'}</td>
                      <td className="px-3 py-3 text-sm text-slate-600">{r.guia?.nome || '—'}</td>
                      <td className="px-3 py-3 text-sm">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          r.status === 'Planejado' ? 'bg-blue-100 text-blue-700' :
                          r.status === 'Em Andamento' ? 'bg-amber-100 text-amber-700' :
                          r.status === 'Finalizado' ? 'bg-emerald-100 text-emerald-700' :
                          'bg-slate-100 text-slate-600'
                        }`}>{r.status}</span>
                      </td>
                      <td className="px-3 py-3"><BadgeStatusAprovacao status={r.statusAprovacao} /></td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1">
                          <button onClick={() => handleGerarDocumentoDaListagem(r)} title="Imprimir"
                            className="p-1.5 text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors">
                            <i className="fas fa-print text-xs"></i>
                          </button>
                          <button onClick={() => handleEditar(r)} title="Editar"
                            className="p-1.5 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors">
                            <i className="fas fa-edit text-xs"></i>
                          </button>
                          {r.statusAprovacao === 'Pendente' && (
                            <>
                              <button onClick={() => handleAprovar(r.id)} title="Aprovar"
                                className="p-1.5 text-emerald-500 hover:bg-emerald-50 rounded-lg transition-colors">
                                <i className="fas fa-check text-xs"></i>
                              </button>
                              <button onClick={() => setModalNegacao({ visivel: true, id: r.id })} title="Negar"
                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                                <i className="fas fa-times text-xs"></i>
                              </button>
                            </>
                          )}
                          <button onClick={() => { if (confirm('Excluir este passeio?')) handleExcluir(r.id); }} title="Excluir"
                            className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg transition-colors">
                            <i className="fas fa-trash-alt text-xs"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginação */}
            {totalPaginas > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <button onClick={() => setPagina((p) => Math.max(1, p - 1))} disabled={paginaAtual === 1}
                  className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors">
                  <i className="fas fa-chevron-left"></i>
                </button>
                <span className="text-sm text-slate-500 px-3">{paginaAtual} de {totalPaginas}</span>
                <button onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))} disabled={paginaAtual === totalPaginas}
                  className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors">
                  <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
