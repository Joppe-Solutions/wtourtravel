import { useState, useEffect, useRef } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { maskCEP } from '../masks';
import { ESTADOS_BRASIL, obterIniciais } from '../utils';

const FORM_VAZIO = {
  nome: '', descricao: '', endereco: '', bairro: '', cidade: '', estado: '', cep: '',
  categoria: '', duracao: '', nivelDificuldade: '', capacidadeMaxima: '',
  incluiTransporte: false, incluiGuia: false,
  valorAdulto: '', valorCrianca: '', valorIdoso: '',
  // Exclusivos de privativas
  valorAdultoEstrangeiro: '', valorCriancaEstrangeira: '', valorIdosoEstrangeiro: '',
  fornecedorId: '', observacoes: '',
  itinerariosVinculados: [],
};

const ITENS_POR_PAGINA = 10;

export default function Atracoes() {
  const [atracoes, setAtracoes] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [itinerariosDisponiveis, setItinerariosDisponiveis] = useState([]);
  const [itinerarioParaAdicionar, setItinerarioParaAdicionar] = useState('');
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState('compartilhado');
  const formRef = useRef(null);
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);

  useEffect(() => {
    carregarAtracoes();
    carregarFornecedores();
    carregarItinerarios();
  }, []);

  async function carregarAtracoes() {
    const dados = await listar('passeios');
    setAtracoes(dados);
  }

  async function carregarFornecedores() {
    const dados = await listar('fornecedores');
    setFornecedores(dados);
  }

  async function carregarItinerarios() {
    const dados = await listar('cadastro-itinerarios');
    setItinerariosDisponiveis((dados || []).filter(i => i.status === 'ativo'));
  }

  function handleChange(e) {
    const { name, value } = e.target;
    let valorFinal = value;
    if (name === 'cep') valorFinal = maskCEP(value);
    setForm({ ...form, [name]: valorFinal });
  }


  function handleAdicionarItinerario() {
    if (!itinerarioParaAdicionar) return;
    const it = itinerariosDisponiveis.find((x) => x.id === Number(itinerarioParaAdicionar));
    if (!it || form.itinerariosVinculados.some((x) => x.id === it.id)) return;
    setForm({ ...form, itinerariosVinculados: [...form.itinerariosVinculados, it] });
    setItinerarioParaAdicionar("");
  }

  function handleRemoverItinerario(indice) {
    setForm({ ...form, itinerariosVinculados: form.itinerariosVinculados.filter((_, i) => i !== indice) });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      tipo: abaAtiva,
      itinerariosVinculados: abaAtiva === 'privativo' ? form.itinerariosVinculados.map((it) => it.id) : [],
    };
    if (editandoId) {
      await atualizar('passeios', editandoId, payload);
    } else {
      await criar('passeios', payload);
    }
    limparFormulario();
    carregarAtracoes();
  }

  function handleEditar(a) {
    const itObjs = (a.passeioItinerarioItens || []).map(pi => pi.itinerario).filter(Boolean);
    setForm({
      nome: a.nome,
      descricao: a.descricao || '',
      endereco: a.endereco,
      bairro: a.bairro,
      cidade: a.cidade,
      estado: a.estado || '',
      cep: a.cep || '',
      categoria: a.categoria || '',
      duracao: a.duracao || '',
      nivelDificuldade: a.nivelDificuldade || '',
      capacidadeMaxima: a.capacidadeMaxima ?? '',
      incluiTransporte: a.incluiTransporte ?? false,
      incluiGuia: a.incluiGuia ?? false,
      valorAdulto: a.valorAdulto ?? '',
      valorCrianca: a.valorCrianca ?? '',
      valorIdoso: a.valorIdoso ?? '',
      valorAdultoEstrangeiro: a.valorAdultoEstrangeiro ?? '',
      valorCriancaEstrangeira: a.valorCriancaEstrangeira ?? '',
      valorIdosoEstrangeiro: a.valorIdosoEstrangeiro ?? '',
      fornecedorId: a.fornecedorId ?? '',
      observacoes: a.observacoes || '',
      itinerariosVinculados: itObjs,
    });
    setAbaAtiva(a.tipo === 'privativo' ? 'privativo' : 'compartilhado');
    setEditandoId(a.id);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  async function handleExcluir(id) {
    await excluir('passeios', id);
    carregarAtracoes();
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setEditandoId(null);
  }

  function mudarAba(aba) {
    if (aba === abaAtiva) return;
    setAbaAtiva(aba);
    setPagina(1);
    // Preserva campos comuns, limpa os exclusivos da aba de origem
    if (!editandoId) {
      setForm(prev => ({
        ...FORM_VAZIO,
        nome: prev.nome,
        descricao: prev.descricao,
        endereco: prev.endereco,
        bairro: prev.bairro,
        cidade: prev.cidade,
        estado: prev.estado,
        cep: prev.cep,
        categoria: prev.categoria,
        duracao: prev.duracao,
        nivelDificuldade: prev.nivelDificuldade,
        capacidadeMaxima: prev.capacidadeMaxima,
        incluiTransporte: prev.incluiTransporte,
        incluiGuia: prev.incluiGuia,
        valorAdulto: prev.valorAdulto,
        valorCrianca: prev.valorCrianca,
        valorIdoso: prev.valorIdoso,
        fornecedorId: prev.fornecedorId,
        observacoes: prev.observacoes,
      }));
    }
  }

  const atracoesFiltradas = atracoes.filter((a) =>
    (a.tipo || 'compartilhado') === abaAtiva &&
    `${a.nome} ${a.cidade || ''} ${a.categoria || ''}`.toLowerCase().includes(busca.toLowerCase())
  );
  const totalPaginas = Math.max(1, Math.ceil(atracoesFiltradas.length / ITENS_POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
  const atracoesPagina = atracoesFiltradas.slice(inicio, inicio + ITENS_POR_PAGINA);

  function handleBusca(e) {
    setBusca(e.target.value);
    setPagina(1);
  }

  const inputCls = "w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all";
  const labelCls = "block text-sm font-medium text-slate-700 mb-1";

  return (
    <>
      <div ref={formRef} className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        {/* Cabeçalho */}
        <div className="flex items-center gap-3 mb-2 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-umbrella-beach text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Cadastro de Atrações</h2>
        </div>

        {/* Seletor de tipo (abas) */}
        <div className="flex gap-2 mt-5">
          <button
            type="button"
            onClick={() => mudarAba('compartilhado')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all border
              ${abaAtiva === 'compartilhado'
                ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            <i className="fas fa-users"></i> Compartilhada
          </button>
          <button
            type="button"
            onClick={() => mudarAba('privativo')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all border
              ${abaAtiva === 'privativo'
                ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            <i className="fas fa-user-lock"></i> Privativa
          </button>
        </div>

        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {/* Nome + Categoria */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelCls}>Nome <span className="text-rose-500">*</span></label>
              <input name="nome" placeholder="Ex: Cristo Redentor" value={form.nome} onChange={handleChange} required className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Categoria</label>
              <select name="categoria" value={form.categoria} onChange={handleChange} className={inputCls}>
                <option value="">Selecione</option>
                <option value="Natureza">Natureza</option>
                <option value="Histórico/Cultural">Histórico/Cultural</option>
                <option value="Aventura">Aventura</option>
                <option value="Praia">Praia</option>
                <option value="Urbano">Urbano</option>
                <option value="Gastronômico">Gastronômico</option>
                <option value="Outro">Outro</option>
              </select>
            </div>
          </div>

          {/* NET Brasileiro */}
          <div className="grid grid-net grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className={labelCls}>NET Adulto Brasileiro (R$) <span className="text-rose-500">*</span></label>
              <input name="valorAdulto" type="number" step="0.01" placeholder="Ex: 500.00"
                value={form.valorAdulto} onChange={handleChange} required className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>NET Criança Brasileira (R$)</label>
              <input name="valorCrianca" type="number" step="0.01" value={form.valorCrianca} onChange={handleChange} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>NET Idoso Brasileiro (R$)</label>
              <input name="valorIdoso" type="number" step="0.01" value={form.valorIdoso} onChange={handleChange} className={inputCls} />
            </div>
          </div>

          {/* NET Estrangeiro — exclusivo da aba Privativa, posicionado logo abaixo dos NET brasileiros */}
          {abaAtiva === 'privativo' && (
            <div className="grid grid-net grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className={labelCls}>NET Adulto Estrangeiro (R$)</label>
                <input name="valorAdultoEstrangeiro" type="number" step="0.01" placeholder="Ex: 80.00"
                  value={form.valorAdultoEstrangeiro} onChange={handleChange} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>NET Criança Estrangeira (R$)</label>
                <input name="valorCriancaEstrangeira" type="number" step="0.01"
                  value={form.valorCriancaEstrangeira} onChange={handleChange} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>NET Idoso Estrangeiro (R$)</label>
                <input name="valorIdosoEstrangeiro" type="number" step="0.01"
                  value={form.valorIdosoEstrangeiro} onChange={handleChange} className={inputCls} />
              </div>
            </div>
          )}

          {/* Locais Visitados — Itinerário (exclusivo da aba Privativa) */}
          {abaAtiva === 'privativo' && (
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Locais Visitados — Itinerário
              </p>
              <div className="flex gap-3 mb-3">
                <select value={itinerarioParaAdicionar} onChange={(e) => setItinerarioParaAdicionar(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione um local / ponto do itinerário</option>
                  {itinerariosDisponiveis.map((it) => (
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
              {form.itinerariosVinculados.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50 border-b">
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">#</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Local / Ponto do Itinerário</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Classificação</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Descrição</th>
                        <th className="px-4 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {form.itinerariosVinculados.map((it, i) => (
                        <tr key={`it-${it.id}-${i}`} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-2 text-slate-400 text-xs font-mono">{i + 1}</td>
                          <td className="px-4 py-2 text-slate-700 font-medium">{it.nome}</td>
                          <td className="px-4 py-2">
                            {it.classificacao ? (
                              <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{it.classificacao}</span>
                            ) : '—'}
                          </td>
                          <td className="px-4 py-2 text-slate-500 text-sm">{it.descricao || '—'}</td>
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
          )}

          {/* Endereço */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <label className={labelCls}>Endereço <span className="text-rose-500">*</span></label>
              <input name="endereco" placeholder="Ex: Rua Cosme Velho, 513" value={form.endereco} onChange={handleChange} required className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Bairro <span className="text-rose-500">*</span></label>
              <input name="bairro" placeholder="Ex: Cosme Velho" value={form.bairro} onChange={handleChange} required className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className={labelCls}>Cidade/Município <span className="text-rose-500">*</span></label>
              <input name="cidade" placeholder="Ex: Rio de Janeiro" value={form.cidade} onChange={handleChange} required className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Estado (UF)</label>
              <select name="estado" value={form.estado} onChange={handleChange} className={inputCls}>
                <option value="">Selecione</option>
                {ESTADOS_BRASIL.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>CEP</label>
              <input name="cep" placeholder="00000-000" value={form.cep} onChange={handleChange} className={inputCls} />
            </div>
          </div>

          {/* Duração / Dificuldade / Capacidade */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className={labelCls}>Duração (horas)</label>
              <input name="duracao" type="number" min="0" step="0.5" placeholder="Ex: 2.5" value={form.duracao} onChange={handleChange} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Nível de dificuldade</label>
              <select name="nivelDificuldade" value={form.nivelDificuldade} onChange={handleChange} className={inputCls}>
                <option value="">Selecione</option>
                <option value="Fácil">Fácil</option>
                <option value="Moderado">Moderado</option>
                <option value="Difícil">Difícil</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Capacidade máxima</label>
              <input name="capacidadeMaxima" type="number" min="0" value={form.capacidadeMaxima} onChange={handleChange} className={inputCls} />
            </div>
          </div>

          {/* Transporte / Guia / Fornecedor */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className={labelCls}>Inclui transporte</label>
              <select name="incluiTransporte" value={form.incluiTransporte} onChange={handleChange} className={inputCls}>
                <option value={false}>Não</option>
                <option value={true}>Sim</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Inclui guia</label>
              <select name="incluiGuia" value={form.incluiGuia} onChange={handleChange} className={inputCls}>
                <option value={false}>Não</option>
                <option value={true}>Sim</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Fornecedor responsável</label>
              <select name="fornecedorId" value={form.fornecedorId} onChange={handleChange} className={inputCls}>
                <option value="">Sem fornecedor vinculado</option>
                {fornecedores.map((f) => (
                  <option key={f.id} value={f.id}>{f.nomeFantasia || f.razaoSocial}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Descrição / Observações */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelCls}>Descrição</label>
              <textarea name="descricao" rows="3" value={form.descricao} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
            </div>
            <div>
              <label className={labelCls}>Observações</label>
              <textarea name="observacoes" rows="3" value={form.observacoes} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button type="submit" className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold text-lg flex items-center gap-2">
              <i className="fas fa-save"></i> {editandoId ? 'Salvar alterações' : 'Cadastrar'}
            </button>
            {editandoId && (
              <button type="button" onClick={limparFormulario}
                className="bg-slate-100 text-slate-700 px-8 py-3 rounded-xl font-semibold text-lg hover:bg-slate-200 transition-colors">
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Tabela de registros */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b bg-white space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-800">Atrações Cadastradas</h3>
            <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              {atracoesFiltradas.length} {atracoesFiltradas.length === 1 ? 'Registro' : 'Registros'}
            </span>
          </div>
          <div className="relative">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
            <input
              type="text"
              placeholder="Buscar por nome, cidade, categoria ou tipo..."
              value={busca}
              onChange={handleBusca}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Nome</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tipo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Categoria</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Duração</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Fornecedor</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">NET Adulto BR</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">NET Criança BR</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">NET Idoso BR</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {atracoesPagina.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-8 text-center text-slate-400 text-sm">
                    {busca ? 'Nenhuma atração encontrada para esta busca.' : 'Nenhuma atração cadastrada.'}
                  </td>
                </tr>
              ) : atracoesPagina.map((a) => (
                <tr key={a.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold no-print">
                        {obterIniciais(a.nome)}
                      </div>
                      <span className="font-medium text-slate-700">{a.nome}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {a.tipo === 'privativo' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                        <i className="fas fa-user-lock text-[10px]"></i> Privativa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <i className="fas fa-users text-[10px]"></i> Compartilhada
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {a.categoria ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {a.categoria}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {a.duracao != null && a.duracao !== '' ? `${a.duracao}h` : '-'}
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {a.fornecedorId !== null ? (a.fornecedor?.nomeFantasia || '-') : '-'}
                  </td>
                  <td className="px-6 py-4 text-slate-600">{a.valorAdulto !== null ? `R$ ${a.valorAdulto}` : '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{a.valorCrianca !== null ? `R$ ${a.valorCrianca}` : '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{a.valorIdoso !== null ? `R$ ${a.valorIdoso}` : '-'}</td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEditar(a)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Editar">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button onClick={() => handleExcluir(a.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Excluir">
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
          <div className="p-4 border-t flex items-center justify-between bg-white">
            <p className="text-xs text-slate-500">
              Exibindo {inicio + 1}–{Math.min(inicio + ITENS_POR_PAGINA, atracoesFiltradas.length)} de {atracoesFiltradas.length} registros
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                disabled={paginaAtual === 1}
                className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <i className="fas fa-chevron-left"></i>
              </button>
              {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setPagina(n)}
                  className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                    n === paginaAtual
                      ? 'bg-indigo-600 border-indigo-600 text-white font-semibold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                disabled={paginaAtual === totalPaginas}
                className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <i className="fas fa-chevron-right"></i>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}