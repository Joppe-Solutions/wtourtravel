import { useState, useEffect, useRef } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { maskCPF, maskTelefone } from '../masks';
import { obterIniciais } from '../utils';

const FORM_VAZIO = {
  nome: '', cpf: '', email: '', telefone: '', dataNascimento: '', dataAdmissao: '',
  cargoId: '', salario: '', status: 'Ativo', endereco: '',
  tipoContratacao: '', salarioMensal: '', valorDiaria: '', ctps: '', serieCTPS: '', pis: '',
};

const TIPOS_CONTRATACAO = [
  'CLT',
  'CLT (Experiência)',
  'PJ (Pessoa Jurídica)',
  'MEI (Microempreendedor Individual)',
  'Autônomo',
  'Estagiário',
  'Jovem Aprendiz',
  'Temporário',
  'Terceirizado',
  'Cooperado',
  'Intermitente',
];

// Tipos que exibem os campos extras de CLT
const TIPOS_CLT = ['CLT', 'CLT (Experiência)'];

const STATUS_BADGE = {
  Ativo:    'bg-emerald-100 text-emerald-700',
  Inativo:  'bg-slate-100 text-slate-500',
  Afastado: 'bg-amber-100 text-amber-700',
};

const ITENS_POR_PAGINA = 10;

