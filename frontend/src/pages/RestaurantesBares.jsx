import { useState, useEffect, useRef } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { maskTelefone, maskCEP } from '../masks';
import { ESTADOS_BRASIL, obterIniciais } from '../utils';

const FORM_VAZIO = {
  nome: '', tipo: '', endereco: '', bairro: '', cidade: '', estado: '', cep: '',
  telefone: '', email: '', valorAdulto: '', valorCrianca: '', valorIdoso: '',
  capacidade: '', tipoCozinha: '', horarioFuncionamento: '', observacoes: '',
  ativo: true,
};

const ITENS_POR_PAGINA = 10;

export default function RestaurantesBares() {
  const [restaurantes, setRestaurantes] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const formRef = useRef(null);
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);

  useEffect(() => { carregarRestaurantes(); }, []);

  async function carregarRestaurantes() {
    const dados = await listar('restaurantes');
    setRestaurantes(dados);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    let valorFinal = value;
    if (name === 'telefone') valorFinal = maskTelefone(value);
    if (name === 'cep') valorFinal = maskCEP(value);
    setForm({ ...form, [name]: valorFinal });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (editandoId) {
      await atualizar('restaurantes', editandoId, form);
    } else {
      await criar('restaurantes', form);
    }
    limparFormulario();
    carregarRestaurantes();
  }

  function handleEditar(r) {
    setForm({
      nome:                 r.nome,
      tipo:                 r.tipo                 || '',
      endereco:             r.endereco             || '',
      bairro:               r.bairro               || '',
      cidade:               r.cidade               || '',
      estado:               r.estado               || '',
      cep:                  r.cep                  || '',
      telefone:             r.telefone             || '',
      email:                r.email                || '',
      valorAdulto:          r.valorAdulto          ?? '',
      valorCrianca:         r.valorCrianca         ?? '',
      valorIdoso:           r.valorIdoso           ?? '',
      capacidade:           r.capacidade           ?? '',
      tipoCozinha:          r.tipoCozinha          || '',
      horarioFuncionamento: r.horarioFuncionamento || '',
      observacoes:          r.observacoes          || '',
      ativo:                r.ativo                ?? true,
    });
    setEditandoId(r.id);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  async function handleExcluir(id) {
    await excluir('restaurantes', id);
    carregarRestaurantes();
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setEditandoId(null);
  }

  // Filtro e paginação
  const restaurantesFiltrados = restaurantes.filter((r) =>
    `${r.nome} ${r.cidade || ''} ${r.tipo || ''}`.toLowerCase().includes(busca.toLowerCase())
  );
  const totalPaginas  = Math.max(1, Math.ceil(restaurantesFiltrados.length / ITENS_POR_PAGINA));
  const paginaAtual   = Math.min(pagina, totalPaginas);
  const inicio        = (paginaAtual - 1) * ITENS_POR_PAGINA;
  const restaurantesPagina = restaurantesFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA);

  function handleBusca(e) {
    setBusca(e.target.value);
    setPagina(1);
  }

  return (
    <>
      {/* ── Formulário ── */}
      <div ref={formRef} className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 mb-2 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-utensils text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Cadastro de Restaurantes/Bares</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {/* Nome / Tipo / Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome <span className="text-rose-500">*</span></label>
              <input name="nome" value={form.nome} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
              <select name="tipo" value={form.tipo} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                <option value="Restaurante">Restaurante</option>
                <option value="Bar">Bar</option>
                <option value="Ambos">Restaurante e Bar</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select name="ativo" value={form.ativo} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value={true}>Ativo</option>
                <option value={false}>Inativo</option>
              </select>
            </div>
          </div>

          {/* Valores */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Valor por adulto (R$)</label>
              <input name="valorAdulto" type="number" step="0.01" value={form.valorAdulto} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Valor por criança (R$)</label>
              <input name="valorCrianca" type="number" step="0.01" value={form.valorCrianca} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Valor por idoso (R$)</label>
              <input name="valorIdoso" type="number" step="0.01" value={form.valorIdoso} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Tipo cozinha / Capacidade / Horário */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de cozinha</label>
              <input name="tipoCozinha" placeholder="Ex: Brasileira, Italiana" value={form.tipoCozinha} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Capacidade (lugares)</label>
              <input name="capacidade" type="number" min="0" value={form.capacidade} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Horário de funcionamento</label>
              <input name="horarioFuncionamento" placeholder="Ex: 12h às 23h" value={form.horarioFuncionamento} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Telefone / E-mail */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
              <input name="telefone" placeholder="(00) 00000-0000" value={form.telefone} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
              <input name="email" type="email" value={form.email} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Endereço */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Endereço</label>
            <input name="endereco" value={form.endereco} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>

          {/* Bairro / Cidade / Estado / CEP */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Bairro</label>
              <input name="bairro" value={form.bairro} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cidade</label>
              <input name="cidade" value={form.cidade} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Estado (UF)</label>
              <select name="estado" value={form.estado} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                {ESTADOS_BRASIL.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CEP</label>
              <input name="cep" placeholder="00000-000" value={form.cep} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Observações */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
            <textarea name="observacoes" rows="3" value={form.observacoes} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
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

      {/* ── Listagem ── */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b bg-white space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-800">Restaurantes/Bares Cadastrados</h3>
            <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              {restaurantesFiltrados.length} {restaurantesFiltrados.length === 1 ? 'Registro' : 'Registros'}
            </span>
          </div>
          {/* Busca */}
          <div className="relative">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
            <input
              type="text"
              placeholder="Buscar por nome, cidade ou tipo..."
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
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Cidade</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Valor adulto</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {restaurantesPagina.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400 text-sm">
                    {busca ? 'Nenhum registro encontrado para esta busca.' : 'Nenhum restaurante/bar cadastrado.'}
                  </td>
                </tr>
              ) : restaurantesPagina.map((r) => (
                <tr key={r.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold no-print">
                        {obterIniciais(r.nome)}
                      </div>
                      <span className="font-medium text-slate-700">{r.nome}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{r.tipo || '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{r.cidade || '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{r.valorAdulto !== null ? `R$ ${r.valorAdulto}` : '-'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${r.ativo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {r.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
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

        {/* Paginação */}
        {totalPaginas > 1 && (
          <div className="p-4 border-t flex items-center justify-between bg-white">
            <p className="text-xs text-slate-500">
              Exibindo {inicio + 1}–{Math.min(inicio + ITENS_POR_PAGINA, restaurantesFiltrados.length)} de {restaurantesFiltrados.length} registros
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
