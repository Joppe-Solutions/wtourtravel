import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { listar, criar, atualizar, excluir, patchComId, buscarMotoristasDisponiveis } from '../../api';
import {
  ABAS_RESERVA,
  ENDERECO_VAZIO,
  FORM_TRANSFER_VAZIO,
  INPUT,
  ITENS_POR_PAGINA,
  NOVO_CLIENTE_VAZIO,
  ORIGENS_RESERVA,
  RECURSO_TRANSFER,
} from '../../components/reservas/constants';
import ComboboxPassageiro from '../../components/reservas/ComboboxPassageiro';
import ReservaModuloHeader from '../../components/reservas/ReservaModuloHeader';
import SecaoPagamentoReserva from '../../components/reservas/SecaoPagamentoReserva';
import SecaoPrecificacaoTransfer from '../../components/reservas/SecaoPrecificacaoTransfer';
import SeletorCliente from '../../components/reservas/SeletorCliente';
import TransferFormExtrasCatalogo from '../../components/reservas/TransferFormExtrasCatalogo';
import TransferTabelaReservas from '../../components/reservas/TransferTabelaReservas';
import BulkActionBar from '../../components/reservas/BulkActionBar';
import ModalConfirmacaoTransfer from '../../components/reservas/ModalConfirmacaoTransfer';
import ModalNoShowTransfer from '../../components/reservas/ModalNoShowTransfer';
import ModalDetalhesTransfer from '../../components/reservas/ModalDetalhesTransfer';
import { centavosParaReais, reservaNaAba } from '../../components/reservas/utils';
import { isPagamentoPreenchido } from '../../utils/voucherTemplate';
import { abrirDocumentoTransfer, montarDadosDocumentoTransfer } from '../../utils/voucherTransferTemplate';
import { useEmpresaBranding } from '../../EmpresaBrandingContext';
import {
  calcularPreviaTransfer,
  sugerirCamposPrecificacao,
  aplicarTarifaAoForm,
} from './calcularPreviaTransfer';
import TransferFormItinerario, { TransferFormExtras } from './TransferFormItinerario';
import {
  TIPOS_TRANSFER,
  VALORES_TIPOS_TRANSFER,
  aplicarMudancaTipoServico,
  getConfigTipoTransfer,
  getPrecificacoesPermitidas,
} from './transferTypesConfig';
import { montarPayloadTransfer, montarPontosMapa, reservaTransferParaForm, garantirCoordsForm } from './transfersUtils';
import { textoBuscaReserva, getReservaTransferSummary } from './transferTableUtils';
import {
  acaoKeyParaStatus,
  filtrarTransfersParaAcao,
  getAcoesBulk,
  transferPodeEditar,
} from './transferStatusActions';

const GRUPOS_TIPOS_TRANSFER = [...new Set(TIPOS_TRANSFER.map((t) => t.grupo))];

function splitKmPorSegmentos(segmentos = []) {
  let kmIda = 0;
  let kmVolta = 0;
  segmentos.forEach((seg) => {
    const km = Number(seg.km) || 0;
    if (seg.perna === 'volta') {
      kmVolta += km;
    } else if (seg.perna === 'ida') {
      kmIda += km;
    } else if (String(seg.de).includes('Volta') || String(seg.para).includes('Volta')) {
      kmVolta += km;
    } else {
      kmIda += km;
    }
  });
  return {
    kmIda: kmIda > 0 ? Math.round(kmIda * 10) / 10 : null,
    kmVolta: kmVolta > 0 ? Math.round(kmVolta * 10) / 10 : null,
  };
}