export default function Funcionarios() {
  const [funcionarios, setFuncionarios] = useState([]);
  const [cargos, setCargos] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const formRef = useRef(null);

  // Busca e paginação
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);

  useEffect(() => {
    carregarFuncionarios();
    carregarCargos();
  }, []);

  async function carregarFuncionarios() {
    const dados = await listar('funcionarios');
    setFuncionarios(dados);
  }

  async function carregarCargos() {
    const dados = await listar('cargos');
    setCargos(dados);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    let valorFinal = value;
    if (name === 'cpf')      valorFinal = maskCPF(value);
    if (name === 'telefone') valorFinal = maskTelefone(value);
    setForm({ ...form, [name]: valorFinal });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (editandoId) {
      await atualizar('funcionarios', editandoId, form);
    } else {
      await criar('funcionarios', form);
    }
    limparFormulario();
    carregarFuncionarios();
  }

  function handleEditar(f) {
    setForm({
      nome:            f.nome,
      cpf:             f.cpf,
      email:           f.email,
      telefone:        f.telefone        || '',
      dataNascimento:  f.dataNascimento  ? f.dataNascimento.substring(0, 10)  : '',
      dataAdmissao:    f.dataAdmissao    ? f.dataAdmissao.substring(0, 10)    : '',
      cargoId:         f.cargoId         ?? '',
      salario:         f.salario         ?? '',
      status:          f.status          || 'Ativo',
      endereco:        f.endereco        || '',
      tipoContratacao: f.tipoContratacao || '',
      salarioMensal:   f.salarioMensal   ?? '',
      valorDiaria:     f.valorDiaria     ?? '',
      ctps:            f.ctps            || '',
      serieCTPS:       f.serieCTPS       || '',
      pis:             f.pis             || '',
    });
    setEditandoId(f.id);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  async function handleExcluir(id) {
    await excluir('funcionarios', id);
    carregarFuncionarios();
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setEditandoId(null);
  }

  // Exibe campos CLT apenas para os tipos correspondentes
  const isCLT = TIPOS_CLT.includes(form.tipoContratacao);

  // Filtro e paginação
  const funcionariosFiltrados = funcionarios.filter((f) =>
    `${f.nome} ${f.email} ${f.cargo?.nome || ''} ${f.tipoContratacao || ''}`.toLowerCase()
      .includes(busca.toLowerCase())
  );
  const totalPaginas   = Math.max(1, Math.ceil(funcionariosFiltrados.length / ITENS_POR_PAGINA));
  const paginaAtual    = Math.min(pagina, totalPaginas);
  const inicio         = (paginaAtual - 1) * ITENS_POR_PAGINA;
  const funcionariosPagina = funcionariosFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA);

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
            <i className="fas fa-user-tie text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Cadastro de Funcionários</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {/* Nome / CPF / E-mail */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome <span className="text-rose-500">*</span></label>
              <input name="nome" value={form.nome} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CPF <span className="text-rose-500">*</span></label>
              <input name="cpf" placeholder="000.000.000-00" value={form.cpf} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">E-mail <span className="text-rose-500">*</span></label>
              <input name="email" type="email" value={form.email} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Telefone / Dt. Nascimento / Dt. Admissão */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
              <input name="telefone" placeholder="(00) 00000-0000" value={form.telefone} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Data de nascimento</label>
              <input name="dataNascimento" type="date" value={form.dataNascimento} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Data de admissão <span className="text-rose-500">*</span></label>
              <input name="dataAdmissao" type="date" value={form.dataAdmissao} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Cargo / Salário / Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cargo <span className="text-rose-500">*</span></label>
              <select name="cargoId" value={form.cargoId} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                {cargos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Salário (R$)</label>
              <input name="salario" type="number" step="0.01" value={form.salario} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select name="status" value={form.status} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="Ativo">Ativo</option>
                <option value="Inativo">Inativo</option>
                <option value="Afastado">Afastado</option>
              </select>
            </div>
          </div>

          {/* Tipo de Contratação */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de contratação</label>
              <select name="tipoContratacao" value={form.tipoContratacao} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                {TIPOS_CONTRATACAO.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          {/* Campos exclusivos CLT — exibidos condicionalmente */}
          {isCLT && (
            <>
              <div className="border-t pt-4">
                <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider mb-4">
                  <i className="fas fa-id-card mr-1"></i> Dados CLT
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Salário mensal (R$)</label>
                    <input name="salarioMensal" type="number" step="0.01" value={form.salarioMensal} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Valor da diária (R$)</label>
                    <input name="valorDiaria" type="number" step="0.01" value={form.valorDiaria} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">PIS</label>
                    <input name="pis" placeholder="000.00000.00-0" value={form.pis} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">CTPS</label>
                    <input name="ctps" placeholder="Nº da Carteira de Trabalho" value={form.ctps} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Série da CTPS</label>
                    <input name="serieCTPS" placeholder="Ex: 0001" value={form.serieCTPS} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Endereço */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Endereço</label>
            <input name="endereco" value={form.endereco} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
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
            <h3 className="text-lg font-bold text-slate-800">Funcionários Cadastrados</h3>
            <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              {funcionariosFiltrados.length} {funcionariosFiltrados.length === 1 ? 'Registro' : 'Registros'}
            </span>
          </div>
          {/* Busca */}
          <div className="relative">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
            <input
              type="text"
              placeholder="Buscar por nome, e-mail, cargo ou tipo de contratação..."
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
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Cargo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">E-mail</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Contratação</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {funcionariosPagina.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400 text-sm">
                    {busca ? 'Nenhum funcionário encontrado para esta busca.' : 'Nenhum funcionário cadastrado.'}
                  </td>
                </tr>
              ) : funcionariosPagina.map((f) => (
                <tr key={f.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold no-print">
                        {obterIniciais(f.nome)}
                      </div>
                      <span className="font-medium text-slate-700">{f.nome}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{f.cargo ? f.cargo.nome : '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{f.email}</td>
                  <td className="px-6 py-4 text-slate-600">{f.tipoContratacao || '-'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_BADGE[f.status] || 'bg-slate-100 text-slate-500'}`}>
                      {f.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEditar(f)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Editar">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button onClick={() => handleExcluir(f.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Excluir">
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
              Exibindo {inicio + 1}–{Math.min(inicio + ITENS_POR_PAGINA, funcionariosFiltrados.length)} de {funcionariosFiltrados.length} registros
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
