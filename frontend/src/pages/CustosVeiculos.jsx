import { useState, useEffect, useMemo } from 'react';
import { listar, criar, atualizar, excluir as excluirApi } from '../api';

const CATEGORIAS = [
  { valor: 'combustivel',    rotulo: 'Combustível',    icone: 'fa-gas-pump',    cor: 'bg-amber-500',   corLight: 'bg-amber-100',   textCor: 'text-amber-600' },
  { valor: 'pedagio',        rotulo: 'Pedágio',         icone: 'fa-road',        cor: 'bg-blue-500',    corLight: 'bg-blue-100',    textCor: 'text-blue-600' },
  { valor: 'estacionamento', rotulo: 'Estacionamento',  icone: 'fa-parking',     cor: 'bg-purple-500',  corLight: 'bg-purple-100',  textCor: 'text-purple-600' },
  { valor: 'manutencao',     rotulo: 'Manutenção',      icone: 'fa-wrench',      cor: 'bg-rose-500',    corLight: 'bg-rose-100',    textCor: 'text-rose-600' },
  { valor: 'motorista',      rotulo: 'Motorista',       icone: 'fa-user-tie',    cor: 'bg-emerald-500', corLight: 'bg-emerald-100', textCor: 'text-emerald-600' },
  { valor: 'seguro',         rotulo: 'Seguro',          icone: 'fa-shield-alt',  cor: 'bg-cyan-500',    corLight: 'bg-cyan-100',    textCor: 'text-cyan-600' },
  { valor: 'lavagem',        rotulo: 'Lavagem',         icone: 'fa-tint',        cor: 'bg-sky-500',     corLight: 'bg-sky-100',     textCor: 'text-sky-600' },
  { valor: 'outros',         rotulo: 'Outros',          icone: 'fa-ellipsis-h',  cor: 'bg-slate-500',   corLight: 'bg-slate-100',   textCor: 'text-slate-600' },
];

const FORM_VAZIO = {
  veiculoId: '',
  veiculoNome: '',
  passeioId: '',
  passeioNome: '',
  passeioCustom: '',
  categoria: '',
  valor: '',
  data: new Date().toISOString().slice(0, 10),
  descricao: '',
};

function fmt(valor) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor) || 0);
}

function fmtData(iso) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('pt-BR');
}

function fmtDataHora(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('pt-BR');
}

// ─── Mini badge de categoria ─────────────────────────────────────────────────
function BadgeCategoria({ valor }) {
  const cat = CATEGORIAS.find(c => c.valor === valor);
  if (!cat) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold text-white ${cat.cor}`}>
      <i className={`fas ${cat.icone} text-[10px]`}></i>
      {cat.rotulo}
    </span>
  );
}

// ─── Barra de progresso CSS ───────────────────────────────────────────────────
function BarraProgresso({ porcentagem, cor = 'bg-indigo-500' }) {
  return (
    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
      <div
        className={`h-full ${cor} rounded-full transition-all duration-700`}
        style={{ width: `${Math.max(porcentagem, 2)}%` }}
      />
    </div>
  );
}

// ─── Card KPI ────────────────────────────────────────────────────────────────
function CardKpi({ icone, corBg, corIcone, titulo, valor, sub, corValor }) {
  return (
    <div className="glass-card rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl ${corBg} flex items-center justify-center shrink-0`}>
          <i className={`fas ${icone} ${corIcone}`}></i>
        </div>
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide leading-tight">{titulo}</span>
      </div>
      <p className={`text-2xl font-bold leading-none ${corValor || 'text-slate-800'}`}>{valor}</p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

