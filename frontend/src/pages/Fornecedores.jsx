import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { maskCpfCnpj, maskTelefone, maskCEP } from '../masks';
import { ESTADOS_BRASIL, obterIniciais } from '../utils';

const FORM_VAZIO = {
  razaoSocial: '', nomeFantasia: '', cpfCnpj: '', tipoPessoa: 'Jurídica', tipo: '', inscricaoEstadual: '',
  email: '', telefone: '', contatoNome: '', contatoTelefone: '',
  endereco: '', cep: '', cidade: '', estado: '', site: '', observacoes: '',
  bancoCodigo: '', bancoNome: '', agencia: '', agenciaDigito: '',
  conta: '', contaDigito: '', tipoConta: '',
  pixChave: '', pixTipo: '',
  favorecidoNome: '', favorecidoCpfCnpj: '',
};

export default function Fornecedores() {
  const [fornecedores, setFornecedores] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);

  useEffect(() => { carregarFornecedores(); }, []);

  async function carregarFornecedores() {
    const dados = await listar('fornecedores');
    setFornecedores(dados);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    let valorFinal = value;
    if (name === 'cpfCnpj') valorFinal = maskCpfCnpj(value);
    if (name === 'telefone' || name === 'contatoTelefone') valorFinal = maskTelefone(value);
    if (name === 'cep') valorFinal = maskCEP(value);
    setForm({ ...form, [name]: valorFinal });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (editandoId) {
      await atualizar('fornecedores', editandoId, form);
    } else {
      await criar('fornecedores', form);
    }
    limparFormulario();
    carregarFornecedores();
  }

  function handleEditar(f) {
    setForm({
      razaoSocial: f.razaoSocial,
      nomeFantasia: f.nomeFantasia || '',
      cpfCnpj: f.cpfCnpj,
      tipoPessoa: f.tipoPessoa || 'Jurídica',
      tipo: f.tipo || '',
      inscricaoEstadual: f.inscricaoEstadual || '',
      email: f.email || '',
      telefone: f.telefone || '',
      contatoNome: f.contatoNome || '',
      contatoTelefone: f.contatoTelefone || '',
      endereco: f.endereco || '',
      cep: f.cep || '',
      cidade: f.cidade || '',
      estado: f.estado || '',
      site: f.site || '',
      observacoes: f.observacoes || '',
      bancoCodigo: f.bancoCodigo || '',
      bancoNome: f.bancoNome || '',
      agencia: f.agencia || '',
      agenciaDigito: f.agenciaDigito || '',
      conta: f.conta || '',
      contaDigito: f.contaDigito || '',
      tipoConta: f.tipoConta || '',
      pixChave: f.pixChave || '',
      pixTipo: f.pixTipo || '',
      favorecidoNome: f.favorecidoNome || '',
      favorecidoCpfCnpj: f.favorecidoCpfCnpj || '',
    });
    setEditandoId(f.id);
  }

  async function handleExcluir(id) {
    await excluir('fornecedores', id);
    carregarFornecedores();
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
            <i className="fas fa-building text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Cadastro de Fornecedores</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de pessoa</label>
              <select name="tipoPessoa" value={form.tipoPessoa} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="Física">Pessoa Física</option>
                <option value="Jurídica">Pessoa Jurídica</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Razão social <span className="text-rose-500">*</span></label>
              <input name="razaoSocial" value={form.razaoSocial} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome fantasia</label>
              <input name="nomeFantasia" value={form.nomeFantasia} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CPF/CNPJ <span className="text-rose-500">*</span></label>
              <input name="cpfCnpj" placeholder="000.000.000-00 ou 00.000.000/0000-00" value={form.cpfCnpj} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Categoria</label>
              <select name="tipo" value={form.tipo} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                <option value="Hotel">Hotel / Hospedagem</option>
                <option value="Restaurante">Restaurante</option>
                <option value="Transporte">Transporte</option>
                <option value="Passeio">Passeio / Atividade</option>
                <option value="Outro">Outro</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Inscrição estadual</label>
              <input name="inscricaoEstadual" value={form.inscricaoEstadual} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
              <input name="email" type="email" value={form.email} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
              <input name="telefone" placeholder="(00) 00000-0000" value={form.telefone} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Site</label>
              <input name="site" placeholder="https://" value={form.site} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contato responsável - nome</label>
              <input name="contatoNome" value={form.contatoNome} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contato responsável - telefone</label>
              <input name="contatoTelefone" placeholder="(00) 00000-0000" value={form.contatoTelefone} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Endereço</label>
            <input name="endereco" value={form.endereco} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CEP</label>
              <input name="cep" placeholder="00000-000" value={form.cep} onChange={handleChange}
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
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
            <textarea name="observacoes" rows="3" value={form.observacoes} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
          </div>

          {/* Dados Bancários */}
          <div className="border-t pt-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
                <i className="fas fa-university text-sm"></i>
              </div>
              <h3 className="text-base font-semibold text-slate-700">Dados Bancários</h3>
            </div>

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

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b flex justify-between items-center bg-white">
          <h3 className="text-lg font-bold text-slate-800">Fornecedores Cadastrados</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {fornecedores.length} {fornecedores.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Razão social</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tipo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">CPF/CNPJ</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Cidade</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fornecedores.map((f) => (
                <tr key={f.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold no-print">
                        {obterIniciais(f.razaoSocial)}
                      </div>
                      <span className="font-medium text-slate-700">{f.razaoSocial}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{f.tipoPessoa}</td>
                  <td className="px-6 py-4 text-slate-600 font-mono">{f.cpfCnpj}</td>
                  <td className="px-6 py-4 text-slate-600">{f.cidade || '-'}</td>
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
      </div>
    </>
  );
}