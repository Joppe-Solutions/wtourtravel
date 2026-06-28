import { useState, useEffect } from 'react';
import { listar, criar } from '../api';

const FORM_VAZIO = { valorImposto: '', valorMaquina: '', ativo: true };

export default function Impostos() {
  const [form, setForm] = useState(FORM_VAZIO);
  const [salvo, setSalvo] = useState(false);

  useEffect(() => { carregarConfiguracao(); }, []);

  async function carregarConfiguracao() {
    const dados = await listar('impostos');
    setForm({
      valorImposto: dados.valorImposto ?? '',
      valorMaquina: dados.valorMaquina ?? '',
      ativo: dados.ativo ?? true,
    });
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setSalvo(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    await criar('impostos', form);
    setSalvo(true);
  }

  return (
    <div className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8 max-w-2xl">
      <div className="flex items-center gap-3 mb-2 border-b pb-4">
        <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
          <i className="fas fa-percentage text-xl"></i>
        </div>
        <h2 className="text-xl font-semibold text-slate-800">Configuração de Taxa</h2>
      </div>
      <p className="text-xs text-slate-400 mt-4 mb-2">
        Essa é uma configuração única do sistema — salvar sempre atualiza os mesmos valores, não cria uma lista nova.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6 mt-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Valor da Taxa (%)</label>
            <input name="valorImposto" type="number" step="0.01" min="0" value={form.valorImposto} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Valor da Máquina (%)</label>
            <input name="valorMaquina" type="number" step="0.01" min="0" value={form.valorMaquina} onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>
        </div>

        <div className="md:w-1/2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Ativo</label>
          <select name="ativo" value={form.ativo} onChange={handleChange}
            className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
            <option value={true}>Sim</option>
            <option value={false}>Não</option>
          </select>
        </div>

        <div className="pt-4 flex items-center gap-3">
          <button type="submit" className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold text-lg flex items-center gap-2">
            <i className="fas fa-save"></i> Salvar
          </button>
          {salvo && <span className="text-sm text-emerald-600 font-medium">Configuração salva!</span>}
        </div>
      </form>
    </div>
  );
}