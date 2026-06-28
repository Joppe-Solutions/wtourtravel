import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';

const FORM_VAZIO = {
  veiculoId: '', dataManutencao: '', oficina: '', responsavelServico: '',
  descricaoProblema: '', servicoExecutado: '', observacoes: '',
  valorPecas: '', valorMaoObra: '', outrosCustos: '', formaPagamento: '',
  kmUltimaManutencao: '', kmAtual: '', proximaRevisaoKm: '', dataPrevistaProximaRevisao: '',
};

const TIPOS_MANUTENCAO = ['Preventiva', 'Corretiva', 'Revisão', 'Troca de óleo', 'Pneus', 'Freios', 'Suspensão', 'Elétrica', 'Funilaria', 'Outros'];
const FORMAS_PAGAMENTO = ['Dinheiro', 'Cartão de Crédito', 'Cartão de Débito', 'PIX', 'Transferência', 'Boleto', 'Outro'];

export default function ManutencaoVeiculo() {
  const [manutencoes, setManutencoes] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const [numeroAtual, setNumeroAtual] = useState(null);

  const [tiposManutencao, setTiposManutencao] = useState([]);
  const [tipoParaAdicionar, setTipoParaAdicionar] = useState('');

  useEffect(() => {
    carregarManutencoes();
    carregarVeiculos();
  }, []);

  async function carregarManutencoes() {
    const dados = await listar('manutencoes');
    setManutencoes(dados);
  }

  async function carregarVeiculos() {
    const dados = await listar('veiculos');
    setVeiculos(dados);
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleAdicionarTipo() {
    if (!tipoParaAdicionar) return;
    if (tiposManutencao.some(t => t.tipo === tipoParaAdicionar)) return;
    setTiposManutencao([...tiposManutencao, { tipo: tipoParaAdicionar, valor: '' }]);
    setTipoParaAdicionar('');
  }

  function handleRemoverTipo(indice) {
    setTiposManutencao(tiposManutencao.filter((_, i) => i !== indice));
  }

  function handleAlterarValorTipo(indice, valor) {
    setTiposManutencao(tiposManutencao.map((t, i) => i === indice ? { ...t, valor } : t));
  }

  const valorTotalCalculado =
    (Number(form.valorPecas) || 0) +
    (Number(form.valorMaoObra) || 0) +
    (Number(form.outrosCustos) || 0) +
    tiposManutencao.reduce((acc, t) => acc + (Number(t.valor) || 0), 0);

  async function handleSubmit(e) {
    e.preventDefault();
    if (tiposManutencao.length === 0) {
      alert('Adicione ao menos um tipo de manutenção.');
      return;
    }
    const dados = { ...form, tiposManutencao };
    if (editandoId) {
      await atualizar('manutencoes', editandoId, dados);
    } else {
      await criar('manutencoes', dados);
    }
    limparFormulario();
    carregarManutencoes();
  }

  function handleEditar(m) {
    const tiposLegado = m.tipoManutencao && !Array.isArray(m.tiposManutencao)
      ? [{ tipo: m.tipoManutencao, valor: '' }]
      : [];
    setTiposManutencao(Array.isArray(m.tiposManutencao) ? m.tiposManutencao : tiposLegado);
    setForm({
      veiculoId: m.veiculoId ?? '',
      dataManutencao: m.dataManutencao ? m.dataManutencao.substring(0, 10) : '',
      oficina: m.oficina || '',
      responsavelServico: m.responsavelServico || '',
      descricaoProblema: m.descricaoProblema || '',
      servicoExecutado: m.servicoExecutado || '',
      observacoes: m.observacoes || '',
      valorPecas: m.valorPecas ?? '',
      valorMaoObra: m.valorMaoObra ?? '',
      outrosCustos: m.outrosCustos ?? '',
      formaPagamento: m.formaPagamento || '',
      kmUltimaManutencao: m.kmUltimaManutencao ?? '',
      kmAtual: m.kmAtual ?? '',
      proximaRevisaoKm: m.proximaRevisaoKm ?? '',
      dataPrevistaProximaRevisao: m.dataPrevistaProximaRevisao ? m.dataPrevistaProximaRevisao.substring(0, 10) : '',
    });
    setNumeroAtual(m.numeroManutencao);
    setEditandoId(m.id);
  }

  async function handleExcluir(id) {
    await excluir('manutencoes', id);
    carregarManutencoes();
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setTiposManutencao([]);
    setTipoParaAdicionar('');
    setNumeroAtual(null);
    setEditandoId(null);
  }

  return (
    <>
      <div className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 mb-2 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-tools text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Manutenção do Veículo</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        {numeroAtual && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1">Número da Manutenção</label>
            <input value={numeroAtual} disabled
              className="w-full md:w-64 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-100 text-slate-500 font-mono" />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8 mt-4">
          <div>
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">Dados do Veículo</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Veículo selecionado <span className="text-rose-500">*</span></label>
                <select name="veiculoId" value={form.veiculoId} onChange={handleChange} required
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione</option>
                  {veiculos.map((v) => <option key={v.id} value={v.id}>{v.placa} — {v.modelo}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data da manutenção <span className="text-rose-500">*</span></label>
                <input name="dataManutencao" type="date" value={form.dataManutencao} onChange={handleChange} required
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>

            {/* Tipos de manutenção — padrão select + lista */}
            <div className="mt-6">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Tipos de manutenção <span className="text-rose-500">*</span>
              </p>
              <div className="flex gap-3 mb-3">
                <select
                  value={tipoParaAdicionar}
                  onChange={(e) => setTipoParaAdicionar(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione um tipo de manutenção</option>
                  {TIPOS_MANUTENCAO.filter(t => !tiposManutencao.some(s => s.tipo === t)).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <button type="button" onClick={handleAdicionarTipo}
                  className="gradient-btn text-white px-5 rounded-lg font-semibold flex items-center gap-2 whitespace-nowrap">
                  <i className="fas fa-plus"></i> Adicionar
                </button>
              </div>

              {tiposManutencao.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50 border-b">
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">#</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Tipo</th>
                        <th className="px-4 py-2 text-xs font-bold text-slate-500 uppercase">Valor (R$)</th>
                        <th className="px-4 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {tiposManutencao.map((item, i) => (
                        <tr key={item.tipo} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-2 text-slate-400 text-xs font-mono">{i + 1}</td>
                          <td className="px-4 py-2 text-slate-700 font-medium">{item.tipo}</td>
                          <td className="px-4 py-2">
                            <input
                              type="number" step="0.01" min="0" placeholder="0,00"
                              value={item.valor}
                              onChange={(e) => handleAlterarValorTipo(i, e.target.value)}
                              className="w-36 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-sm input-focus transition-all"
                            />
                          </td>
                          <td className="px-4 py-2 text-right">
                            <button type="button" onClick={() => handleRemoverTipo(i)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                              <i className="fas fa-trash-alt text-xs"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic py-2">Nenhum tipo adicionado ainda.</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Oficina</label>
                <input name="oficina" value={form.oficina} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Responsável pelo serviço</label>
                <input name="responsavelServico" value={form.responsavelServico} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Descrição do problema</label>
                <textarea name="descricaoProblema" rows="3" value={form.descricaoProblema} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Serviço executado</label>
                <textarea name="servicoExecutado" rows="3" value={form.servicoExecutado} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
              <textarea name="observacoes" rows="3" value={form.observacoes} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">Custos</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor das peças (R$)</label>
                <input name="valorPecas" type="number" step="0.01" value={form.valorPecas} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor da mão de obra (R$)</label>
                <input name="valorMaoObra" type="number" step="0.01" value={form.valorMaoObra} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Outros custos (R$)</label>
                <input name="outrosCustos" type="number" step="0.01" value={form.outrosCustos} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Valor total (R$)</label>
                <input value={valorTotalCalculado.toFixed(2)} disabled
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-100 text-slate-500 font-semibold" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Forma de pagamento</label>
                <select name="formaPagamento" value={form.formaPagamento} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione</option>
                  {FORMAS_PAGAMENTO.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">Controle de Quilometragem</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">KM da última manutenção</label>
                <input name="kmUltimaManutencao" type="number" min="0" value={form.kmUltimaManutencao} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">KM atual</label>
                <input name="kmAtual" type="number" min="0" value={form.kmAtual} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Próxima revisão em KM</label>
                <input name="proximaRevisaoKm" type="number" min="0" value={form.proximaRevisaoKm} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data prevista para próxima revisão</label>
                <input name="dataPrevistaProximaRevisao" type="date" value={form.dataPrevistaProximaRevisao} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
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
          <h3 className="text-lg font-bold text-slate-800">Manutenções Registradas</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {manutencoes.length} {manutencoes.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Nº</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Veículo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tipo(s)</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Data</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Valor total</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {manutencoes.map((m) => (
                <tr key={m.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4 text-slate-600 font-mono">{m.numeroManutencao}</td>
                  <td className="px-6 py-4 text-slate-700 font-medium">{m.veiculo ? `${m.veiculo.placa} — ${m.veiculo.modelo}` : '-'}</td>
                  <td className="px-6 py-4 text-slate-600">
                    {Array.isArray(m.tiposManutencao) && m.tiposManutencao.length > 0
                      ? m.tiposManutencao.map(t => t.tipo).join(', ')
                      : (m.tipoManutencao || '-')}
                  </td>
                  <td className="px-6 py-4 text-slate-600">{new Date(m.dataManutencao).toLocaleDateString('pt-BR')}</td>
                  <td className="px-6 py-4 text-slate-600">{m.valorTotal !== null ? `R$ ${m.valorTotal}` : '-'}</td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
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
    </>
  );
}
