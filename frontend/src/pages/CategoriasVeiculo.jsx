import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { obterIniciais } from '../utils';

const FORM_VAZIO = { nome: '' };

export default function CategoriasVeiculo() {
  const [categorias, setCategorias]     = useState([]);
  const [form, setForm]                 = useState(FORM_VAZIO);
  const [editandoId, setEditandoId]     = useState(null);

  // Cada item: { id?: number, horas, valor, removido: bool }
  // - id presente  → veio do banco (existente)
  // - id ausente   → recém adicionado na tela (novo)
  // - removido: true → será ignorado no envio
  const [valoresHorario, setValoresHorario] = useState([]);
  const [novoHoras, setNovoHoras]           = useState('');
  const [novoValor, setNovoValor]           = useState('');

  useEffect(() => { carregarCategorias(); }, []);

  async function carregarCategorias() {
    setCategorias(await listar('categorias-veiculo'));
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleAdicionarValorHorario() {
    if (!novoHoras || !novoValor) return;
    setValoresHorario([...valoresHorario, { horas: novoHoras, valor: novoValor, removido: false }]);
    setNovoHoras('');
    setNovoValor('');
  }

  function handleRemoverValorHorario(indice) {
    setValoresHorario(valoresHorario.map((v, i) => {
      if (i !== indice) return v;
      // Novo (sem id) → remove do array direto
      if (!v.id) return null;
      // Existente (com id) → marca como removido visualmente
      return { ...v, removido: true };
    }).filter(Boolean));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    // Envia apenas os valores que NÃO estão marcados como removidos
    const valoresParaEnviar = valoresHorario
      .filter((v) => !v.removido)
      .map((v) => ({
        ...(v.id ? { id: v.id } : {}),
        horas: v.horas,
        valor: v.valor,
      }));

    const dados = { ...form, valoresHorario: valoresParaEnviar };

    if (editandoId) {
      await atualizar('categorias-veiculo', editandoId, dados);
    } else {
      await criar('categorias-veiculo', dados);
    }
    limparFormulario();
    carregarCategorias();
  }

  function handleEditar(c) {
    setForm({ nome: c.nome });
    setValoresHorario(
      (c.valoresHorario || []).map((v) => ({
        id:      v.id,
        horas:   v.horas,
        valor:   v.valor,
        removido: false,
      }))
    );
    setEditandoId(c.id);
  }

  async function handleExcluir(id) {
    await excluir('categorias-veiculo', id);
    carregarCategorias();
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setValoresHorario([]);
    setNovoHoras('');
    setNovoValor('');
    setEditandoId(null);
  }

  // Valores visíveis na tabela do formulário (exclui os marcados como removidos)
  const valoresVisiveis = valoresHorario.filter((v) => !v.removido);

  return (
    <>
      {/* ══ FORMULÁRIO ══ */}
      <div className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 mb-2 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-car text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Categoria de Veículo</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {/* ── Nome da categoria ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nome da categoria <span className="text-rose-500">*</span>
              </label>
              <input
                name="nome"
                placeholder="Ex: Sedan Executivo"
                value={form.nome}
                onChange={handleChange}
                required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all"
              />
            </div>
          </div>

          {/* ── Valores por Horário ── */}
          <div className="pt-6 border-t border-slate-100">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">
              Valores por Horário
            </h3>

            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-700 mb-1">Horas</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="Ex: 4"
                  value={novoHoras}
                  onChange={(e) => setNovoHoras(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Ex: 350.00"
                  value={novoValor}
                  onChange={(e) => setNovoValor(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all"
                />
              </div>
              <button
                type="button"
                onClick={handleAdicionarValorHorario}
                className="gradient-btn text-white px-6 py-2.5 rounded-lg font-semibold flex items-center gap-2"
              >
                <i className="fas fa-plus"></i> Adicionar
              </button>
            </div>

            {valoresVisiveis.length === 0 ? (
              <p className="text-sm text-slate-400 mt-3">Nenhum valor cadastrado ainda.</p>
            ) : (
              <div className="border border-slate-200 rounded-lg overflow-hidden mt-4">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b">
                      <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Horas</th>
                      <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Valor</th>
                      <th className="px-4 py-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {valoresVisiveis.map((v, indice) => (
                      <tr key={v.id ?? `novo-${indice}`}>
                        <td className="px-4 py-2 text-slate-700">{v.horas}h</td>
                        <td className="px-4 py-2 text-slate-700">
                          R$ {Number(v.valor).toFixed(2)}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoverValorHorario(valoresHorario.indexOf(v))}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            title={v.id ? 'Remover (mantido se houver vínculo)' : 'Remover'}
                          >
                            <i className="fas fa-trash-alt"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ── Botões ── */}
          <div className="pt-4 flex gap-3">
            <button
              type="submit"
              className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold text-lg flex items-center gap-2"
            >
              <i className="fas fa-save"></i> {editandoId ? 'Salvar alterações' : 'Cadastrar'}
            </button>
            {editandoId && (
              <button
                type="button"
                onClick={limparFormulario}
                className="bg-slate-100 text-slate-700 px-8 py-3 rounded-xl font-semibold text-lg hover:bg-slate-200 transition-colors"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ══ TABELA DE REGISTROS ══ */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b flex justify-between items-center bg-white">
          <h3 className="text-lg font-bold text-slate-800">Categorias Cadastradas</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {categorias.length} {categorias.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Categoria</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Valores por Hora</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categorias.map((c) => (
                <tr key={c.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold no-print">
                        {obterIniciais(c.nome)}
                      </div>
                      <span className="font-medium text-slate-700">{c.nome}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {c.valoresHorario && c.valoresHorario.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {c.valoresHorario.map((v) => (
                          <span
                            key={v.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold"
                          >
                            <i className="fas fa-clock text-indigo-400"></i>
                            {v.horas}h — R$ {Number(v.valor).toFixed(2)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-400 text-sm">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleEditar(c)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Editar"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      <button
                        onClick={() => handleExcluir(c.id)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Excluir"
                      >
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