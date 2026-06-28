import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { maskCpfOuPassaporte, maskTelefone } from '../masks';
import { obterIniciais } from '../utils';
import ModalEscalaMotorista from '../components/motoristas/ModalEscalaMotorista';

// Mapa de cores para o badge de status
const STATUS_BADGE = {
  'Aprovado':      'bg-emerald-100 text-emerald-700',
  'Não Aprovado':  'bg-rose-100 text-rose-700',
  'Em Análise':    'bg-amber-100 text-amber-700',
  'Observação':    'bg-blue-100 text-blue-700',
};

const FORM_VAZIO = {
  nome: '', cnh: '', categoriaCnh: '', cnhValidade: '', cpf: '',
  dataNascimento: '', telefone: '', email: '', endereco: '',
  anosExperiencia: '', veiculoProprio: false, observacoes: '',
  tipoMotorista: '', statusCadastro: 'Em Análise',
  codigoAcesso: '', senhaApp: '', appAtivo: false,
  // Dados bancários
  bancoCodigo: '', bancoNome: '', agencia: '', agenciaDigito: '',
  conta: '', contaDigito: '', tipoConta: '',
  pixChave: '', pixTipo: '',
  favorecidoNome: '', favorecidoCpfCnpj: '',
};

export default function Motoristas() {
  const [motoristas, setMotoristas] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const [modalEscala, setModalEscala] = useState({ visivel: false, motorista: null });

  useEffect(() => { carregarMotoristas(); }, []);

  async function carregarMotoristas() {
    const dados = await listar('motoristas');
    setMotoristas(dados);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    let valorFinal = value;
    if (name === 'cpf') valorFinal = maskCpfOuPassaporte(value);
    if (name === 'telefone') valorFinal = maskTelefone(value);
    setForm({ ...form, [name]: valorFinal });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (editandoId) {
      await atualizar('motoristas', editandoId, form);
    } else {
      await criar('motoristas', form);
    }
    limparFormulario();
    carregarMotoristas();
  }

  function handleEditar(m) {
    setForm({
      nome:            m.nome,
      cnh:             m.cnh,
      categoriaCnh:    m.categoriaCnh    || '',
      cnhValidade:     m.cnhValidade     ? m.cnhValidade.substring(0, 10)     : '',
      cpf:             m.cpf             || '',
      dataNascimento:  m.dataNascimento  ? m.dataNascimento.substring(0, 10)  : '',
      telefone:        m.telefone        || '',
      email:           m.email           || '',
      endereco:        m.endereco        || '',
      anosExperiencia: m.anosExperiencia ?? '',
      veiculoProprio:  m.veiculoProprio  ?? false,
      observacoes:     m.observacoes     || '',
      tipoMotorista:   m.tipoMotorista   || '',
      statusCadastro:  m.statusCadastro  || 'Em Análise',
      // Dados bancários
      bancoCodigo:       m.bancoCodigo       || '',
      bancoNome:         m.bancoNome         || '',
      agencia:           m.agencia           || '',
      agenciaDigito:     m.agenciaDigito     || '',
      conta:             m.conta             || '',
      contaDigito:       m.contaDigito       || '',
      tipoConta:         m.tipoConta         || '',
      pixChave:          m.pixChave          || '',
      pixTipo:           m.pixTipo           || '',
      favorecidoNome:    m.favorecidoNome    || '',
      favorecidoCpfCnpj: m.favorecidoCpfCnpj || '',
      codigoAcesso: m.codigoAcesso || '',
      senhaApp: '',
      appAtivo: m.appAtivo ?? false,
    });
    setEditandoId(m.id);
  }

  async function handleExcluir(id) {
    await excluir('motoristas', id);
    carregarMotoristas();
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setEditandoId(null);
  }

  return (
    <>
      <div className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 mb-2 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-id-card text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Cadastro de Motoristas</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {/* ── Linha 1: Nome / CPF / CNH ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome <span className="text-rose-500">*</span></label>
              <input name="nome" value={form.nome} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CPF/Passaporte <span className="text-rose-500">*</span></label>
              <input name="cpf" placeholder="000.000.000-00 ou nº do passaporte" value={form.cpf} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Número da CNH <span className="text-rose-500">*</span></label>
              <input name="cnh" value={form.cnh} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* ── Linha 2: Categoria CNH / Validade CNH / Data Nasc. ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Categoria da CNH</label>
              <input name="categoriaCnh" placeholder="Ex: B, D" value={form.categoriaCnh} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Validade da CNH</label>
              <input name="cnhValidade" type="date" value={form.cnhValidade} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Data de nascimento</label>
              <input name="dataNascimento" type="date" value={form.dataNascimento} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* ── Linha 3: Telefone / E-mail / Anos de experiência ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
              <input name="telefone" placeholder="(00) 00000-0000" value={form.telefone} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
              <input name="email" type="email" value={form.email} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Anos de experiência</label>
              <input name="anosExperiencia" type="number" min="0" value={form.anosExperiencia} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* ── Linha 4: Tipo / Status / Veículo próprio / Endereço ── */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de motorista <span className="text-rose-500">*</span></label>
              <select name="tipoMotorista" value={form.tipoMotorista} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                <option value="Fixo">Fixo</option>
                <option value="Afiliado">Afiliado</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status do cadastro</label>
              <select name="statusCadastro" value={form.statusCadastro} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="Em Análise">Em Análise</option>
                <option value="Aprovado">Aprovado</option>
                <option value="Não Aprovado">Não Aprovado</option>
                <option value="Observação">Observação</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Possui veículo próprio</label>
              <select name="veiculoProprio" value={form.veiculoProprio} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value={false}>Não</option>
                <option value={true}>Sim</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Endereço</label>
              <input name="endereco" value={form.endereco} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* ── Observações ── */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
            <textarea name="observacoes" rows="3" value={form.observacoes} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
          </div>

          {/* ══════════════════════════════════════════
              DADOS BANCÁRIOS
          ══════════════════════════════════════════ */}
          <div className="border-t pt-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
                <i className="fas fa-university text-sm"></i>
              </div>
              <h3 className="text-base font-semibold text-slate-700">Dados Bancários</h3>
            </div>

            {/* Banco */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Cód. do banco</label>
                <input name="bancoCodigo" placeholder="Ex: 001" value={form.bancoCodigo} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Nome do banco</label>
                <input name="bancoNome" placeholder="Ex: Banco do Brasil" value={form.bancoNome} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>

            {/* Agência / Conta */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Agência</label>
                <input name="agencia" placeholder="0000" value={form.agencia} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Dígito agência</label>
                <input name="agenciaDigito" placeholder="0" value={form.agenciaDigito} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Conta</label>
                <input name="conta" placeholder="00000-0" value={form.conta} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Dígito conta</label>
                <input name="contaDigito" placeholder="0" value={form.contaDigito} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>

            {/* Tipo de conta / Favorecido */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de conta</label>
                <select name="tipoConta" value={form.tipoConta} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione</option>
                  <option value="Corrente">Conta Corrente</option>
                  <option value="Poupança">Conta Poupança</option>
                  <option value="Pagamento">Conta de Pagamento</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Favorecido (nome)</label>
                <input name="favorecidoNome" value={form.favorecidoNome} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">CPF/CNPJ do favorecido</label>
                <input name="favorecidoCpfCnpj" value={form.favorecidoCpfCnpj} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>

            {/* PIX */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 rounded-xl bg-emerald-50 border border-emerald-100">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  <i className="fas fa-qrcode text-emerald-500 mr-1"></i> Chave PIX
                </label>
                <input name="pixChave" placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória"
                  value={form.pixChave} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-emerald-200 bg-white input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo da chave PIX</label>
                <select name="pixTipo" value={form.pixTipo} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-emerald-200 bg-white input-focus transition-all">
                  <option value="">Selecione</option>
                  <option value="CPF">CPF</option>
                  <option value="CNPJ">CNPJ</option>
                  <option value="Email">E-mail</option>
                  <option value="Telefone">Telefone</option>
                  <option value="Aleatória">Chave aleatória</option>
                </select>
              </div>
            </div>
          </div>
          {/* ══ fim dados bancários ══ */}

          <div className="border border-indigo-100 rounded-xl p-4 bg-indigo-50/40 space-y-4">
            <h3 className="text-sm font-semibold text-indigo-800">
              <i className="fas fa-mobile-alt mr-2"></i> Acesso ao app do motorista
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Código de acesso</label>
                <input name="codigoAcesso" value={form.codigoAcesso} onChange={handleChange}
                  placeholder="Ex: MOT-001" className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white uppercase font-mono" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Senha do app {editandoId && <span className="text-slate-400 font-normal">(deixe vazio para manter)</span>}
                </label>
                <input name="senhaApp" type="password" value={form.senhaApp} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">App ativo</label>
                <select name="appAtivo" value={form.appAtivo} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white">
                  <option value={false}>Não</option>
                  <option value={true}>Sim</option>
                </select>
              </div>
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

      {/* ── Tabela de listagem ── */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b flex justify-between items-center bg-white">
          <h3 className="text-lg font-bold text-slate-800">Motoristas Cadastrados</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {motoristas.length} {motoristas.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Nome</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">CNH</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Categoria</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tipo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Telefone</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">App</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {motoristas.map((m) => (
                <tr key={m.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold no-print">
                        {obterIniciais(m.nome)}
                      </div>
                      <span className="font-medium text-slate-700">{m.nome}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600 font-mono">{m.cnh}</td>
                  <td className="px-6 py-4 text-slate-600">{m.categoriaCnh || '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{m.tipoMotorista || '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{m.telefone || '-'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_BADGE[m.statusCadastro] ?? 'bg-slate-100 text-slate-600'}`}>
                      {m.statusCadastro || 'Em Análise'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {m.appAtivo && m.codigoAcesso ? (
                      <span className="text-xs font-semibold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 font-mono">{m.codigoAcesso}</span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setModalEscala({ visivel: true, motorista: m })}
                        className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        title="Ver escala"
                      >
                        <i className="fas fa-calendar-alt"></i>
                      </button>
                      <button onClick={() => handleEditar(m)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Editar">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button onClick={() => handleExcluir(m.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Excluir">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ModalEscalaMotorista
        aberto={modalEscala.visivel}
        motorista={modalEscala.motorista}
        onFechar={() => setModalEscala({ visivel: false, motorista: null })}
      />
    </>
  );
}
