import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { obterIniciais } from '../utils';

const FORM_VAZIO = {
  nome: '', descricao: '', valor: '', ativo: true, ordem: '0',
};

export default function Extras() {
  const [extras, setExtras] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);

  useEffect(() => { carregarExtras(); }, []);

  async function carregarExtras() {
    setExtras(await listar('extras'));
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      valor: Number(form.valor) || 0,
      ordem: Number(form.ordem) || 0,
    };
    if (editandoId) {
      await atualizar('extras', editandoId, payload);
    } else {
      await criar('extras', payload);
    }
    limparFormulario();
    carregarExtras();
  }

  function handleEditar(item) {
    setForm({
      nome: item.nome,
      descricao: item.descricao || '',
      valor: item.valor ?? '',
      ativo: item.ativo ?? true,
      ordem: String(item.ordem ?? 0),
    });
    setEditandoId(item.id);
  }

  async function handleExcluir(id) {
    if (!window.confirm('Excluir este extra?')) return;
    await excluir('extras', id);
    carregarExtras();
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
            <i className="fas fa-plus-circle text-xl"></i>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-800">Cadastro de Extras</h2>
            <p className="text-sm text-slate-500">Itens opcionais para transfers (cadeirinha, wi-fi, água, etc.)</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome <span className="text-rose-500">*</span></label>
              <input name="nome" value={form.nome} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Valor (R$) <span className="text-rose-500">*</span></label>
              <input name="valor" type="number" step="0.01" min="0" value={form.valor} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ordem de exibição</label>
              <input name="ordem" type="number" min="0" value={form.ordem} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Descrição</label>
              <input name="descricao" value={form.descricao} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ativo</label>
              <select name="ativo" value={form.ativo} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value={true}>Sim</option>
                <option value={false}>Não</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3">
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
          <h3 className="text-lg font-bold text-slate-800">Extras cadastrados</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {extras.length} {extras.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Nome</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Valor</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Ordem</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {extras.map((item) => (
                <tr key={item.id} className="table-row-highlight">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold no-print">
                        {obterIniciais(item.nome)}
                      </div>
                      <div>
                        <span className="font-medium text-slate-700">{item.nome}</span>
                        {item.descricao && <p className="text-xs text-slate-500">{item.descricao}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">R$ {Number(item.valor || 0).toFixed(2)}</td>
                  <td className="px-6 py-4 text-slate-600">{item.ordem}</td>
                  <td className="px-6 py-4 text-slate-600">{item.ativo ? 'Ativo' : 'Inativo'}</td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEditar(item)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg" title="Editar">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button onClick={() => handleExcluir(item.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg" title="Excluir">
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
