import { useEffect, useState } from 'react';
import { listar, criar, atualizar } from '../api';

const TIMING_OPCOES = [
  { valor: 'standalone', rotulo: 'Avulso / periódico' },
  { valor: 'before_booking', rotulo: 'Antes da viagem (obrigatório se marcado)' },
  { valor: 'after_booking', rotulo: 'Após a viagem (obrigatório se marcado)' },
  { valor: 'journey_start', rotulo: 'Início de jornada (ao começar o dia)' },
  { valor: 'journey_end', rotulo: 'Fim de jornada (ao encerrar o dia)' },
];

const CATEGORIA_OPCOES = [
  { valor: 'trip', rotulo: 'Viagem' },
  { valor: 'fleet', rotulo: 'Frota' },
  { valor: 'maintenance', rotulo: 'Manutenção' },
];

const TIPO_ITEM_OPCOES = [
  { valor: 'ok_nok', rotulo: 'OK / Não OK' },
  { valor: 'numeric', rotulo: 'Numérico' },
  { valor: 'text', rotulo: 'Texto' },
  { valor: 'photo', rotulo: 'Foto' },
  { valor: 'date', rotulo: 'Data' },
];

const FORM_VAZIO = {
  nome: '',
  codigo: '',
  descricao: '',
  categoria: 'maintenance',
  timing: 'standalone',
  obrigatorio: false,
  frequenciaDias: '',
  ativo: true,
  itens: [{ rotulo: '', tipoItem: 'ok_nok', posicao: 0, exigeFotoSeFalha: false }],
};

const LABEL_TIMING = Object.fromEntries(TIMING_OPCOES.map((o) => [o.valor, o.rotulo]));
const INPUT = 'w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all';
const LABEL = 'block text-sm font-medium text-slate-700 mb-1';

