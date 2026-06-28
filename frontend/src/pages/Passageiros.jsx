import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { maskCpfOuPassaporte, maskTelefone, maskCEP } from '../masks';
import { ESTADOS_BRASIL, obterIniciais } from '../utils';

const IDIOMAS_COMUNS = ['Português', 'Inglês', 'Espanhol', 'Francês', 'Alemão', 'Italiano', 'Mandarim', 'Japonês', 'Outro'];

// ✅ Opções dos novos campos
const ORIGENS = ['Site/Web', 'Cadastro Direto', 'Indicacao', 'Agencia Parceira', 'Rede Sociais', 'Outros'];
const STATUS_OPTIONS = ['Ativo', 'Inativo'];
const STATUS_VIP_OPTIONS = ['Padrao', 'Vip'];

const FORM_VAZIO = {
  nome: '', email: '', telefone: '', cpf: '', rg: '', genero: '',
  nacionalidade: 'Brasileira', idioma: '', dataNascimento: '', endereco: '',
  cep: '', cidade: '', estado: '',
  contatoEmergenciaNome: '', contatoEmergenciaTelefone: '', observacoes: '',
  // ✅ Novos campos
  origem: 'Cadastro Direto',
  status: 'Ativo',
  statusVip: 'Padrao',
};

// ✅ Badge visual para Status VIP
function BadgeVip({ valor }) {
  if (valor === 'Vip') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-700">
        <i className="fas fa-star text-amber-500"></i> VIP
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500">
      Padrão
    </span>
  );
}

// ✅ Badge visual para Status
function BadgeStatus({ valor }) {
  const ativo = valor === 'Ativo';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${ativo ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-500'}`}>
      {ativo ? 'Ativo' : 'Inativo'}
    </span>
  );
}

export default function Passageiros() {
  const [passageiros, setPassageiros] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);

  useEffect(() => { carregarPassageiros(); }, []);

  async function carregarPassageiros() {
    const dados = await listar('passageiros');
    setPassageiros(dados);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    let valorFinal = value;
    if (name === 'cpf') valorFinal = maskCpfOuPassaporte(value);
    if (name === 'telefone' || name === 'contatoEmergenciaTelefone') valorFinal = maskTelefone(value);
    if (name === 'cep') valorFinal = maskCEP(value);
    setForm({ ...form, [name]: valorFinal });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (editandoId) {
      await atualizar('passageiros', editandoId, form);
    } else {
      await criar('passageiros', form);
    }
    limparFormulario();
    carregarPassageiros();
  }

  function handleEditar(p) {
    setForm({
      nome: p.nome,
      email: p.email || '',
      telefone: p.telefone || '',
      cpf: p.cpf,
      rg: p.rg || '',
      genero: p.genero || '',
      nacionalidade: p.nacionalidade || 'Brasileira',
      idioma: p.idioma || '',
      dataNascimento: p.dataNascimento ? p.dataNascimento.substring(0, 10) : '',
      endereco: p.endereco || '',
      cep: p.cep || '',
      cidade: p.cidade || '',
      estado: p.estado || '',
      contatoEmergenciaNome: p.contatoEmergenciaNome || '',
      contatoEmergenciaTelefone: p.contatoEmergenciaTelefone || '',
      observacoes: p.observacoes || '',
      // ✅ Novos campos
      origem:    p.origem    || 'Cadastro Direto',
      status:    p.status    || 'Ativo',
      statusVip: p.statusVip || 'Padrao',
    });
    setEditandoId(p.id);
  }

  async function handleExcluir(id) {
    await excluir('passageiros', id);
    carregarPassageiros();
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
            <i className="fas fa-user-plus text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Cadastro de Clientes</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          {/* Linha 1 — Nome, E-mail, Telefone */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome completo <span className="text-rose-500">*</span></label>
              <input name="nome" placeholder="Digite o nome completo" value={form.nome} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
              <input name="email" type="email" placeholder="exemplo@email.com" value={form.email} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
              <input name="telefone" placeholder="(00) 00000-0000" value={form.telefone} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Linha 2 — CPF, RG, Gênero */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CPF/Passaporte <span className="text-rose-500">*</span></label>
              <input name="cpf" placeholder="000.000.000-00 ou nº do passaporte" value={form.cpf} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">RG</label>
              <input name="rg" value={form.rg} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Gênero</label>
              <select name="genero" value={form.genero} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                <option value="Feminino">Feminino</option>
                <option value="Masculino">Masculino</option>
                <option value="Outro">Outro</option>
                <option value="Prefiro não informar">Prefiro não informar</option>
              </select>
            </div>
          </div>

          {/* Linha 3 — Nacionalidade, Idioma, Data de Nascimento */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nacionalidade</label>
              <input name="nacionalidade" value={form.nacionalidade} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Idioma</label>
              <select name="idioma" value={form.idioma} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                {IDIOMAS_COMUNS.map((idioma) => <option key={idioma} value={idioma}>{idioma}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Data de nascimento</label>
              <input name="dataNascimento" type="date" value={form.dataNascimento} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* ✅ Linha 4 — Origem, Status, Status VIP (NOVOS CAMPOS) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Origem</label>
              <select name="origem" value={form.origem} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                {ORIGENS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select name="status" value={form.status} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status VIP</label>
              <select name="statusVip" value={form.statusVip} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                {STATUS_VIP_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Linha 5 — CEP, Endereço */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CEP</label>
              <input name="cep" placeholder="00000-000" value={form.cep} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Endereço</label>
              <input name="endereco" placeholder="Rua, número, bairro..." value={form.endereco} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Linha 6 — Cidade, Estado */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

          {/* Linha 7 — Contato de emergência */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contato de emergência - nome</label>
              <input name="contatoEmergenciaNome" value={form.contatoEmergenciaNome} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contato de emergência - telefone</label>
              <input name="contatoEmergenciaTelefone" placeholder="(00) 00000-0000" value={form.contatoEmergenciaTelefone} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Linha 8 — Observações */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
            <textarea name="observacoes" rows="3" value={form.observacoes} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
          </div>

          {/* Botões */}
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

      {/* Tabela de listagem */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b flex justify-between items-center bg-white">
          <h3 className="text-lg font-bold text-slate-800">Passageiros Cadastrados</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {passageiros.length} {passageiros.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Nome</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">E-mail</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">CPF/Passaporte</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Idioma</th>
                {/* ✅ Novas colunas na tabela */}
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Origem</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">VIP</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {passageiros.map((p) => (
                <tr key={p.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold no-print">
                        {obterIniciais(p.nome)}
                      </div>
                      <span className="font-medium text-slate-700">{p.nome}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{p.email || '-'}</td>
                  <td className="px-6 py-4 text-slate-600 font-mono">{p.cpf}</td>
                  <td className="px-6 py-4 text-slate-600">{p.idioma || '-'}</td>
                  {/* ✅ Novas células */}
                  <td className="px-6 py-4 text-slate-600 text-sm">{p.origem || '-'}</td>
                  <td className="px-6 py-4"><BadgeStatus valor={p.status} /></td>
                  <td className="px-6 py-4"><BadgeVip valor={p.statusVip} /></td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEditar(p)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Editar">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button onClick={() => handleExcluir(p.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Excluir">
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