export default function CustosVeiculos() {
  const [custos, setCustos]           = useState([]);
  const [veiculos, setVeiculos]       = useState([]);
  const [passeios, setPasseios]       = useState([]);
  const [totalPasseios, setTotalPasseios] = useState(0);
  const [carregando, setCarregando]   = useState(true);
  const [salvando, setSalvando]       = useState(false);

  // Filtros
  const [filtroVeiculo, setFiltroVeiculo]     = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroMes, setFiltroMes]             = useState('');

  // Modal
  const [modalAberto, setModalAberto]   = useState(false);
  const [form, setForm]                 = useState(FORM_VAZIO);
  const [editandoId, setEditandoId]     = useState(null);
  const [confirmarDel, setConfirmarDel] = useState(null);
  const [erroForm, setErroForm]         = useState('');

  useEffect(() => { buscarDados(); }, []);

  async function buscarDados() {
    setCarregando(true);
    try {
      const [veic, priv, comp, custosApi, manut] = await Promise.all([
        listar('veiculos'),
        listar('itinerarios').catch(() => []),
        listar('passeios-compartilhados').catch(() => []),
        listar('custos-veiculos'),
        listar('manutencoes').catch(() => []),
      ]);

      setVeiculos(Array.isArray(veic) ? veic : []);

      const totalPriv = (Array.isArray(priv) ? priv : []).reduce((s, p) => s + Number(p.valorTotal || 0), 0);
      const totalComp = (Array.isArray(comp) ? comp : []).reduce((s, p) => s + Number(p.valorTotal || 0), 0);
      setTotalPasseios(totalPriv + totalComp);

      const lista = [
        ...(Array.isArray(priv) ? priv : []).map(p => {
          const partes = [p.codigo, p.passageiro?.nome, fmtDataHora(p.dataHora)].filter(Boolean);
          return {
            id: `priv-${p.id}`,
            nome: partes.length ? partes.join(' — ') : `Passeio Privativo #${p.id}`,
            tipo: 'Privativo',
          };
        }),
        ...(Array.isArray(comp) ? comp : []).map(p => {
          const partes = [p.codigo, p.passageiro?.nome, fmtDataHora(p.dataHora)].filter(Boolean);
          return {
            id: `comp-${p.id}`,
            nome: partes.length ? partes.join(' — ') : `Compartilhado #${p.id}`,
            tipo: 'Compartilhado',
          };
        }),
      ];
      setPasseios(lista);

      const resolverNomePasseio = (passeioId) => {
        const p = lista.find(p => p.id === passeioId);
        return p ? `[${p.tipo}] ${p.nome}` : '';
      };

      const custosManutencao = (Array.isArray(manut) ? manut : [])
        .filter(m => Number(m.valorTotal) > 0)
        .map(m => ({
          id: `manut-${m.id}`,
          veiculoId: String(m.veiculoId),
          veiculoNome: m.veiculo ? nomeVeiculo(m.veiculo) : `Veículo #${m.veiculoId}`,
          passeioId: '',
          passeioNome: '',
          passeioCustom: '',
          categoria: 'manutencao',
          valor: Number(m.valorTotal) || 0,
          data: m.dataManutencao ? m.dataManutencao.substring(0, 10) : '',
          descricao: Array.isArray(m.tiposManutencao) && m.tiposManutencao.length > 0
            ? m.tiposManutencao.map(t => t.tipo).join(', ')
            : (m.tipoManutencao || 'Manutenção'),
          _origem: 'manutencao',
        }));

      const custosEnriquecidos = (Array.isArray(custosApi) ? custosApi : []).map(c => ({
        ...c,
        passeioNome: c.passeioId ? resolverNomePasseio(c.passeioId) : '',
      }));

      setCustos([
        ...custosEnriquecidos,
        ...custosManutencao,
      ]);
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setCarregando(false);
    }
  }

  // ── Helpers de nome ──────────────────────────────────────────────────────────
  function nomeVeiculo(v) {
    const partes = [v.marca, v.modelo].filter(Boolean).join(' ');
    return partes ? `${partes} — ${v.placa}` : v.placa || `Veículo #${v.id}`;
  }

  // ── Dados filtrados ───────────────────────────────────────────────────────────
  const custosFiltrados = useMemo(() => {
    return custos
      .filter(c => {
        if (filtroVeiculo   && c.veiculoId   !== filtroVeiculo)   return false;
        if (filtroCategoria && c.categoria   !== filtroCategoria) return false;
        if (filtroMes       && !c.data.startsWith(filtroMes))     return false;
        return true;
      })
      .sort((a, b) => new Date(b.data) - new Date(a.data));
  }, [custos, filtroVeiculo, filtroCategoria, filtroMes]);

  const totalGeral  = custosFiltrados.reduce((s, c) => s + Number(c.valor), 0);
  const saldoFinal  = totalPasseios - totalGeral;

  const custosPorVeiculo = useMemo(() => {
    const map = {};
    custosFiltrados.forEach(c => {
      map[c.veiculoNome] = (map[c.veiculoNome] || 0) + Number(c.valor);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [custosFiltrados]);

  const custosPorCategoria = useMemo(() => {
    const map = {};
    CATEGORIAS.forEach(cat => { map[cat.valor] = 0; });
    custosFiltrados.forEach(c => { if (map[c.categoria] !== undefined) map[c.categoria] += Number(c.valor); });
    return CATEGORIAS
      .map(cat => ({ ...cat, total: map[cat.valor] }))
      .filter(c => c.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [custosFiltrados]);

  const passeiosComCusto = useMemo(() => new Set(
    custosFiltrados.filter(c => c.passeioId || c.passeioCustom).map(c => c.passeioId || c.passeioCustom)
  ).size, [custosFiltrados]);

  const mediaPorPasseio = passeiosComCusto > 0 ? totalGeral / passeiosComCusto : 0;
  const maxVeiculo      = custosPorVeiculo[0]?.[1]    || 1;
  const maxCategoria    = custosPorCategoria[0]?.total || 1;

  // ── Modal helpers ─────────────────────────────────────────────────────────────
  function abrirNovo() {
    setForm(FORM_VAZIO);
    setEditandoId(null);
    setErroForm('');
    setModalAberto(true);
  }

  function abrirEditar(custo) {
    // Reconstrói passeioNome a partir da lista de passeios carregada
    const p = passeios.find(p => p.id === custo.passeioId);
    setForm({
      ...custo,
      passeioNome: p ? `[${p.tipo}] ${p.nome}` : '',
    });
    setEditandoId(custo.id);
    setErroForm('');
    setModalAberto(true);
  }

  function fecharModal() {
    setModalAberto(false);
    setForm(FORM_VAZIO);
    setEditandoId(null);
    setErroForm('');
  }

  function handleChange(e) {
    const { name, value } = e.target;
    if (name === 'veiculoId') {
      const v = veiculos.find(v => String(v.id) === value);
      setForm(f => ({ ...f, veiculoId: value, veiculoNome: v ? nomeVeiculo(v) : value }));
    } else if (name === 'passeioId') {
      const p = passeios.find(p => p.id === value);
      setForm(f => ({ ...f, passeioId: value, passeioNome: p ? `[${p.tipo}] ${p.nome}` : '' }));
    } else {
      setForm(f => ({ ...f, [name]: value }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.veiculoId) { setErroForm('Selecione um veículo.'); return; }
    if (!form.categoria)  { setErroForm('Selecione uma categoria.'); return; }
    if (!form.valor || Number(form.valor) <= 0) { setErroForm('Informe um valor maior que zero.'); return; }
    if (!form.data)       { setErroForm('Informe a data.'); return; }

    setSalvando(true);
    setErroForm('');
    try {
      const payload = {
        veiculoId:    form.veiculoId,
        passeioId:    form.passeioId,
        passeioCustom: form.passeioCustom,
        categoria:    form.categoria,
        valor:        form.valor,
        data:         form.data,
        descricao:    form.descricao,
      };

      const enriquecer = (c) => {
        const p = passeios.find(p => p.id === c.passeioId);
        return { ...c, passeioNome: p ? `[${p.tipo}] ${p.nome}` : '' };
      };

      if (editandoId) {
        const atualizado = await atualizar('custos-veiculos', editandoId, payload);
        setCustos(prev => prev.map(c => c.id === editandoId ? enriquecer(atualizado) : c));
      } else {
        const novo = await criar('custos-veiculos', payload);
        setCustos(prev => [enriquecer(novo), ...prev]);
      }
      fecharModal();
    } catch (err) {
      setErroForm(err.message || 'Erro ao salvar. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(id) {
    try {
      await excluirApi('custos-veiculos', id);
      setCustos(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      console.error('Erro ao excluir:', err);
    }
    setConfirmarDel(null);
  }

  const temFiltroAtivo = filtroVeiculo || filtroCategoria || filtroMes;

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 pb-10">

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center">
              <i className="fas fa-car text-indigo-600"></i>
            </div>
            <h1 className="text-2xl font-bold text-slate-800">Apuração de Custos por Veículo</h1>
          </div>
          <p className="text-sm text-slate-500 ml-12">Mensure e controle os gastos dos veículos em cada passeio</p>
        </div>
        <button
          onClick={abrirNovo}
          className="gradient-btn text-white px-5 py-2.5 rounded-xl font-semibold flex items-center gap-2 self-start md:self-auto whitespace-nowrap"
        >
          <i className="fas fa-plus"></i> Registrar Custo
        </button>
      </div>

      {/* ── Filtros ── */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <i className="fas fa-filter text-slate-400 text-xs"></i>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Filtrar registros</span>
          {temFiltroAtivo && (
            <button
              onClick={() => { setFiltroVeiculo(''); setFiltroCategoria(''); setFiltroMes(''); }}
              className="ml-auto text-xs text-indigo-600 hover:underline flex items-center gap-1"
            >
              <i className="fas fa-times text-[10px]"></i> Limpar filtros
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Veículo</label>
            <select value={filtroVeiculo} onChange={e => setFiltroVeiculo(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm input-focus">
              <option value="">Todos os veículos</option>
              {veiculos.map(v => (
                <option key={v.id} value={String(v.id)}>{nomeVeiculo(v)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Categoria</label>
            <select value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm input-focus">
              <option value="">Todas as categorias</option>
              {CATEGORIAS.map(c => (
                <option key={c.valor} value={c.valor}>{c.rotulo}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Mês / Ano</label>
            <input type="month" value={filtroMes} onChange={e => setFiltroMes(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm input-focus" />
          </div>
        </div>
      </div>

      {/* ── Skeleton / KPIs ── */}
      {carregando ? (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card rounded-2xl p-5 animate-pulse h-28 bg-slate-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
          <CardKpi
            icone="fa-route"
            corBg="bg-teal-100" corIcone="text-teal-600"
            titulo="Total Acumulado de Passeios"
            valor={fmt(totalPasseios)}
            sub="receita bruta de todos os passeios"
          />
          <CardKpi
            icone="fa-receipt"
            corBg="bg-rose-100" corIcone="text-rose-500"
            titulo="Total de Gastos"
            valor={fmt(totalGeral)}
            sub={`${custosFiltrados.length} registro${custosFiltrados.length !== 1 ? 's' : ''}`}
          />
          <CardKpi
            icone={saldoFinal >= 0 ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down'}
            corBg={saldoFinal >= 0 ? 'bg-emerald-100' : 'bg-rose-100'}
            corIcone={saldoFinal >= 0 ? 'text-emerald-600' : 'text-rose-500'}
            titulo="Saldo Final"
            valor={fmt(saldoFinal)}
            corValor={saldoFinal >= 0 ? 'text-emerald-600' : 'text-rose-500'}
            sub="passeios − gastos"
          />
          <CardKpi
            icone="fa-chart-bar"
            corBg="bg-indigo-100" corIcone="text-indigo-500"
            titulo="Média por Passeio"
            valor={fmt(mediaPorPasseio)}
            sub={passeiosComCusto > 0 ? `${passeiosComCusto} passeio${passeiosComCusto !== 1 ? 's' : ''}` : 'sem passeios'}
          />
          <CardKpi
            icone="fa-car"
            corBg="bg-amber-100" corIcone="text-amber-500"
            titulo="Veículo Mais Caro"
            valor={custosPorVeiculo[0] ? custosPorVeiculo[0][0].split('—')[0].trim() : '—'}
            sub={custosPorVeiculo[0] ? fmt(custosPorVeiculo[0][1]) : ''}
          />
          <CardKpi
            icone="fa-gas-pump"
            corBg="bg-purple-100" corIcone="text-purple-500"
            titulo="Maior Categoria"
            valor={custosPorCategoria[0] ? custosPorCategoria[0].rotulo : '—'}
            sub={custosPorCategoria[0] ? fmt(custosPorCategoria[0].total) : ''}
          />
        </div>
      )}

      {/* ── Gráficos ── */}
      {(custosPorVeiculo.length > 0 || custosPorCategoria.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Por veículo */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-5 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-indigo-100 flex items-center justify-center">
                <i className="fas fa-car text-indigo-500 text-xs"></i>
              </span>
              Distribuição por Veículo
            </h3>
            {custosPorVeiculo.length === 0
              ? <p className="text-sm text-slate-400 text-center py-6">Nenhum dado disponível</p>
              : (
                <div className="space-y-4">
                  {custosPorVeiculo.map(([nome, total]) => (
                    <div key={nome}>
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs font-medium text-slate-600 truncate max-w-[60%]" title={nome}>{nome}</span>
                        <span className="text-xs font-bold text-slate-800">{fmt(total)}</span>
                      </div>
                      <BarraProgresso
                        porcentagem={(total / maxVeiculo) * 100}
                        cor="bg-gradient-to-r from-indigo-500 to-purple-500"
                      />
                      <p className="text-right text-[10px] text-slate-400 mt-0.5">
                        {((total / totalGeral) * 100).toFixed(1)}% do total
                      </p>
                    </div>
                  ))}
                </div>
              )
            }
          </div>

          {/* Por categoria */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-5 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-rose-100 flex items-center justify-center">
                <i className="fas fa-tags text-rose-500 text-xs"></i>
              </span>
              Distribuição por Categoria
            </h3>
            {custosPorCategoria.length === 0
              ? <p className="text-sm text-slate-400 text-center py-6">Nenhum dado disponível</p>
              : (
                <div className="space-y-4">
                  {custosPorCategoria.map(cat => (
                    <div key={cat.valor}>
                      <div className="flex justify-between items-center mb-1.5">
                        <span className={`flex items-center gap-1.5 text-xs font-medium ${cat.textCor}`}>
                          <i className={`fas ${cat.icone}`}></i> {cat.rotulo}
                        </span>
                        <span className="text-xs font-bold text-slate-800">{fmt(cat.total)}</span>
                      </div>
                      <BarraProgresso porcentagem={(cat.total / maxCategoria) * 100} cor={cat.cor} />
                      <p className="text-right text-[10px] text-slate-400 mt-0.5">
                        {((cat.total / totalGeral) * 100).toFixed(1)}% do total
                      </p>
                    </div>
                  ))}
                </div>
              )
            }
          </div>
        </div>
      )}

      {/* ── Tabela de registros ── */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
          <i className="fas fa-list-alt text-slate-400 text-sm"></i>
          <h3 className="text-sm font-semibold text-slate-700">Registros de Custo</h3>
          <span className="ml-1 px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full text-xs font-medium">
            {custosFiltrados.length}
          </span>
        </div>

        {carregando ? (
          <div className="py-20 text-center">
            <i className="fas fa-spinner fa-spin text-3xl text-slate-300 mb-3 block"></i>
            <p className="text-sm text-slate-400">Carregando registros...</p>
          </div>
        ) : custosFiltrados.length === 0 ? (
          <div className="py-20 text-center">
            <i className="fas fa-receipt text-5xl text-slate-200 mb-4 block"></i>
            <p className="text-slate-400 text-sm font-medium mb-1">Nenhum custo registrado</p>
            <p className="text-slate-300 text-xs mb-5">
              {temFiltroAtivo ? 'Tente remover os filtros aplicados' : 'Clique em "Registrar Custo" para começar'}
            </p>
            {!temFiltroAtivo && (
              <button onClick={abrirNovo}
                className="text-indigo-600 text-sm font-medium hover:underline inline-flex items-center gap-1.5">
                <i className="fas fa-plus text-xs"></i> Registrar primeiro custo
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Data</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Veículo</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Passeio</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Categoria</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">Valor</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wide">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {custosFiltrados.map(custo => (
                  <tr key={custo.id} className="hover:bg-slate-50/60 transition-colors group">
                    <td className="px-6 py-4 text-slate-500 whitespace-nowrap text-xs">
                      {fmtData(custo.data)}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-800 whitespace-nowrap max-w-[180px] truncate" title={custo.veiculoNome}>
                      {custo.veiculoNome}
                    </td>
                    <td className="px-6 py-4 text-slate-500 max-w-[180px] truncate text-xs" title={custo.passeioNome || custo.passeioCustom || ''}>
                      {custo.passeioNome || custo.passeioCustom || <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <BadgeCategoria valor={custo.categoria} />
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-slate-800 whitespace-nowrap">
                      {fmt(custo.valor)}
                    </td>
                    <td className="px-6 py-4">
                      {custo._origem === 'manutencao' ? (
                        <div className="flex items-center justify-center">
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-400 text-xs"
                            title="Registrado na página de Manutenção do Veículo"
                          >
                            <i className="fas fa-tools text-[10px]"></i> Manutenção
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => abrirEditar(custo)}
                            title="Editar"
                            className="p-1.5 text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <i className="fas fa-pencil-alt text-xs"></i>
                          </button>
                          <button
                            onClick={() => setConfirmarDel(custo.id)}
                            title="Excluir"
                            className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <i className="fas fa-trash-alt text-xs"></i>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-100">
                  <td colSpan={4} className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Total {temFiltroAtivo ? '(filtrado)' : ''}
                  </td>
                  <td className="px-6 py-3 text-right font-bold text-slate-800">
                    {fmt(totalGeral)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* ── Modal Registrar / Editar ── */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between rounded-t-2xl z-10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                  <i className="fas fa-car text-indigo-500 text-sm"></i>
                </div>
                <h2 className="text-base font-semibold text-slate-800">
                  {editandoId ? 'Editar Registro de Custo' : 'Registrar Custo de Veículo'}
                </h2>
              </div>
              <button onClick={fecharModal}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600">
                <i className="fas fa-times"></i>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Data + Veículo */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Data <span className="text-rose-400">*</span>
                  </label>
                  <input type="date" name="data" value={form.data} onChange={handleChange} required
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Veículo <span className="text-rose-400">*</span>
                  </label>
                  <select name="veiculoId" value={form.veiculoId} onChange={handleChange} required
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                    <option value="">Selecione o veículo...</option>
                    {veiculos.map(v => (
                      <option key={v.id} value={String(v.id)}>{nomeVeiculo(v)}</option>
                    ))}
                  </select>
                  {veiculos.length === 0 && (
                    <p className="text-xs text-amber-500 mt-1 flex items-center gap-1">
                      <i className="fas fa-exclamation-triangle text-[10px]"></i>
                      Nenhum veículo cadastrado no sistema
                    </p>
                  )}
                </div>
              </div>

              {/* Passeio */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Passeio associado</label>
                <select name="passeioId" value={form.passeioId} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Sem passeio específico</option>
                  <optgroup label="Passeios Privativos">
                    {passeios.filter(p => p.tipo === 'Privativo').map(p => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Passeios Compartilhados">
                    {passeios.filter(p => p.tipo === 'Compartilhado').map(p => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {/* Passeio texto livre (se não encontrado na lista) */}
              {!form.passeioId && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Ou descreva o passeio manualmente
                  </label>
                  <input
                    type="text" name="passeioCustom" value={form.passeioCustom} onChange={handleChange}
                    placeholder="Ex.: City Tour Centro Histórico — 15/06"
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all"
                  />
                </div>
              )}

              {/* Categoria + Valor */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Categoria <span className="text-rose-400">*</span>
                  </label>
                  <select name="categoria" value={form.categoria} onChange={handleChange} required
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                    <option value="">Selecione...</option>
                    {CATEGORIAS.map(c => (
                      <option key={c.valor} value={c.valor}>{c.rotulo}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Valor (R$) <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">R$</span>
                    <input
                      type="number" name="valor" value={form.valor} onChange={handleChange}
                      min="0.01" step="0.01" placeholder="0,00" required
                      className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Descrição */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Descrição / Observação</label>
                <textarea
                  name="descricao" value={form.descricao} onChange={handleChange} rows={2}
                  placeholder="Ex.: Abastecimento completo antes do passeio, nota fiscal nº 1234..."
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none"
                />
              </div>

              {/* Erro */}
              {erroForm && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-100 rounded-lg text-rose-600 text-sm">
                  <i className="fas fa-exclamation-circle shrink-0"></i>
                  {erroForm}
                </div>
              )}

              {/* Ações */}
              <div className="flex justify-end gap-3 pt-1">
                <button type="button" onClick={fecharModal}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors text-sm">
                  Cancelar
                </button>
                <button type="submit" disabled={salvando}
                  className="gradient-btn text-white px-6 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 disabled:opacity-60">
                  <i className={`fas ${salvando ? 'fa-spinner fa-spin' : editandoId ? 'fa-save' : 'fa-plus'}`}></i>
                  {salvando ? 'Salvando...' : editandoId ? 'Salvar Alterações' : 'Registrar Custo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal Confirmar Exclusão ── */}
      {confirmarDel && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-7 text-center">
            <div className="w-14 h-14 rounded-full bg-rose-100 flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-trash-alt text-rose-500 text-xl"></i>
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">Excluir este registro?</h3>
            <p className="text-sm text-slate-500 mb-7">Esta ação não pode ser desfeita.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmarDel(null)}
                className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium hover:bg-slate-50 transition-colors text-sm">
                Cancelar
              </button>
              <button onClick={() => excluir(confirmarDel)}
                className="flex-1 px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-semibold transition-colors text-sm">
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
