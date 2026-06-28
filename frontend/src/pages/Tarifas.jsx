import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';
import { obterIniciais } from '../utils';
import { TIPOS_TRANSFER } from './reservas/transferTypesConfig';
import { TIPOS_PRECIFICACAO_TRANSFER } from './reservas/calcularPreviaTransfer';

const FORM_PASSEIO_VAZIO = {
  nomeTarifa: '', temporada: '', valorWtt: '', valorVendedor: '', valorGerente: '', ativa: true, tipoPasseio: '', tipoTarifa: 'Passeio',
};

const FORM_TRANSFER_VAZIO = {
  nomeTarifa: '', temporada: '', valorWtt: '', valorVendedor: '', valorGerente: '', ativa: true, tipoTarifa: 'Transfer',
  tipoServicoTransfer: '', categoriaVeiculoId: '', tarifaTipoPrecificacao: 'fixed', valorBaseOperacional: '',
  valorPorKm: '', valorPorHora: '', valorMinimo: '', zona: '',
};

export default function Tarifas() {
  const [tarifas, setTarifas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(FORM_PASSEIO_VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState('Compartilhado');

  const isTransfer = abaAtiva === 'Transfer';
  const tarifasFiltradas = isTransfer
    ? tarifas.filter((t) => (t.tipoTarifa || 'Passeio') === 'Transfer')
    : tarifas.filter((t) => t.tipoPasseio === abaAtiva);

  useEffect(() => { carregarDados(); }, []);

  async function carregarDados() {
    const [t, c] = await Promise.all([listar('tarifas'), listar('categorias-veiculo')]);
    setTarifas(t);
    setCategorias(c);
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function trocarAba(aba) {
    setAbaAtiva(aba);
    setEditandoId(null);
    setForm(aba === 'Transfer' ? FORM_TRANSFER_VAZIO : FORM_PASSEIO_VAZIO);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = isTransfer ? { ...form, tipoPasseio: null } : { ...form, tipoTarifa: 'Passeio' };
    if (editandoId) {
      await atualizar('tarifas', editandoId, payload);
    } else {
      await criar('tarifas', payload);
    }
    limparFormulario();
    carregarDados();
  }

  function handleEditar(t) {
    if ((t.tipoTarifa || 'Passeio') === 'Transfer') {
      setAbaAtiva('Transfer');
      setForm({
        nomeTarifa: t.nomeTarifa,
        temporada: t.temporada || '',
        valorWtt: t.valorWtt ?? '',
        valorVendedor: t.valorVendedor ?? '',
        valorGerente: t.valorGerente ?? '',
        ativa: t.ativa ?? true,
        tipoTarifa: 'Transfer',
        tipoServicoTransfer: t.tipoServicoTransfer || '',
        categoriaVeiculoId: t.categoriaVeiculoId || '',
        tarifaTipoPrecificacao: t.tarifaTipoPrecificacao || 'fixed',
        valorBaseOperacional: t.valorBaseOperacional ?? '',
        valorPorKm: t.valorPorKm ?? '',
        valorPorHora: t.valorPorHora ?? '',
        valorMinimo: t.valorMinimo ?? '',
        zona: t.zona || '',
      });
    } else {
      setForm({
        nomeTarifa: t.nomeTarifa,
        temporada: t.temporada || '',
        valorWtt: t.valorWtt ?? '',
        valorVendedor: t.valorVendedor ?? '',
        valorGerente: t.valorGerente ?? '',
        ativa: t.ativa ?? true,
        tipoPasseio: t.tipoPasseio || '',
        tipoTarifa: 'Passeio',
      });
    }
    setEditandoId(t.id);
  }

  async function handleExcluir(id) {
    await excluir('tarifas', id);
    carregarDados();
  }

  function limparFormulario() {
    setForm(isTransfer ? FORM_TRANSFER_VAZIO : FORM_PASSEIO_VAZIO);
    setEditandoId(null);
  }

  const INPUT = 'w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all';

  return (
    <>
      <div className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 mb-2 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-file-invoice-dollar text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Cadastro Tarifário</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {!isTransfer && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nome da Tarifa <span className="text-rose-500">*</span></label>
                <input name="nomeTarifa" value={form.nomeTarifa} onChange={handleChange} required className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Temporada</label>
                <select name="temporada" value={form.temporada} onChange={handleChange} className={INPUT}>
                  <option value="">Selecione</option>
                  <option value="Alta">Alta temporada</option>
                  <option value="Baixa">Baixa temporada</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tarifa ativa</label>
                <select name="ativa" value={form.ativa} onChange={handleChange} className={INPUT}>
                  <option value={true}>Sim</option>
                  <option value={false}>Não</option>
                </select>
              </div>
              <div className="w-full">
                <label className="block text-sm font-medium text-slate-700 mb-1">Aplicado em</label>
                <select name="tipoPasseio" value={form.tipoPasseio} onChange={handleChange} className={INPUT}>
                  <option value="">Selecione</option>
                  <option value="Privado">Passeios Privados</option>
                  <option value="Compartilhado">Passeios Compartilhados</option>
                </select>
              </div>
            </div>
          )}

          {isTransfer && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nome da Tarifa <span className="text-rose-500">*</span></label>
                <input name="nomeTarifa" value={form.nomeTarifa} onChange={handleChange} required className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Temporada</label>
                <select name="temporada" value={form.temporada} onChange={handleChange} className={INPUT}>
                  <option value="">Selecione</option>
                  <option value="Alta">Alta temporada</option>
                  <option value="Baixa">Baixa temporada</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tarifa ativa</label>
                <select name="ativa" value={form.ativa} onChange={handleChange} className={INPUT}>
                  <option value={true}>Sim</option>
                  <option value={false}>Não</option>
                </select>
              </div>
            </div>
          )}          

          {isTransfer && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de serviço</label>
                <select name="tipoServicoTransfer" value={form.tipoServicoTransfer} onChange={handleChange} className={INPUT}>
                  <option value="">Todos (*)</option>
                  {TIPOS_TRANSFER.map((t) => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Categoria de veículo</label>
                <select name="categoriaVeiculoId" value={form.categoriaVeiculoId} onChange={handleChange} className={INPUT}>
                  <option value="">Qualquer</option>
                  {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Zona / região</label>
                <input name="zona" value={form.zona} onChange={handleChange} placeholder="Ex: GIG, Zona Sul" className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de precificação</label>
                <select name="tarifaTipoPrecificacao" value={form.tarifaTipoPrecificacao} onChange={handleChange} className={INPUT}>
                  {TIPOS_PRECIFICACAO_TRANSFER.map((t) => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor base (R$)</label>
                <input name="valorBaseOperacional" type="number" step="0.01" value={form.valorBaseOperacional} onChange={handleChange} className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor por km (R$)</label>
                <input name="valorPorKm" type="number" step="0.01" value={form.valorPorKm} onChange={handleChange} className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor por hora (R$)</label>
                <input name="valorPorHora" type="number" step="0.01" value={form.valorPorHora} onChange={handleChange} className={INPUT} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor mínimo (R$)</label>
                <input name="valorMinimo" type="number" step="0.01" value={form.valorMinimo} onChange={handleChange} className={INPUT} />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Valor WTT (R$)</label>
              <input name="valorWtt" type="number" step="0.01" value={form.valorWtt} onChange={handleChange} className={INPUT} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Valor Vendedor (R$)</label>
              <input name="valorVendedor" type="number" step="0.01" value={form.valorVendedor} onChange={handleChange} className={INPUT} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Valor Gerente (R$)</label>
              <input name="valorGerente" type="number" step="0.01" value={form.valorGerente} onChange={handleChange} className={INPUT} />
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

      <div className="flex gap-2 mb-3 flex-wrap">
        {['Compartilhado', 'Privado', 'Transfer'].map((aba) => (
          <button key={aba} onClick={() => trocarAba(aba)}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              abaAtiva === aba ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}>
            {aba === 'Transfer' ? 'Transfer' : aba}
          </button>
        ))}
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b flex justify-between items-center bg-white">
          <h3 className="text-lg font-bold text-slate-800">Tarifas — {abaAtiva}</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {tarifasFiltradas.length} {tarifasFiltradas.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Tarifa</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Temporada</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">{isTransfer ? 'Serviço / Zona' : 'Aplicado em'}</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tarifasFiltradas.map((t) => (
                <tr key={t.id} className="table-row-highlight">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold no-print">
                        {obterIniciais(t.nomeTarifa)}
                      </div>
                      <span className="font-medium text-slate-700">{t.nomeTarifa}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {t.temporada === 'Alta' && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                        Alta
                      </span>
                    )}
                    {t.temporada === 'Baixa' && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                        Baixa
                      </span>
                    )}
                    {!t.temporada && <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {isTransfer
                      ? `${t.tipoServicoTransfer || 'Todos'}${t.zona ? ` · ${t.zona}` : ''}`
                      : (t.tipoPasseio || '—')}
                  </td>
                  <td className="px-6 py-4 text-slate-600">{t.ativa ? 'Ativa' : 'Inativa'}</td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEditar(t)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg"><i className="fas fa-edit"></i></button>
                      <button onClick={() => handleExcluir(t.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><i className="fas fa-trash-alt"></i></button>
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
