import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { obterIniciais } from '../utils';

const TIPOS_PARCEIRO = ['OTA', 'Hotel', 'Agência', 'Outro'];

const FORM_VAZIO = {
  nome: '', tipo: 'OTA', codigo: '', email: '', telefone: '', observacao: '', ativo: true,
};

export default function Parceiros() {
  const [parceiros, setParceiros] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);

  useEffect(() => { carregarParceiros(); }, []);

  async function carregarParceiros() {
    setParceiros(await listar('parceiros'));
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (editandoId) {
      await atualizar('parceiros', editandoId, form);
    } else {
      await criar('parceiros', form);
    }
    limparFormulario();
    carregarParceiros();
  }

  function handleEditar(item) {
    setForm({
      nome: item.nome,
      tipo: item.tipo || 'OTA',
      codigo: item.codigo || '',
      email: item.email || '',
      telefone: item.telefone || '',
      observacao: item.observacao || '',
      ativo: item.ativo ?? true,
    });
    setEditandoId(item.id);
  }

  async function handleExcluir(id) {
    if (!window.confirm('Excluir este parceiro?')) return;
    try {
      await excluir('parceiros', id);
      carregarParceiros();
    } catch (e) {
      alert(e.message || 'Não foi possível excluir');
    }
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
            <i className="fas fa-handshake text-xl"></i>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-800">Parceiros / OTAs</h2>
            <p className="text-sm text-slate-500">Mozio, OTAs, hotéis e agências parceiras vinculadas às reservas</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome <span className="text-rose-500">*</span></label>
              <input name="nome" value={form.nome} onChange={handleChange} required
                placeholder="Ex: Mozio, Booking.com"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
              <select name="tipo" value={form.tipo} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus">
                {TIPOS_PARCEIRO.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Código interno</label>
              <input name="codigo" value={form.codigo} onChange={handleChange}
                placeholder="Ex: MOZIO"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
              <input name="email" type="email" value={form.email} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
              <input name="telefone" value={form.telefone} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus" />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="ativo" checked={form.ativo} onChange={handleChange}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                <span className="text-sm font-medium text-slate-700">Ativo</span>
              </label>
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
              <textarea name="observacao" value={form.observacao} onChange={handleChange} rows={2}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus resize-none" />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold">
              {editandoId ? 'Salvar alterações' : 'Cadastrar parceiro'}
            </button>
            {editandoId && (
              <button type="button" onClick={limparFormulario}
                className="bg-slate-100 text-slate-700 px-8 py-3 rounded-xl font-semibold hover:bg-slate-200 transition-colors">
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b bg-white flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-800">Parceiros cadastrados</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {parceiros.length} {parceiros.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Parceiro</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Tipo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Código</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Contato</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {parceiros.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-400 text-sm">Nenhum parceiro cadastrado.</td></tr>
              ) : parceiros.map((p) => (
                <tr key={p.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                        {obterIniciais(p.nome)}
                      </div>
                      <span className="font-medium text-slate-700">{p.nome}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{p.tipo}</td>
                  <td className="px-6 py-4 font-mono text-sm text-slate-600">{p.codigo || '—'}</td>
                  <td className="px-6 py-4 text-slate-600 text-sm">
                    {p.email || p.telefone || '—'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${p.ativo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {p.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => handleEditar(p)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button type="button" onClick={() => handleExcluir(p.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg">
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
