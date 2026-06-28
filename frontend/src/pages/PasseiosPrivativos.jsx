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
  itinerarioId: '',
  locaisEmbarque: '', localDesembarque: '', observacoesEmbarque: '',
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

export default function PasseiosPrivativos() {
  const [roteiros, setRoteiros] = useState([]);
  const [atracoesDisponiveis, setAtracoesDisponiveis] = useState([]);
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
  const [atracoesSelecionadas, setAtracoesSelecionadas] = useState([]);
  const [atracaoParaAdicionar, setAtracaoParaAdicionar] = useState('');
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
    carregarAtracoes();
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
      const lista = await listar('itinerarios');
      setRoteiros(Array.isArray(lista) ? lista : []);
    } catch (e) {
      setRoteiros([]);
      setErro(e.message || 'Erro ao carregar passeios privativos.');
    }
  }
  async function carregarAtracoes() { setAtracoesDisponiveis(await listar('passeios?tipo=privativo')); }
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

    // ✅ NOVO: ao preencher duração, auto-seleciona o valor/horário do guia mais próximo
    if (name === 'duracaoPasseio') {
      const duracao = parseFloat(value);
      if (!isNaN(duracao) && form.guiaId && valoresHorarioDoGuia.length > 0) {
        // Encontra correspondência exata ou horário mais próximo
        const exato = valoresHorarioDoGuia.find((v) => Number(v.horas) === duracao);
        if (exato) {
          setForm({ ...form, duracaoPasseio: value, guiaValorHorarioId: String(exato.id) });
        } else {
          const maisPróximo = valoresHorarioDoGuia.reduce((prev, curr) =>
            Math.abs(Number(curr.horas) - duracao) < Math.abs(Number(prev.horas) - duracao)
              ? curr : prev
          );
          setForm({ ...form, duracaoPasseio: value, guiaValorHorarioId: String(maisPróximo.id) });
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

  function handleAdicionarAtracao() {
    if (!atracaoParaAdicionar) return;
    const atracao = atracoesDisponiveis.find((a) => a.id === Number(atracaoParaAdicionar));
    if (!atracao) return;

    setAtracoesSelecionadas((prev) => [...prev, atracao]);
    setAtracaoParaAdicionar('');

    // ✅ CORRIGIDO: usa passeioItinerarioItens (relação com CadastroItinerario)
    const itensVinculados = atracao.passeioItinerarioItens || [];
    if (itensVinculados.length > 0) {
      setItinerariosSelecionados((prev) => {
        const idsExistentes = new Set(prev.map((x) => x.id));
        const novos = itensVinculados
          .filter((item) => item.itinerario && !idsExistentes.has(item.itinerario.id))
          .map((item) => ({
            ...item.itinerario,
            _origemPasseioId: atracao.id,
          }));
        return [...prev, ...novos];
      });
    }
  }

  function handleRemoverAtracao(indice) {
    const atracaoRemovida = atracoesSelecionadas[indice];
    setAtracoesSelecionadas((prev) => prev.filter((_, i) => i !== indice));

    if (atracaoRemovida) {
      setItinerariosSelecionados((prevIts) => {
        const atracoesMantidas = atracoesSelecionadas.filter((_, i) => i !== indice);
        const idsDeAtracoesMantidas = new Set(atracoesMantidas.map((a) => a.id));

        return prevIts.filter((it) => {
          if (!it._origemPasseioId) return true;
          if (it._origemPasseioId !== atracaoRemovida.id) return true;
          // ✅ CORRIGIDO: usa passeioItinerarioItens
          const atracaoAlternativa = atracoesMantidas.find((a) =>
            (a.passeioItinerarioItens || []).some(
              (item) => item.itinerario && item.itinerario.id === it.id
            )
          );
          return !!atracaoAlternativa;
        });
      });
    }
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


  // Totais de participantes (BR + EXT para cálculo)
  const totalAdultos = (Number(form.quantidadeAdultosBR) || 0) + (Number(form.quantidadeAdultosEXT) || 0);
  const totalCriancas = (Number(form.quantidadeCriancasBR) || 0) + (Number(form.quantidadeCriancasEXT) || 0);
  const totalIdosos = (Number(form.quantidadeIdososBR) || 0) + (Number(form.quantidadeIdososEXT) || 0);
  const totalPassageiros = totalAdultos + totalCriancas + totalIdosos;

  function calcularPrevia() {
    const componentesTarifa = tarifaSelecionada
      ? Number(tarifaSelecionada.valorWtt || 0) + Number(tarifaSelecionada.valorVendedor || 0) + Number(tarifaSelecionada.valorGerente || 0)
      : 0;
    const percImposto = impostoConfig?.valorImposto ? Number(impostoConfig.valorImposto) : 0;
    const percMaquina = impostoConfig?.valorMaquina ? Number(impostoConfig.valorMaquina) : 0;
    function aplicarPercentuais(sub) { return sub + (sub * percImposto) / 100 + (sub * percMaquina) / 100; }
    const somaAtracoesAdulto = atracoesSelecionadas.reduce((s, a) => s + Number(a.valorAdulto || 0), 0);
    const somaAtracoesCrianca = atracoesSelecionadas.reduce((s, a) => s + Number(a.valorCrianca || 0), 0);
    const somaAtracoesIdoso = atracoesSelecionadas.reduce((s, a) => s + Number(a.valorIdoso || 0), 0);
    const somaRestAdulto = restaurantesSelecionados.reduce((s, r) => s + Number(r.valorAdulto || 0), 0);
    const somaRestCrianca = restaurantesSelecionados.reduce((s, r) => s + Number(r.valorCrianca || 0), 0);
    const somaRestIdoso = restaurantesSelecionados.reduce((s, r) => s + Number(r.valorIdoso || 0), 0);
    const subtotalParcialAdulto = somaAtracoesAdulto + somaRestAdulto + componentesTarifa;
    const subtotalParcialCrianca = somaAtracoesCrianca + somaRestCrianca + componentesTarifa;
    const subtotalParcialIdoso = somaAtracoesIdoso + somaRestIdoso + componentesTarifa;
    const tA = aplicarPercentuais(subtotalParcialAdulto) * totalAdultos;
    const tC = aplicarPercentuais(subtotalParcialCrianca) * totalCriancas;
    const tI = aplicarPercentuais(subtotalParcialIdoso) * totalIdosos;
    const valorGuia = valorHorarioSelecionado ? Number(valorHorarioSelecionado.valor) : 0;
    const valorCategoriaVeiculo = categoriaSelecionada ? Number(categoriaSelecionada.valor || 0) : 0;
    return {
      subtotalParcialAdulto, subtotalParcialCrianca, subtotalParcialIdoso,
      adultos: totalAdultos, criancas: totalCriancas, idosos: totalIdosos,
      totalAdultos: tA, totalCriancas: tC, totalIdosos: tI,
      valorGuia, valorCategoriaVeiculo,
      valorTotal: tA + tC + tI + valorGuia + valorCategoriaVeiculo,
    };
  }

  const previa = calcularPrevia();
  const valorParcela = form.numeroParcelas && previa.valorTotal
    ? (previa.valorTotal / Number(form.numeroParcelas)).toFixed(2) : null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (atracoesSelecionadas.length === 0) { setErro('Selecione ao menos uma atração para o passeio.'); return; }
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
        passeioIds: atracoesSelecionadas.map((a) => a.id),
        restauranteIds: restaurantesSelecionados.map((r) => r.id),
        itinerarioIds: itinerariosSelecionados.map((it) => it.id),
        guiaHorarioApresentacao: form.guiaHorarioApresentacao || null,
        locaisEmbarque: form.locaisEmbarque || null,
        localDesembarque: form.localDesembarque || null,
        observacoesEmbarque: form.observacoesEmbarque || null,
      };
      if (editandoId) { await atualizar('itinerarios', editandoId, dados); }
      else { await criar('itinerarios', dados); }
      const dadosDoc = {
        dataHora: form.dataHora,
        categoriaSelecionada,
        guiaSelecionado,
        valorHorarioSelecionado,
        operador: operadores.find((o) => o.id === Number(form.operadorId)) || null,
        atracoes: [...atracoesSelecionadas],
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
      atracoes: r.passeios?.map((p) => ({ id: p.passeioId, nome: p.nome, cidade: p.cidade, valorAdulto: p.valorAdulto, valorCrianca: p.valorCrianca, valorIdoso: p.valorIdoso })) || [],
      restaurantes: r.restaurantes || [],
      itinerarios: r.itinerariosDoPasseio || [],
      locaisEmbarque: r.locaisEmbarque || '',
      localDesembarque: r.localDesembarque || '',
      observacoesEmbarque: r.observacoesEmbarque || '',
      passageiro: r.passageiro || null,
      formaPagamento: r.formaPagamento, modalidadePagamento: r.modalidadePagamento,
      numeroParcelas: r.numeroParcelas, valorParcela: r.valorParcela,
      previa: {
        adultos: r.quantidadeAdultos || 0, criancas: r.quantidadeCriancas || 0, idosos: r.quantidadeIdosos || 0,
        totalAdultos: r.totalAdultos || 0, totalCriancas: r.totalCriancas || 0, totalIdosos: r.totalIdosos || 0,
        valorGuia: r.valorGuia || 0, valorCategoriaVeiculo: r.valorCategoriaVeiculo || 0, valorTotal: r.valorTotal || 0,
      },
    };
    if (isPagamentoPreenchido(dados)) { setModalEscolhaImpressao({ visivel: true, dados, id: r.id }); }
    else { abrirDocumentoPasseio(dados, 'privativo', r.id, 'orcamento'); }
  }

  async function handleAprovar(id) { await atualizar('itinerarios', id, { statusAprovacao: 'Aprovado' }); carregarRoteiros(); }
  async function handleNegar() {
    if (!motivoNegacao) { alert('Selecione o motivo da negação.'); return; }
    await atualizar('itinerarios', modalNegacao.id, { statusAprovacao: 'Negado', motivoNegacao });
    setModalNegacao({ visivel: false, id: null }); setMotivoNegacao(''); carregarRoteiros();
  }

  function formatarParaInputTime(valor) {
    if (!valor) return '';
    // Se já estiver no formato HH:MM, retorna direto
    if (/^\d{2}:\d{2}$/.test(valor)) return valor;
    // Caso venha como ISO string do banco
    const date = new Date(valor);
    if (isNaN(date.getTime())) return '';
    return date.toISOString().substring(11, 16); // "HH:MM"
  }

  function handleEditar(r) {
    const guiaDoRoteiro = guias.find((g) => g.id === r.guiaId);
    const valorHorario = guiaDoRoteiro?.valoresHorario?.find((v) => v.id === r.guiaValorHorarioId);

    // Decompõe quantidades consolidadas nas 6 colunas de participantes (BR/EXT preservado se não existir separação)
    setForm({
      descricao: r.descricao || '',
      dataHora: r.dataHora ? r.dataHora.substring(0, 16) : '',
      status: r.status || 'Planejado',
      observacoes: r.observacoes || '',
      categoriaVeiculoId: r.categoriaVeiculoId ?? '',
      guiaId: r.guiaId ?? '',
      guiaValorHorarioId: r.guiaValorHorarioId ?? '',
      duracaoPasseio: valorHorario ? String(valorHorario.horas) : '', // ✅ Adicionado
      guiaHorarioApresentacao: formatarParaInputTime(r.guiaHorarioApresentacao),
      tarifaId: r.tarifaId ?? '',
      temporada: '',
      // Ao editar mantemos todos no campo BR por compatibilidade
      quantidadeAdultosBR: r.quantidadeAdultos ?? '',
      quantidadeCriancasBR: r.quantidadeCriancas ?? '',
      quantidadeIdososBR: r.quantidadeIdosos ?? '',
      quantidadeAdultosEXT: '',
      quantidadeCriancasEXT: '',
      quantidadeIdososEXT: '',
      passageiroId: r.passageiro?.id ?? '',
      operadorId: r.operadorId ?? '',
      itinerarioId: r.itinerarioId ?? '',
      locaisEmbarque: r.locaisEmbarque ?? '',
      localDesembarque: r.localDesembarque ?? '',
      observacoesEmbarque: r.observacoesEmbarque ?? '',
      formaPagamento: r.formaPagamento || '',
      modalidadePagamento: r.modalidadePagamento || '',
      dataPagamento: r.dataPagamento ? r.dataPagamento.substring(0, 10) : '',
      numeroParcelas: r.numeroParcelas ?? '',
      comprovantePagamento: r.comprovantePagamento || '',
    });
    setAtracoesSelecionadas(r.passeios?.map((p) => ({ id: p.passeioId, nome: p.nome, cidade: p.cidade, valorAdulto: p.valorAdulto, valorCrianca: p.valorCrianca, valorIdoso: p.valorIdoso })) || []);
    setRestaurantesSelecionados(r.restaurantes || []);
    setItinerariosSelecionados(r.itinerariosDoPasseio || []);
    setEditandoId(r.id);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  async function handleExcluir(id) { await excluir('itinerarios', id); carregarRoteiros(); }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setAtracoesSelecionadas([]); setAtracaoParaAdicionar('');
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
              <button onClick={() => { abrirDocumentoPasseio(modalEscolhaImpressao.dados, 'privativo', modalEscolhaImpressao.id, 'orcamento'); setModalEscolhaImpressao({ visivel: false, dados: null, id: null }); }} className="bg-amber-500 hover:bg-amber-600 text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors">Orçamento</button>
              <button onClick={() => { abrirDocumentoPasseio(modalEscolhaImpressao.dados, 'privativo', modalEscolhaImpressao.id, 'voucher'); setModalEscolhaImpressao({ visivel: false, dados: null, id: null }); }} className="gradient-btn text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2">Voucher</button>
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
              <button onClick={() => { abrirDocumentoPasseio(modalDocumento.dados, 'privativo', modalDocumento.id); setModalDocumento({ visivel: false, dados: null, id: null }); }} className="gradient-btn text-white flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-2"><i className="fas fa-print"></i> Sim, imprimir</button>
              <button onClick={() => setModalDocumento({ visivel: false, dados: null, id: null })} className="bg-slate-100 text-slate-700 flex-1 py-3 rounded-xl font-semibold hover:bg-slate-200 transition-colors">Não, obrigado</button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════ FORMULÁRIO ══════════════════════ */}
      <div ref={formRef} className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <ReservaModuloHeader
          icone="fa-route"
          titulo="Passeios Privativos"
          subtitulo="Venda comercial de roteiros privativos"
        />
        <p className="text-xs text-slate-400 mt-4 mb-6">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <ReservaErroBanner erro={erro} />

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">

          {/* ── SEÇÃO 1 — Informações Gerais da Reserva ── */}
          <Secao numero="1" titulo="Informações Gerais da Reserva" icone="fa-clipboard-list" cor="indigo">

            {/* Dados do Cliente */}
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

            {/* Dados da Operação */}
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

            {/* Veículo */}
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

            {/* Guia */}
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

                {/* ✅ NOVO: Duração total do passeio — dispara auto-seleção do valor/horário */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Duração total do passeio (h)
                  </label>
                  <input
                    name="duracaoPasseio"
                    type="number"
                    min="0"
                    step="0.5"
                    value={form.duracaoPasseio}
                    onChange={handleChange}
                    disabled={!form.guiaId}
                    placeholder={form.guiaId ? 'Ex: 4' : 'Escolha um guia primeiro'}
                    className={`w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all disabled:opacity-50 ${INPUT}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Valor/horário do guia</label>
                  <select
                    name="guiaValorHorarioId"
                    value={form.guiaValorHorarioId}
                    onChange={handleChange}
                    disabled={!form.guiaId}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all disabled:opacity-50"
                  >
                    <option value="">{form.guiaId ? 'Selecione' : 'Escolha um guia primeiro'}</option>
                    {valoresHorarioDoGuia.map((v) => (
                      <option key={v.id} value={v.id}>{v.horas}h — R$ {v.valor}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Horário de apresentação</label>
                  <input
                    name="guiaHorarioApresentacao"
                    type="time"
                    value={form.guiaHorarioApresentacao}
                    onChange={handleChange}
                    className={INPUT}
                  />
                </div>
              </div>
            </div>

            {/* Participantes */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Participantes</p>

              {/* Brasileiros */}
              <p className="text-xs font-semibold text-slate-500 mb-2">Brasileiros</p>
              <div className="grid grid-cols-3 gap-4 mb-4">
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

              {/* Estrangeiros */}
              <p className="text-xs font-semibold text-slate-500 mb-2">Estrangeiros</p>
              <div className="grid grid-cols-3 gap-4 mb-4">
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

              {/* Total */}
              <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3">
                <i className="fas fa-users text-indigo-400"></i>
                <span className="text-sm text-slate-600">Total de passageiros:</span>
                <span className="text-sm font-bold text-indigo-700">{totalPassageiros} pax</span>
                <span className="text-xs text-slate-400 ml-1">({totalAdultos} adultos · {totalCriancas} crianças · {totalIdosos} idosos)</span>
              </div>
            </div>
          </Secao>

          {/* ── SEÇÃO 3 — Produto Turístico ── */}
          <Secao numero="3" titulo="Produto Turístico" icone="fa-map-marked-alt" cor="emerald">

            {/* Passeio Contratado — tabela passeios (com valores) */}
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Passeio Contratado <span className="text-rose-500">*</span>
              </p>
              <div className="flex gap-3">
                <select value={atracaoParaAdicionar} onChange={(e) => setAtracaoParaAdicionar(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione um produto turístico</option>
                  {atracoesDisponiveis.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
                </select>
                <button type="button" onClick={handleAdicionarAtracao}
                  className="gradient-btn text-white px-5 rounded-lg font-semibold flex items-center gap-2 whitespace-nowrap">
                  <i className="fas fa-plus"></i> Adicionar
                </button>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 mb-1">Descrição complementar</label>
                <textarea name="descricao" rows="2" value={form.descricao} onChange={handleChange}
                  placeholder="Detalhes adicionais do roteiro contratado..."
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
              </div>

              {/* Produtos turísticos selecionados (com valores para cálculo) */}
              {atracoesSelecionadas.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden mt-3">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50 border-b">
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">#</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Produto / Roteiro</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Adulto</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Criança</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Idoso</th>
                        <th className="px-4 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {atracoesSelecionadas.map((a, i) => (
                        <tr key={`${a.id}-${i}`} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-2 text-slate-400 text-xs font-mono">{i + 1}</td>
                          <td className="px-4 py-2 text-slate-700 font-medium">{a.nome}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {Number(a.valorAdulto || 0).toFixed(2)}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {Number(a.valorCrianca || 0).toFixed(2)}</td>
                          <td className="px-4 py-2 text-slate-600 text-sm">R$ {Number(a.valorIdoso || 0).toFixed(2)}</td>
                          <td className="px-4 py-2 text-right">
                            <button type="button" onClick={() => handleRemoverAtracao(i)}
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

            {/* Locais Visitados — cadastro_itinerarios (apenas nome, sem valores) */}
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Locais Visitados — Itinerário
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
              {itinerariosSelecionados.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50 border-b">
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">#</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Local / Ponto do Itinerário</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Classificação</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Origem</th>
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
                          <td className="px-4 py-2">
                            {it._origemPasseioId ? (
                              <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1 w-fit">
                                <i className="fas fa-magic text-[10px]"></i> automático
                              </span>
                            ) : (
                              <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full w-fit">manual</span>
                            )}
                          </td>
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
          </Secao>

          {/* ── SEÇÃO 4 — Embarque e Desembarque ── */}
          <Secao numero="4" titulo="Embarque e Desembarque" icone="fa-map-pin" cor="amber">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Local de Embarque</label>
                <select name="locaisEmbarque" value={form.locaisEmbarque} onChange={handleChange} className={INPUT}>
                  <option value="">Selecione o local de embarque</option>
                  <option value="Leblon">Leblon</option>
                  <option value="Ipanema">Ipanema</option>
                  <option value="Copacabana">Copacabana</option>
                  <option value="Centro do Rio de Janeiro">Centro do Rio de Janeiro</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Local de Desembarque</label>
                <select name="localDesembarque" value={form.localDesembarque} onChange={handleChange} className={INPUT}>
                  <option value="">Selecione o local de desembarque</option>
                  <option value="Leblon">Leblon</option>
                  <option value="Ipanema">Ipanema</option>
                  <option value="Copacabana">Copacabana</option>
                  <option value="Centro do Rio de Janeiro">Centro do Rio de Janeiro</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
              <textarea name="observacoesEmbarque" rows="3" value={form.observacoesEmbarque} onChange={handleChange}
                placeholder="Ex: Clientes hospedados fora das regiões atendidas deverão ser direcionados para o ponto de encontro mais próximo..."
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
            </div>
          </Secao>

          {/* ── SEÇÃO 5 — Resumo da Reserva ── */}
          <Secao numero="5" titulo="Resumo da Reserva" icone="fa-file-invoice" cor="sky" defaultOpen={false}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { label: 'Cliente', valor: passageiroSelecionado?.nome || (modoCliente === 'novo' && novoCliente.nome ? novoCliente.nome : '—') },
                { label: 'Data do passeio', valor: form.dataHora ? new Date(form.dataHora).toLocaleString('pt-BR') : '—' },
                { label: 'Produto Turístico', valor: atracoesSelecionadas.length > 0 ? atracoesSelecionadas.map((a) => a.nome).join(', ') : (form.descricao || '—') },
                { label: 'Quantidade de Passageiros', valor: totalPassageiros > 0 ? `${totalPassageiros} pax (${totalAdultos} adultos, ${totalCriancas} crianças, ${totalIdosos} idosos)` : '—' },
                { label: 'Categoria de Veículo', valor: categoriaSelecionada?.nome || '—' },
                { label: 'Guia', valor: guiaSelecionado?.nome || '—' },
                { label: 'Valor Total Previsto', valor: previa.valorTotal > 0 ? `R$ ${previa.valorTotal.toFixed(2)}` : '—', destaque: true },
                { label: 'Status', valor: form.status || '—' },
                { label: 'Observações', valor: form.observacoes || '—' },
              ].map((item) => (
                <div key={item.label} className={`p-3 rounded-xl border ${item.destaque ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-slate-200'}`}>
                  <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${item.destaque ? 'text-indigo-500' : 'text-slate-400'}`}>{item.label}</p>
                  <p className={`text-sm font-semibold ${item.destaque ? 'text-indigo-700 text-base' : 'text-slate-700'}`}>{item.valor}</p>
                </div>
              ))}
            </div>

            {/* Prévia de custo detalhada */}
            <div className="mt-2 border border-slate-200 rounded-xl overflow-x-auto">
              <div className="px-4 py-3 bg-slate-50 border-b">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Prévia de Custo Detalhada</p>
              </div>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b">
                    <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Item</th>
                    <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Adulto</th>
                    <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Criança</th>
                    <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Idoso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {atracoesSelecionadas.length > 0 && (<>
                    <tr className="bg-indigo-50"><td colSpan={4} className="px-4 py-1.5 text-xs font-bold text-indigo-500 uppercase">Atrações</td></tr>
                    {atracoesSelecionadas.map((a, i) => (
                      <tr key={`a-${a.id}-${i}`}>
                        <td className="px-4 py-2 text-slate-700 text-sm">{a.nome}</td>
                        <td className="px-4 py-2 text-slate-600 text-sm">R$ {Number(a.valorAdulto || 0).toFixed(2)}</td>
                        <td className="px-4 py-2 text-slate-600 text-sm">R$ {Number(a.valorCrianca || 0).toFixed(2)}</td>
                        <td className="px-4 py-2 text-slate-600 text-sm">R$ {Number(a.valorIdoso || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </>)}
                  {restaurantesSelecionados.length > 0 && (<>
                    <tr className="bg-emerald-50"><td colSpan={4} className="px-4 py-1.5 text-xs font-bold text-emerald-600 uppercase">Restaurantes / Alimentação</td></tr>
                    {restaurantesSelecionados.map((r, i) => (
                      <tr key={`r-${r.id}-${i}`}>
                        <td className="px-4 py-2 text-slate-700 text-sm">{r.nome}</td>
                        <td className="px-4 py-2 text-slate-600 text-sm">R$ {Number(r.valorAdulto || 0).toFixed(2)}</td>
                        <td className="px-4 py-2 text-slate-600 text-sm">R$ {Number(r.valorCrianca || 0).toFixed(2)}</td>
                        <td className="px-4 py-2 text-slate-600 text-sm">R$ {Number(r.valorIdoso || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </>)}
                  {tarifaSelecionada && (<>
                    <tr className="bg-amber-50"><td colSpan={4} className="px-4 py-1.5 text-xs font-bold text-amber-600 uppercase">Tarifário</td></tr>
                    <tr>
                      <td className="px-4 py-2 text-slate-700 text-sm">{tarifaSelecionada.nomeTarifa}</td>
                      <td colSpan={3} className="px-4 py-2 text-slate-500 text-xs">
                        WTT: R$ {Number(tarifaSelecionada.valorWtt || 0).toFixed(2)} | Vendedor: R$ {Number(tarifaSelecionada.valorVendedor || 0).toFixed(2)} | Gerente: R$ {Number(tarifaSelecionada.valorGerente || 0).toFixed(2)}
                      </td>
                    </tr>
                  </>)}
                  <tr className="bg-slate-100"><td colSpan={4} className="px-4 py-1.5 text-xs font-bold text-slate-500 uppercase">Subtotais por faixa (sem impostos)</td></tr>
                  <tr>
                    <td className="px-4 py-2 text-slate-600 text-sm">Subtotal parcial por pessoa</td>
                    <td className="px-4 py-2 text-slate-600 text-sm">R$ {previa.subtotalParcialAdulto.toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600 text-sm">R$ {previa.subtotalParcialCrianca.toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600 text-sm">R$ {previa.subtotalParcialIdoso.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-slate-600 text-sm">Qtd. × (subtotal + impostos)</td>
                    <td className="px-4 py-2 text-slate-600 text-sm">{previa.adultos}× = R$ {previa.totalAdultos.toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600 text-sm">{previa.criancas}× = R$ {previa.totalCriancas.toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600 text-sm">{previa.idosos}× = R$ {previa.totalIdosos.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-slate-600 text-sm">Guia {valorHorarioSelecionado ? `(${valorHorarioSelecionado.horas}h)` : ''}</td>
                    <td colSpan={3} className="px-4 py-2 text-slate-600 text-sm">R$ {previa.valorGuia.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-slate-600 text-sm">Categoria de veículo</td>
                    <td colSpan={3} className="px-4 py-2 text-slate-600 text-sm">R$ {previa.valorCategoriaVeiculo.toFixed(2)}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t-2 border-indigo-200">
                    <td className="px-4 py-3 font-bold text-slate-700">Valor total final</td>
                    <td colSpan={3} className="px-4 py-3 font-bold text-indigo-600 text-lg">R$ {previa.valorTotal.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Secao>

          {/* ── SEÇÃO 6 — Proposta Comercial / Pagamento ── */}
          <Secao numero="6" titulo="Proposta Comercial e Pagamento" icone="fa-file-contract" cor="rose" defaultOpen={false}>
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex gap-3 items-start">
              <i className="fas fa-info-circle text-amber-500 mt-0.5 flex-shrink-0"></i>
              <p className="text-sm text-amber-700">
                A <strong>Proposta Comercial (Orçamento)</strong> estará disponível após salvar a reserva, através do botão <strong>Imprimir</strong> na listagem.
                O <strong>Voucher</strong> é gerado automaticamente ao cadastrar as informações de pagamento abaixo.
              </p>
            </div>

            {editandoId ? (
              <div className="space-y-4">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Informações de Pagamento</p>
                {!pagamentoPreenchidoAtual && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-1 rounded-full">
                    <i className="fas fa-clock"></i> Pendente — disponível apenas como orçamento
                  </span>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Comprovante de pagamento (PDF)</label>
                  <input type="file" accept="application/pdf" onChange={handleComprovante}
                    className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition-all" />
                  {form.comprovantePagamento && (
                    <p className="text-xs text-emerald-600 mt-1"><i className="fas fa-check-circle mr-1"></i>Comprovante carregado</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 italic">
                <i className="fas fa-lock mr-2 text-slate-400"></i>
                As informações de pagamento estarão disponíveis após o primeiro salvamento da reserva.
              </p>
            )}
          </Secao>

          {/* ── Botões de ação ── */}
          <div className="pt-2 flex gap-3 flex-wrap items-center">
            <button type="submit" disabled={carregando}
              className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold text-base flex items-center gap-2 disabled:opacity-70">
              <i className="fas fa-save"></i>
              {carregando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Cadastrar passeio'}
            </button>
            {editandoId && (
              <button type="button"
                onClick={() => { const r = roteiros.find((x) => x.id === editandoId); if (r) handleGerarDocumentoDaListagem(r); }}
                className="bg-slate-100 text-slate-700 px-8 py-3 rounded-xl font-semibold text-base flex items-center gap-2 hover:bg-slate-200 transition-colors">
                <i className="fas fa-print"></i>
                {pagamentoPreenchidoAtual ? 'Imprimir Voucher' : 'Imprimir Orçamento'}
              </button>
            )}
            {editandoId && (
              <button type="button" onClick={limparFormulario}
                className="bg-slate-100 text-slate-700 px-6 py-3 rounded-xl font-semibold text-base hover:bg-slate-200 transition-colors">
                <i className="fas fa-times mr-2"></i>Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ══════════════════════ LISTAGEM ══════════════════════ */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b bg-white space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Passeios privativos cadastrados</h3>
              <span className="badge-active inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                {roteirosFiltrados.length} {roteirosFiltrados.length === 1 ? 'Registro' : 'Registros'}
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
            <input type="text" placeholder="Buscar por código, cliente, guia ou categoria..." value={busca}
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
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Data/Hora</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Categoria veículo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Guia</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Pax</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Valor total</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roteirosPagina.length === 0 ? (
                <tr><td colSpan={9} className="px-6 py-8 text-center text-slate-400 text-sm">Nenhum registro encontrado.</td></tr>
              ) : roteirosPagina.map((r) => (
                <tr key={r.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4 font-mono font-semibold text-indigo-700">{r.codigo || '—'}</td>
                  <td className="px-6 py-4 font-medium text-slate-700">{r.passageiro?.nome || '—'}</td>
                  <td className="px-6 py-4 text-slate-600 whitespace-nowrap">{formatarDataHora(r.dataHora)}</td>
                  <td className="px-6 py-4 text-slate-600">{r.categoriaVeiculo?.nome || '—'}</td>
                  <td className="px-6 py-4 text-slate-600">{r.guia?.nome || '—'}</td>
                  <td className="px-6 py-4 text-slate-600 text-sm">
                    {((r.quantidadeAdultos || 0) + (r.quantidadeCriancas || 0) + (r.quantidadeIdosos || 0)) || '—'}
                  </td>
                  <td className="px-6 py-4 text-slate-600">R$ {r.valorTotal?.toFixed(2) || '0.00'}</td>
                  <td className="px-6 py-4"><BadgeStatusAprovacao status={r.statusAprovacao || 'Pendente'} /></td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleGerarDocumentoDaListagem(r)}
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        title={isPagamentoPreenchido(r) ? 'Imprimir Voucher' : 'Imprimir Orçamento'}>
                        <i className="fas fa-print"></i>
                      </button>
                      {r.statusAprovacao !== 'Aprovado' && (
                        <button onClick={() => handleAprovar(r.id)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Aprovar">
                          <i className="fas fa-check"></i>
                        </button>
                      )}
                      {r.statusAprovacao !== 'Negado' && (
                        <button onClick={() => setModalNegacao({ visivel: true, id: r.id })}
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Negar">
                          <i className="fas fa-ban"></i>
                        </button>
                      )}
                      <button onClick={() => handleEditar(r)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Editar">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button onClick={() => handleExcluir(r.id)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Excluir">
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