export default function ModelosChecklist() {
  const [modelos, setModelos] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);

  useEffect(() => { carregar(); }, []);

  async function carregar() {
    setModelos(await listar('checklist-templates'));
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    const valorFinal = type === 'checkbox' ? checked : value;
    setForm({ ...form, [name]: valorFinal });
  }

  function atualizarItem(indice, campo, valor) {
    setForm((atual) => ({
      ...atual,
      itens: atual.itens.map((item, i) => (i === indice ? { ...item, [campo]: valor } : item)),
    }));
  }

  function adicionarItem() {
    setForm((atual) => ({
      ...atual,
      itens: [...atual.itens, { rotulo: '', tipoItem: 'ok_nok', posicao: atual.itens.length, exigeFotoSeFalha: false }],
    }));
  }

  function removerItem(indice) {
    setForm((atual) => ({
      ...atual,
      itens: atual.itens.filter((_, i) => i !== indice),
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      ...form,
      obrigatorio: form.obrigatorio === true || form.obrigatorio === 'true',
      ativo: form.ativo === true || form.ativo === 'true',
      frequenciaDias: form.frequenciaDias === '' ? null : Number(form.frequenciaDias),
      itens: form.itens.map((item, i) => ({ ...item, posicao: i })),
    };
    if (editandoId) {
      await atualizar('checklist-templates', editandoId, payload);
    } else {
      await criar('checklist-templates', payload);
    }
    limparFormulario();
    carregar();
  }

  function handleEditar(modelo) {
    setForm({
      nome: modelo.name,
      codigo: modelo.code,
      descricao: modelo.description || '',
      categoria: modelo.category || 'maintenance',
      timing: modelo.timing || 'standalone',
      obrigatorio: modelo.mandatory ?? false,
      frequenciaDias: modelo.frequency_days ?? '',
      ativo: modelo.status ?? true,
      itens: (modelo.checklist_template_items || []).map((item, i) => ({
        rotulo: item.label,
        tipoItem: item.item_type,
        posicao: item.position ?? i,
        exigeFotoSeFalha: item.requires_photo_on_fail ?? false,
      })),
    });
    setEditandoId(modelo.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
            <i className="fas fa-list-check text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Modelos de Checklist</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Modelos usados no app do motorista. Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className={LABEL}>Nome <span className="text-rose-500">*</span></label>
              <input name="nome" value={form.nome} onChange={handleChange} required className={INPUT} />
            </div>
            <div>
              <label className={LABEL}>Código <span className="text-rose-500">*</span></label>
              <input
                name="codigo"
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value.toLowerCase() })}
                required
                pattern="[a-z][a-z0-9_]*"
                placeholder="ex: inspecao_diaria"
                className={`${INPUT} font-mono`}
              />
            </div>
            <div>
              <label className={LABEL}>Timing</label>
              <select name="timing" value={form.timing} onChange={handleChange} className={INPUT}>
                {TIMING_OPCOES.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className={LABEL}>Categoria</label>
              <select name="categoria" value={form.categoria} onChange={handleChange} className={INPUT}>
                {CATEGORIA_OPCOES.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
              </select>
            </div>
            {form.timing === 'standalone' && (
              <div>
                <label className={LABEL}>Periodicidade (dias)</label>
                <input name="frequenciaDias" type="number" min="1" value={form.frequenciaDias} onChange={handleChange} className={INPUT} />
              </div>
            )}
            <div>
              <label className={LABEL}>Obrigatório</label>
              <select name="obrigatorio" value={form.obrigatorio} onChange={handleChange} className={INPUT}>
                <option value={false}>Não</option>
                <option value={true}>Sim</option>
              </select>
            </div>
            <div>
              <label className={LABEL}>Status</label>
              <select name="ativo" value={form.ativo} onChange={handleChange} className={INPUT}>
                <option value={true}>Ativo</option>
                <option value={false}>Inativo</option>
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL}>Descrição</label>
            <textarea name="descricao" rows="3" value={form.descricao} onChange={handleChange}
              className={`${INPUT} resize-none`} />
          </div>

          <div className="pt-6 border-t border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Itens do checklist</h3>
              <button type="button" onClick={adicionarItem}
                className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
                <i className="fas fa-plus mr-1"></i> Adicionar item
              </button>
            </div>
            <div className="space-y-3">
              {form.itens.map((item, i) => (
                <div key={i} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end border border-slate-100 rounded-xl p-4 bg-slate-50/50">
                  <div className="md:col-span-5">
                    <label className={LABEL}>Descrição <span className="text-rose-500">*</span></label>
                    <input value={item.rotulo} onChange={(e) => atualizarItem(i, 'rotulo', e.target.value)} required
                      className={INPUT} />
                  </div>
                  <div className="md:col-span-3">
                    <label className={LABEL}>Tipo</label>
                    <select value={item.tipoItem} onChange={(e) => atualizarItem(i, 'tipoItem', e.target.value)} className={INPUT}>
                      {TIPO_ITEM_OPCOES.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label className={LABEL}>Foto se NOK</label>
                    <select
                      value={item.exigeFotoSeFalha}
                      onChange={(e) => atualizarItem(i, 'exigeFotoSeFalha', e.target.value === 'true')}
                      className={INPUT}
                    >
                      <option value={false}>Não</option>
                      <option value={true}>Sim</option>
                    </select>
                  </div>
                  <div className="md:col-span-1 flex justify-end pb-1">
                    <button type="button" onClick={() => removerItem(i)} disabled={form.itens.length <= 1}
                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-30" title="Remover item">
                      <i className="fas fa-trash-alt"></i>
                    </button>
                  </div>
                </div>
              ))}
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
          <h3 className="text-lg font-bold text-slate-800">Modelos Cadastrados</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {modelos.length} {modelos.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Nome</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Código</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Timing</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Itens</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {modelos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">Nenhum modelo cadastrado.</td>
                </tr>
              ) : modelos.map((m) => (
                <tr key={m.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-700">{m.name}</td>
                  <td className="px-6 py-4 text-slate-600 font-mono text-sm">{m.code}</td>
                  <td className="px-6 py-4 text-slate-600">{LABEL_TIMING[m.timing] || m.timing}</td>
                  <td className="px-6 py-4 text-slate-600">{m.checklist_template_items?.length || 0}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${m.status ? 'badge-active' : 'bg-slate-100 text-slate-500'}`}>
                      {m.status ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right no-print">
                    <button onClick={() => handleEditar(m)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Editar">
                      <i className="fas fa-edit"></i>
                    </button>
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