export default function Transfers() {
  const { branding } = useEmpresaBranding();
  const [reservas, setReservas] = useState([]);
  const [passageiros, setPassageiros] = useState([]);
  const [motoristas, setMotoristas] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [tarifas, setTarifas] = useState([]);
  const [extrasCatalogo, setExtrasCatalogo] = useState([]);
  const [extrasErro, setExtrasErro] = useState('');
  const [funcionarios, setFuncionarios] = useState([]);
  const [parceiros, setParceiros] = useState([]);

  const [aba, setAba] = useState('todas');
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [form, setForm] = useState(FORM_TRANSFER_VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const formRef = useRef(null);

  const [modalAtribuicao, setModalAtribuicao] = useState({ visivel: false, reservas: [] });
  const [modalEscolhaImpressao, setModalEscolhaImpressao] = useState({ visivel: false, reserva: null });
  const [modalDetalhes, setModalDetalhes] = useState({ visivel: false, reserva: null });
  const [modalConfirmacao, setModalConfirmacao] = useState({ visivel: false, acaoKey: null, transfers: [] });
  const [modalNoShow, setModalNoShow] = useState({ visivel: false, transfers: [] });
  const [selectedIds, setSelectedIds] = useState([]);
  const [processandoAcao, setProcessandoAcao] = useState(false);
  const [atribMotorista, setAtribMotorista] = useState('');
  const [atribVeiculo, setAtribVeiculo] = useState('');
  const [atribAgendar, setAtribAgendar] = useState(true);
  const [motoristasDisponiveisMap, setMotoristasDisponiveisMap] = useState({});
  const [carregandoDisponiveis, setCarregandoDisponiveis] = useState(false);
  const [atribHorarioRef, setAtribHorarioRef] = useState(null);
  const [modoCliente, setModoCliente] = useState('existente');
  const [novoCliente, setNovoCliente] = useState(NOVO_CLIENTE_VAZIO);
  const [impostoConfig, setImpostoConfig] = useState(null);

  useEffect(() => { carregarDados(); }, []);

  useEffect(() => {
    if (!modalAtribuicao.visivel) {
      setMotoristasDisponiveisMap({});
      setAtribHorarioRef(null);
      return;
    }

    const reserva = modalAtribuicao.reservas[0];
    if (!reserva) return;

    const { scheduledAt } = getReservaTransferSummary(reserva);
    if (!scheduledAt) {
      setMotoristasDisponiveisMap({});
      setAtribHorarioRef(null);
      return;
    }

    const pickup = new Date(scheduledAt);
    if (Number.isNaN(pickup.getTime())) return;

    const data = `${pickup.getFullYear()}-${String(pickup.getMonth() + 1).padStart(2, '0')}-${String(pickup.getDate()).padStart(2, '0')}`;
    const hora = `${String(pickup.getHours()).padStart(2, '0')}:${String(pickup.getMinutes()).padStart(2, '0')}`;
    setAtribHorarioRef({ data, hora, label: pickup.toLocaleString('pt-BR') });

    let ativo = true;
    setCarregandoDisponiveis(true);
    buscarMotoristasDisponiveis({ data, hora, reservaId: reserva.id })
      .then((lista) => {
        if (!ativo) return;
        const map = {};
        lista.forEach((item) => { map[item.motoristaId] = item; });
        setMotoristasDisponiveisMap(map);
      })
      .catch(() => {
        if (ativo) setMotoristasDisponiveisMap({});
      })
      .finally(() => {
        if (ativo) setCarregandoDisponiveis(false);
      });

    return () => { ativo = false; };
  }, [modalAtribuicao]);

  async function carregarExtrasCatalogo() {
    try {
      const items = await listar('extras');
      const ativos = items.filter((e) => e.ativo !== false);
      const unicos = ativos.filter((e, i, arr) => arr.findIndex((x) => x.nome === e.nome) === i);
      setExtrasCatalogo(unicos);
      setExtrasErro('');
      return unicos;
    } catch (e) {
      setExtrasCatalogo([]);
      setExtrasErro(e.message || 'Erro ao carregar extras');
      return [];
    }
  }

  async function carregarDados() {
    const [lista, pas, mot, vei, cat, imp, tar, ext, func, parc] = await Promise.all([
      listar(RECURSO_TRANSFER),
      listar('passageiros'),
      listar('motoristas'),
      listar('veiculos'),
      listar('categorias-veiculo'),
      listar('impostos').catch(() => null),
      listar('tarifas').catch(() => []),
      carregarExtrasCatalogo(),
      listar('funcionarios').catch(() => []),
      listar('parceiros').catch(() => []),
    ]);
    setReservas(lista.filter((r) => VALORES_TIPOS_TRANSFER.includes(r.tipoServico)));
    setPassageiros(pas);
    setMotoristas(mot);
    setVeiculos(vei);
    setCategorias(cat);
    setImpostoConfig(imp);
    setTarifas(tar.filter((t) => (t.tipoTarifa || 'Passeio') === 'Transfer'));
    setFuncionarios(func);
    setParceiros(parc.filter((p) => p.ativo !== false));
  }

  function limparFormulario() {
    setForm(FORM_TRANSFER_VAZIO);
    setEditandoId(null);
    setErro('');
    setModoCliente('existente');
    setNovoCliente(NOVO_CLIENTE_VAZIO);
  }

  function handleEditar(reserva) {
    if (!transferPodeEditar(reserva)) {
      alert('Esta reserva não pode ser editada.');
      return;
    }
    setForm(reservaTransferParaForm(reserva, { parceiros }));
    setEditandoId(reserva.id);
    setModoCliente('existente');
    setNovoCliente(NOVO_CLIENTE_VAZIO);
    setErro('');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const tarifaSelecionada = useMemo(
    () => tarifas.find((t) => t.id === Number(form.tarifaId)),
    [tarifas, form.tarifaId],
  );

  const categoriaSelecionada = useMemo(
    () => categorias.find((c) => c.id === Number(form.categoriaVeiculoId)),
    [categorias, form.categoriaVeiculoId],
  );

  const veiculoSelecionado = useMemo(
    () => veiculos.find((v) => v.id === Number(form.veiculoId)),
    [veiculos, form.veiculoId],
  );

  const previa = useMemo(
    () => calcularPreviaTransfer(form, categoriaSelecionada, impostoConfig, { extrasCatalogo, tarifa: tarifaSelecionada }),
    [form, categoriaSelecionada, impostoConfig, extrasCatalogo, tarifaSelecionada],
  );

  function handleChange(campo, valor) {
    if (campo === 'aplicarCalculado') {
      setForm((atual) => ({
        ...atual,
        valorReais: previa.valorTotal > 0 ? previa.valorTotal.toFixed(2) : '',
        valorManual: false,
      }));
      return;
    }
    if (campo === 'tipoServico') {
      handleTipoServicoChange(valor);
      return;
    }
    if (campo === 'tarifaId') {
      setForm((atual) => {
        const tarifa = tarifas.find((t) => t.id === Number(valor));
        if (!tarifa) return { ...atual, tarifaId: valor, valorManual: false };
        return aplicarTarifaAoForm({ ...atual, tarifaId: valor }, tarifa, categoriaSelecionada);
      });
      setErro('');
      return;
    }
    if (campo === 'tipoPrecificacao') {
      setForm((atual) => {
        const sugeridos = sugerirCamposPrecificacao(valor, categoriaSelecionada, {
          valorBase: atual.valorBase,
          valorUnitario: atual.valorUnitario,
        }, tarifaSelecionada);
        return {
          ...atual,
          tipoPrecificacao: sugeridos.tipoPrecificacao || valor,
          ...sugeridos,
          valorManual: false,
          ...(valor === 'per_hour' && !atual.horasEstimadas ? { horasEstimadas: '1' } : {}),
        };
      });
      setErro('');
      return;
    }
    if (campo === 'categoriaVeiculoId') {
      setForm((atual) => {
        const categoria = categorias.find((c) => c.id === Number(valor));
        const sugeridos = sugerirCamposPrecificacao(atual.tipoPrecificacao, categoria, {
          valorBase: atual.valorBase,
          valorUnitario: atual.valorUnitario,
        }, tarifaSelecionada);
        return { ...atual, categoriaVeiculoId: valor, ...sugeridos, valorManual: false };
      });
      setErro('');
      return;
    }
    if (campo === 'valorReais') {
      setForm((atual) => ({ ...atual, valorReais: valor, valorManual: true }));
      setErro('');
      return;
    }
    if (['valorBase', 'valorUnitario', 'horasEstimadas', 'kmEstimados', 'kmVoltaEstimados', 'valorVoltaReais'].includes(campo)) {
      setForm((atual) => ({ ...atual, [campo]: valor, valorManual: false }));
      setErro('');
      return;
    }
    setForm((atual) => ({ ...atual, [campo]: valor }));
    setErro('');
  }

  function handlePagamentoChange(campos) {
    setForm((atual) => ({ ...atual, ...campos }));
  }

  function handleComprovante(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setForm((f) => ({ ...f, comprovantePagamento: ev.target.result }));
    reader.readAsDataURL(file);
  }

  function handleTipoServicoChange(novoTipo) {
    setForm((atual) => {
      const next = aplicarMudancaTipoServico(atual, novoTipo);
      const permitidas = getPrecificacoesPermitidas(novoTipo);
      if (!permitidas.includes(next.tipoPrecificacao)) {
        next.tipoPrecificacao = permitidas[0];
        next.valorManual = false;
      }
      return next;
    });
    setErro('');
  }

  function handleExtraToggle(extraId, marcado) {
    setForm((atual) => {
      const lista = [...(atual.extrasSelecionados || [])];
      const idx = lista.findIndex((s) => Number(s.extraId) === Number(extraId));
      if (marcado && idx < 0) {
        lista.push({ extraId: String(extraId), quantidade: '1' });
      } else if (!marcado && idx >= 0) {
        lista.splice(idx, 1);
      }
      return { ...atual, extrasSelecionados: lista, valorManual: false };
    });
  }

  function handleExtraQuantidade(extraId, quantidade) {
    setForm((atual) => ({
      ...atual,
      extrasSelecionados: (atual.extrasSelecionados || []).map((s) => (
        Number(s.extraId) === Number(extraId) ? { ...s, quantidade } : s
      )),
      valorManual: false,
    }));
  }

  function handleRotaChange(grupo, campo, valor) {
    setForm((atual) => ({ ...atual, [grupo]: { ...atual[grupo], [campo]: valor } }));
    setErro('');
  }

  function handleRotaEndereco(grupo, dados) {
    setForm((atual) => ({ ...atual, [grupo]: { ...atual[grupo], ...dados } }));
    setErro('');
  }

  function adicionarParada() {
    if (form.paradas.length >= 5) return;
    setForm((atual) => ({ ...atual, paradas: [...atual.paradas, { ...ENDERECO_VAZIO }] }));
  }

  function removerParada(indice) {
    setForm((atual) => ({ ...atual, paradas: atual.paradas.filter((_, i) => i !== indice) }));
  }

  function handleParadaEndereco(indice, dados) {
    setForm((atual) => ({
      ...atual,
      paradas: atual.paradas.map((p, i) => (i === indice ? { ...p, ...dados } : p)),
    }));
  }

  const handleDistanciaCalculada = useCallback((kmTotal, segmentos) => {
    setForm((atual) => {
      const { kmIda, kmVolta } = splitKmPorSegmentos(segmentos);
      const novoIda = kmIda != null ? String(kmIda) : (kmTotal != null ? String(Number(kmTotal.toFixed(1))) : '');
      const novoVolta = kmVolta != null ? String(kmVolta) : '';
      if (atual.kmEstimados === novoIda && atual.kmVoltaEstimados === novoVolta) return atual;
      return { ...atual, kmEstimados: novoIda, kmVoltaEstimados: novoVolta, valorManual: false };
    });
  }, []);

  const pontosMapa = useMemo(
    () => montarPontosMapa(form),
    [
      form.pickup.endereco, form.pickup.lat, form.pickup.lon,
      form.dropoff.endereco, form.dropoff.lat, form.dropoff.lon,
      form.paradas.map((p) => `${p.endereco}|${p.lat}|${p.lon}`).join(';;'),
      form.returnPickup?.endereco, form.returnDropoff?.endereco, form.tipoServico,
    ],
  );

  const cfgServico = getConfigTipoTransfer(form.tipoServico);

  useEffect(() => {
    if (form.valorManual || previa.valorTotal <= 0) return;
    const calculado = previa.valorTotal.toFixed(2);
    setForm((atual) => (atual.valorReais === calculado ? atual : { ...atual, valorReais: calculado }));
  }, [previa.valorTotal, form.valorManual, form.tipoPrecificacao, form.valorBase, form.valorUnitario, form.kmEstimados, form.kmVoltaEstimados, form.extrasSelecionados]);

  const capacidadeExcedida = veiculoSelecionado?.capacidade
    && Number(form.passageiros) > veiculoSelecionado.capacidade;

  async function salvar(manterRascunho = false) {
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

      const formComCoords = await garantirCoordsForm({ ...form, passageiroId });
      const payload = montarPayloadTransfer(formComCoords, { manterRascunho, extrasCatalogo });
      if (editandoId) {
        await atualizar(RECURSO_TRANSFER, editandoId, payload);
      } else {
        await criar(RECURSO_TRANSFER, payload);
      }
      limparFormulario();
      carregarDados();
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    await salvar(false);
  }

  function abrirImpressao(reserva, tipoForcado, usarPreviaForm = false) {
    try {
      const dados = montarDadosDocumentoTransfer(reserva, usarPreviaForm ? previa : null);
      abrirDocumentoTransfer(dados, reserva.id, tipoForcado, branding);
    } catch (error) {
      console.error(error);
      alert(error.message || 'Erro ao gerar documento para impressão');
    }
  }

  function handleGerarDocumento(reserva) {
    if (isPagamentoPreenchido(reserva)) {
      setModalEscolhaImpressao({ visivel: true, reserva });
    } else {
      abrirImpressao(reserva, 'orcamento');
    }
  }

  async function executarPatchStatus(transfer, payload) {
    await patchComId(RECURSO_TRANSFER, transfer.id, 'status', payload);
  }

  async function aplicarAcaoStatus(acaoKey, transfers, extras = {}) {
    const elegiveis = filtrarTransfersParaAcao(transfers, acaoKey);
    if (elegiveis.length === 0) {
      alert('Nenhum transfer selecionado pode receber esta ação.');
      return;
    }

    setProcessandoAcao(true);
    try {
      if (acaoKey === 'restore') {
        await Promise.all(elegiveis.map((t) => executarPatchStatus(t, { restaurar: true })));
      } else {
        const status = acaoKeyParaStatus(acaoKey);
        const body = { status, ...extras };
        await Promise.all(elegiveis.map((t) => executarPatchStatus(t, body)));
      }
      setSelectedIds((ids) => ids.filter((id) => !elegiveis.some((t) => t.id === id)));
      setModalConfirmacao({ visivel: false, acaoKey: null, transfers: [] });
      setModalNoShow({ visivel: false, transfers: [] });
      carregarDados();
    } catch (e) {
      alert(e.message || 'Erro ao atualizar status');
    } finally {
      setProcessandoAcao(false);
    }
  }

  function abrirAcaoStatus(acaoKey, transfers) {
    const elegiveis = filtrarTransfersParaAcao(transfers, acaoKey);
    if (elegiveis.length === 0) {
      alert('Esta ação não está disponível para o(s) transfer(s) selecionado(s).');
      return;
    }
    if (acaoKey === 'no_show') {
      setModalNoShow({ visivel: true, transfers: elegiveis });
      return;
    }
    setModalConfirmacao({ visivel: true, acaoKey, transfers: elegiveis });
  }

  async function confirmarNoShow(motivoNoShow) {
    await aplicarAcaoStatus('no_show', modalNoShow.transfers, { motivoNoShow });
  }

  async function duplicarComoRascunho(reserva) {
    try {
      setCarregando(true);
      const formCopia = reservaTransferParaForm(reserva, { parceiros });
      formCopia.motoristaId = '';
      formCopia.veiculoId = '';
      formCopia.formaPagamento = '';
      formCopia.modalidadePagamento = '';
      formCopia.dataPagamento = '';
      formCopia.numeroParcelas = '';
      formCopia.valorParcela = '';
      formCopia.comprovantePagamento = '';
      formCopia.referenciaExterna = '';
      const payload = montarPayloadTransfer(formCopia, { manterRascunho: true, extrasCatalogo });
      await criar(RECURSO_TRANSFER, payload);
      carregarDados();
    } catch (e) {
      alert(e.message || 'Erro ao duplicar transfer');
    } finally {
      setCarregando(false);
    }
  }

  async function confirmarAtribuicao(forcarDisponibilidade = false) {
    const lista = modalAtribuicao.reservas || [];
    if (lista.length === 0) return;
    try {
      setProcessandoAcao(true);
      await Promise.all(
        lista.map((r) => patchComId(RECURSO_TRANSFER, r.id, 'atribuicao', {
          motoristaId: Number(atribMotorista),
          veiculoId: Number(atribVeiculo),
          ignorarDisponibilidade: forcarDisponibilidade,
          agendarAoAtribuir: atribAgendar,
        })),
      );
      setModalAtribuicao({ visivel: false, reservas: [] });
      setSelectedIds([]);
      carregarDados();
    } catch (e) {
      if (e.podeForcar && !forcarDisponibilidade) {
        const ok = window.confirm(
          `${e.message}\n\nDeseja atribuir mesmo assim?`,
        );
        if (ok) {
          await confirmarAtribuicao(true);
          return;
        }
      } else {
        alert(e.message);
      }
    } finally {
      setProcessandoAcao(false);
    }
  }

  async function handleExcluir(reserva) {
    if (!window.confirm(`Excluir rascunho ${reserva.codigo}?`)) return;
    try {
      await excluir(RECURSO_TRANSFER, reserva.id);
      carregarDados();
    } catch (e) {
      alert(e.message || 'Erro ao excluir');
    }
  }

  const filtradas = reservas.filter((r) => {
    if (!reservaNaAba(r, aba)) return false;
    if (!busca.trim()) return true;
    return textoBuscaReserva(r).includes(busca.toLowerCase());
  });

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / ITENS_POR_PAGINA));
  const paginadas = filtradas.slice((pagina - 1) * ITENS_POR_PAGINA, pagina * ITENS_POR_PAGINA);
  const paginaAtual = Math.min(pagina, totalPaginas);

  useEffect(() => { setPagina(1); setSelectedIds([]); }, [aba, busca]);

  const selecionados = useMemo(
    () => reservas.filter((r) => selectedIds.includes(r.id)),
    [reservas, selectedIds],
  );

  const bulkActions = useMemo(() => {
    const abaArquivadas = aba === 'arquivadas';
    return getAcoesBulk(abaArquivadas).map((acao) => {
      if (acao.key === 'no_show') {
        return {
          ...acao,
          disabled: filtrarTransfersParaAcao(selecionados, 'no_show').length === 0,
          onClick: () => abrirAcaoStatus('no_show', selecionados),
        };
      }
      return {
        ...acao,
        disabled: filtrarTransfersParaAcao(selecionados, acao.key).length === 0,
        onClick: () => abrirAcaoStatus(acao.key, selecionados),
      };
    });
  }, [aba, selecionados]);

  const bulkActionsComAtribuicao = useMemo(() => {
    if (aba === 'arquivadas') return bulkActions;
    const podeAtribuir = selecionados.some((r) => transferPodeEditar(r));
    return [
      {
        key: 'atribuir',
        label: 'Atribuir motorista/veículo',
        icone: 'fa-user-check',
        disabled: !podeAtribuir,
        onClick: () => {
          const elegiveis = selecionados.filter((r) => transferPodeEditar(r));
          if (elegiveis.length === 0) return;
          setAtribMotorista('');
          setAtribVeiculo('');
          setModalAtribuicao({ visivel: true, reservas: elegiveis });
        },
      },
      ...bulkActions,
    ];
  }, [aba, bulkActions, selecionados]);

  const valorTotalParcela = form.valorManual ? Number(form.valorReais) || 0 : previa.valorTotal;

  return (
    <>
      <div ref={formRef} className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <ReservaModuloHeader icone="fa-shuttle-van" titulo="Transfers" subtitulo="Reservas operacionais de transfer e deslocamento" />

        {erro && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 text-rose-700 text-sm border border-rose-100">
            <i className="fas fa-exclamation-circle mr-2"></i>{erro}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="pt-2 space-y-4">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Dados da reserva</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-slate-700 mb-1">Cliente <span className="text-rose-500">*</span></label>
                {editandoId ? (
                  <ComboboxPassageiro passageiros={passageiros} value={form.passageiroId} onChange={(id) => handleChange('passageiroId', id)} />
                ) : (
                  <SeletorCliente
                    passageiros={passageiros}
                    passageiroId={form.passageiroId}
                    modoCliente={modoCliente}
                    onModoChange={setModoCliente}
                    novoCliente={novoCliente}
                    onNovoChange={setNovoCliente}
                    onSelect={(id) => handleChange('passageiroId', id)}
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Passageiros</label>
                <input type="number" min="1" value={form.passageiros} onChange={(e) => handleChange('passageiros', e.target.value)} className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Bagagens</label>
                <input type="number" min="0" value={form.bagagens} onChange={(e) => handleChange('bagagens', e.target.value)} className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de serviço</label>
                <select value={form.tipoServico} onChange={(e) => handleChange('tipoServico', e.target.value)} className={INPUT}>
                  {GRUPOS_TIPOS_TRANSFER.map((grupo) => (
                    <optgroup key={grupo} label={grupo}>
                      {TIPOS_TRANSFER.filter((t) => t.grupo === grupo).map((t) => (
                        <option key={t.valor} value={t.valor}>{t.rotulo}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Origem da reserva</label>
                <select value={form.origemReserva} onChange={(e) => handleChange('origemReserva', e.target.value)} className={INPUT}>
                  {ORIGENS_RESERVA.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Referência externa</label>
                <input type="text" value={form.referenciaExterna} onChange={(e) => handleChange('referenciaExterna', e.target.value)} className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Parceiro / OTA</label>
                <select value={form.parceiroId} onChange={(e) => handleChange('parceiroId', e.target.value)} className={INPUT}>
                  <option value="">Nenhum</option>
                  {parceiros.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}{p.tipo ? ` (${p.tipo})` : ''}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-400 mt-1">
                  Cadastre em <strong>Cadastro → Parceiros / OTAs</strong>
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Operador / vendedor</label>
                <select value={form.operadorId} onChange={(e) => handleChange('operadorId', e.target.value)} className={INPUT}>
                  <option value="">Selecione</option>
                  {funcionarios.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Categoria de veículo</label>
                <select value={form.categoriaVeiculoId} onChange={(e) => handleChange('categoriaVeiculoId', e.target.value)} className={INPUT}>
                  <option value="">Sem categoria (informar valores manualmente)</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}{c.valor != null ? ` — R$ ${Number(c.valor).toFixed(2)}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <TransferFormItinerario
            form={form}
            tipoServico={form.tipoServico}
            onRotaChange={handleRotaChange}
            onRotaEndereco={handleRotaEndereco}
            onParadaEndereco={handleParadaEndereco}
            onAdicionarParada={adicionarParada}
            onRemoverParada={removerParada}
            pontosMapa={pontosMapa}
            onDistanciaCalculada={handleDistanciaCalculada}
          />

          <TransferFormExtras form={form} tipoServico={form.tipoServico} onChange={handleChange} />

          <TransferFormExtrasCatalogo
            extras={extrasCatalogo}
            selecionados={form.extrasSelecionados}
            onToggle={handleExtraToggle}
            onQuantidadeChange={handleExtraQuantidade}
            erroCarregamento={extrasErro}
          />

          <SecaoPrecificacaoTransfer
            form={form}
            cfgServico={cfgServico}
            tarifasTransfer={tarifas}
            previa={previa}
            onChange={handleChange}
          />

          <div className="pt-6 border-t border-slate-100 space-y-4">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Operação</h3>
            <p className="text-xs text-slate-500">Atribuição de motorista e veículo para execução do serviço.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Motorista</label>
                <select value={form.motoristaId} onChange={(e) => handleChange('motoristaId', e.target.value)} className={INPUT}>
                  <option value="">Selecione</option>
                  {motoristas.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Veículo</label>
                <select value={form.veiculoId} onChange={(e) => handleChange('veiculoId', e.target.value)} className={INPUT}>
                  <option value="">Selecione</option>
                  {veiculos.map((v) => <option key={v.id} value={v.id}>{v.placa} — {v.modelo}{v.capacidade ? ` (${v.capacidade} lug.)` : ''}</option>)}
                </select>
                {capacidadeExcedida && (
                  <p className="text-xs text-rose-600 mt-1">
                    Passageiros ({form.passageiros}) excede capacidade do veículo ({veiculoSelecionado.capacidade}).
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 space-y-6">
            <div>
              <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">
                Pagamento e observações
                {!isPagamentoPreenchido(form) && (
                  <span className="ml-3 align-middle text-[10px] font-bold normal-case tracking-normal text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    Pagamento pendente — documento será orçamento
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Preencha a forma de pagamento para emitir voucher. Valores ficam na seção Precificação.
              </p>
            </div>

            <SecaoPagamentoReserva
              form={form}
              onChange={handlePagamentoChange}
              onComprovante={handleComprovante}
              valorTotalParaParcela={valorTotalParcela}
              showTitle={false}
            />

            <div className="grid grid-cols-1 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
                <textarea rows="3" value={form.observacao} onChange={(e) => handleChange('observacao', e.target.value)} className={`${INPUT} resize-none`} placeholder="Instruções gerais para operação ou cliente..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Pedidos especiais</label>
                <textarea rows="2" value={form.pedidosEspeciaisTexto} onChange={(e) => handleChange('pedidosEspeciaisTexto', e.target.value)} className={`${INPUT} resize-none`} placeholder="Ex.: cadeirinha, idioma do motorista, preferências..." />
              </div>
            </div>
          </div>

          <div className="pt-4 flex flex-wrap gap-3">
            <button type="submit" disabled={carregando} className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold text-lg flex items-center gap-2 disabled:opacity-70">
              <i className="fas fa-save"></i>
              {carregando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Cadastrar'}
            </button>
            {!editandoId && (
              <button type="button" onClick={() => salvar(true)} disabled={carregando}
                className="bg-slate-100 text-slate-700 px-8 py-3 rounded-xl font-semibold text-lg hover:bg-slate-200 transition-colors disabled:opacity-70">
                Salvar rascunho
              </button>
            )}
            {editandoId && (
              <>
                <button type="button" onClick={() => {
                  const r = reservas.find((x) => x.id === editandoId);
                  if (r) handleGerarDocumento(r);
                }}
                  className="bg-slate-100 text-slate-700 px-8 py-3 rounded-xl font-semibold text-lg flex items-center gap-2 hover:bg-slate-200 transition-colors">
                  <i className="fas fa-print"></i>
                  {isPagamentoPreenchido(form) ? 'Imprimir Voucher' : 'Imprimir Orçamento'}
                </button>
                <button type="button" onClick={limparFormulario}
                  className="bg-slate-100 text-slate-700 px-8 py-3 rounded-xl font-semibold text-lg hover:bg-slate-200 transition-colors">
                  Cancelar
                </button>
              </>
            )}
          </div>
        </form>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b bg-white space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Transfers cadastrados</h3>
              <span className="badge-active inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                {filtradas.length} {filtradas.length === 1 ? 'Registro' : 'Registros'}
              </span>
            </div>
            <div className="flex gap-1 bg-slate-100 rounded-xl p-1 flex-wrap">
              {ABAS_RESERVA.map((item) => (
                <button key={item.id} type="button" onClick={() => setAba(item.id)}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${aba === item.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                  {item.rotulo}
                </button>
              ))}
            </div>
          </div>
          <div className="relative">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
            <input type="text" placeholder="Buscar por código, cliente, motorista, placa, rota ou voo..."
              value={busca} onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all" />
          </div>
        </div>

        <BulkActionBar
          selectedCount={selectedIds.length}
          onClear={() => setSelectedIds([])}
          actions={bulkActionsComAtribuicao}
        />

        <div className="overflow-x-auto">
          <TransferTabelaReservas
            reservas={paginadas}
            abaAtiva={aba}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onVerDetalhes={(r) => setModalDetalhes({ visivel: true, reserva: r })}
            onGerarDocumento={handleGerarDocumento}
            onEditar={handleEditar}
            onAtribuir={(r) => {
              setAtribMotorista(r.motoristaId || '');
              setAtribVeiculo(r.veiculoId || '');
              setModalAtribuicao({ visivel: true, reservas: [r] });
            }}
            onDuplicar={duplicarComoRascunho}
            onAcaoStatus={abrirAcaoStatus}
            onExcluir={handleExcluir}
          />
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

      {modalDetalhes.visivel && (
        <ModalDetalhesTransfer
          aberto={modalDetalhes.visivel}
          reserva={modalDetalhes.reserva}
          onFechar={() => setModalDetalhes({ visivel: false, reserva: null })}
          onEditar={transferPodeEditar(modalDetalhes.reserva) ? handleEditar : null}
        />
      )}

      <ModalConfirmacaoTransfer
        aberto={modalConfirmacao.visivel}
        acaoKey={modalConfirmacao.acaoKey}
        quantidade={modalConfirmacao.transfers.length}
        codigoReferencia={modalConfirmacao.transfers.length === 1 ? modalConfirmacao.transfers[0]?.codigo : null}
        processando={processandoAcao}
        onConfirmar={() => aplicarAcaoStatus(modalConfirmacao.acaoKey, modalConfirmacao.transfers)}
        onFechar={() => setModalConfirmacao({ visivel: false, acaoKey: null, transfers: [] })}
      />

      <ModalNoShowTransfer
        aberto={modalNoShow.visivel}
        transfers={modalNoShow.transfers}
        processando={processandoAcao}
        onConfirmar={confirmarNoShow}
        onFechar={() => setModalNoShow({ visivel: false, transfers: [] })}
      />

      {modalEscolhaImpressao.visivel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Imprimir documento</h3>
            <p className="text-sm text-slate-500 mb-6">Reserva <strong>{modalEscolhaImpressao.reserva?.codigo}</strong></p>
            <div className="flex flex-col gap-3">
              <button type="button" onClick={() => { abrirImpressao(modalEscolhaImpressao.reserva, 'orcamento'); setModalEscolhaImpressao({ visivel: false, reserva: null }); }}
                className="w-full py-3 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50">Orçamento</button>
              <button type="button" onClick={() => { abrirImpressao(modalEscolhaImpressao.reserva, 'voucher'); setModalEscolhaImpressao({ visivel: false, reserva: null }); }}
                className="w-full gradient-btn text-white py-3 rounded-xl font-semibold">Voucher</button>
              <button type="button" onClick={() => setModalEscolhaImpressao({ visivel: false, reserva: null })}
                className="w-full py-3 rounded-xl text-slate-500 hover:bg-slate-50">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {modalAtribuicao.visivel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-800 mb-1">Atribuir motorista e veículo</h3>
            <p className="text-sm text-slate-500 mb-6">
              {modalAtribuicao.reservas.length === 1
                ? <>Transfer <strong>{modalAtribuicao.reservas[0]?.codigo}</strong></>
                : <><strong>{modalAtribuicao.reservas.length}</strong> transfers selecionados</>}
            </p>
            {atribHorarioRef ? (
              <p className="text-xs text-slate-500 mb-4 -mt-4">
                Filtro de disponibilidade: <strong>{atribHorarioRef.label}</strong>
                {carregandoDisponiveis ? ' — carregando...' : ''}
              </p>
            ) : (
              <p className="text-xs text-amber-600 mb-4 -mt-4">
                Sem horário de pickup definido — todos os motoristas serão listados.
              </p>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Motorista <span className="text-rose-500">*</span></label>
                <select value={atribMotorista} onChange={(e) => setAtribMotorista(e.target.value)} className={INPUT}>
                  <option value="">Selecione</option>
                  {motoristas.map((m) => {
                    const info = motoristasDisponiveisMap[m.id];
                    let suffix = '';
                    if (info) {
                      suffix = info.disponivel
                        ? ` — disponível (${info.turnoLabel})`
                        : ` — ${info.motivo || 'indisponível'}`;
                    }
                    return (
                      <option key={m.id} value={m.id}>
                        {m.nome}{suffix}
                      </option>
                    );
                  })}
                </select>
                {atribMotorista && motoristasDisponiveisMap[atribMotorista] && (
                  <p className={`text-xs mt-1.5 ${motoristasDisponiveisMap[atribMotorista].disponivel ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {motoristasDisponiveisMap[atribMotorista].disponivel
                      ? `Turno declarado: ${motoristasDisponiveisMap[atribMotorista].turnoLabel}`
                      : motoristasDisponiveisMap[atribMotorista].motivo}
                    {motoristasDisponiveisMap[atribMotorista].observacao
                      ? ` — Obs.: ${motoristasDisponiveisMap[atribMotorista].observacao}`
                      : ''}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Veículo <span className="text-rose-500">*</span></label>
                <select value={atribVeiculo} onChange={(e) => setAtribVeiculo(e.target.value)} className={INPUT}>
                  <option value="">Selecione</option>
                  {veiculos.map((v) => <option key={v.id} value={v.id}>{v.placa} — {v.modelo}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={atribAgendar}
                  onChange={(e) => setAtribAgendar(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Agendar automaticamente (motorista vê a corrida no app)
              </label>
            </div>
            <div className="flex gap-3 mt-8">
              <button type="button" onClick={confirmarAtribuicao} disabled={processandoAcao}
                className="flex-1 gradient-btn text-white py-3 rounded-xl font-semibold disabled:opacity-60">
                {processandoAcao ? 'Salvando...' : 'Confirmar'}
              </button>
              <button type="button" onClick={() => setModalAtribuicao({ visivel: false, reservas: [] })}
                className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl font-semibold hover:bg-slate-200 transition-colors">Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
