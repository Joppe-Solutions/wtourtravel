import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';

const FORM_VAZIO = {
  roteiroId: '', passageiroId: '', vendedorId: '', modalidade: '',
  origem: '', destino: '', veiculoId: '', totalPassageiros: '',
  quantidadeAdultos: '', quantidadeCriancas: '', faixaEtariaCriancasDe: '', faixaEtariaCriancasAte: '',
  quantidadeIdosos: '', faixaEtariaIdososDe: '', faixaEtariaIdososAte: '', formaPagamento: '',
};

const FORMAS_PAGAMENTO = ['Dinheiro', 'PIX', 'Cartão de Crédito', 'Cartão de Débito', 'Transferência', 'Boleto', 'Outro'];

export default function Passeios() {
  const [reservas, setReservas] = useState([]);
  const [roteiros, setRoteiros] = useState([]);
  const [passageiros, setPassageiros] = useState([]);
  const [vendedores, setVendedores] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [atracoesDisponiveis, setAtracoesDisponiveis] = useState([]);

  const [form, setForm] = useState(FORM_VAZIO);
  const [atracoesSelecionadas, setAtracoesSelecionadas] = useState([]);
  const [atracaoParaAdicionar, setAtracaoParaAdicionar] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    carregarReservas();
    carregarRoteiros();
    carregarPassageiros();
    carregarVendedores();
    carregarVeiculos();
    carregarAtracoes();
  }, []);

  async function carregarReservas() { setReservas(await listar('reservas')); }
  async function carregarRoteiros() { setRoteiros(await listar('itinerarios')); }
  async function carregarPassageiros() { setPassageiros(await listar('passageiros')); }
  async function carregarVendedores() { setVendedores(await listar('funcionarios')); }
  async function carregarVeiculos() { setVeiculos(await listar('veiculos')); }
  async function carregarAtracoes() { setAtracoesDisponiveis(await listar('passeios')); }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErro('');
  }

  function handleAdicionarAtracao() {
    if (!atracaoParaAdicionar) return;
    const atracao = atracoesDisponiveis.find((a) => a.id === Number(atracaoParaAdicionar));
    if (!atracao || atracoesSelecionadas.some((a) => a.id === atracao.id)) return;
    setAtracoesSelecionadas([...atracoesSelecionadas, atracao]);
    setAtracaoParaAdicionar('');
  }

  function handleRemoverAtracao(indice) {
    setAtracoesSelecionadas(atracoesSelecionadas.filter((_, i) => i !== indice));
  }

  const passageiroSelecionado = passageiros.find((p) => p.id === Number(form.passageiroId));
  const veiculoSelecionado = veiculos.find((v) => v.id === Number(form.veiculoId));

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');

    if (form.modalidade === 'Transfer') {
      const soma = (Number(form.quantidadeAdultos) || 0) + (Number(form.quantidadeCriancas) || 0) + (Number(form.quantidadeIdosos) || 0);
      const total = Number(form.totalPassageiros) || 0;

      if (total && soma > total) {
        setErro(`O número de passageiros não está correto: a soma de adultos, crianças e idosos (${soma}) não pode ser maior que o total de passageiros informado (${total}).`);
        return;
      }
      if (veiculoSelecionado && total && veiculoSelecionado.capacidade && total > veiculoSelecionado.capacidade) {
        setErro(`O número de passageiros não está correto: o total informado (${total}) é maior que a capacidade do veículo selecionado (${veiculoSelecionado.capacidade} lugares).`);
        return;
      }
    }

    if (form.modalidade !== 'Transfer' && atracoesSelecionadas.length === 0) {
      setErro('Selecione ao menos uma atração.');
      return;
    }

    const dados = { ...form, atracaoIds: atracoesSelecionadas.map((a) => a.id) };

    try {
      if (editandoId) {
        await atualizar('reservas', editandoId, dados);
      } else {
        await criar('reservas', dados);
      }
      limparFormulario();
      carregarReservas();
    } catch (error) {
      setErro(error.message || 'Erro ao salvar.');
    }
  }

  function handleEditar(r) {
    setForm({
      roteiroId: r.roteiroId,
      passageiroId: r.passageiroId,
      vendedorId: r.vendedorId,
      modalidade: r.modalidade,
      origem: r.origem || '',
      destino: r.destino || '',
      veiculoId: r.veiculoId ?? '',
      totalPassageiros: r.totalPassageiros ?? '',
      quantidadeAdultos: r.quantidadeAdultos ?? '',
      quantidadeCriancas: r.quantidadeCriancas ?? '',
      faixaEtariaCriancasDe: r.faixaEtariaCriancasDe ?? '',
      faixaEtariaCriancasAte: r.faixaEtariaCriancasAte ?? '',
      quantidadeIdosos: r.quantidadeIdosos ?? '',
      faixaEtariaIdososDe: r.faixaEtariaIdososDe ?? '',
      faixaEtariaIdososAte: r.faixaEtariaIdososAte ?? '',
      formaPagamento: r.formaPagamento || '',
    });
    setAtracoesSelecionadas((r.atracoes || []).map((ra) => ra.atracao));
    setEditandoId(r.id);
  }

  async function handleExcluir(id) {
    await excluir('reservas', id);
    carregarReservas();
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setAtracoesSelecionadas([]);
    setAtracaoParaAdicionar('');
    setEditandoId(null);
    setErro('');
  }

  return (
    <>
      <div className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 mb-2 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-suitcase-rolling text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Cadastro de Passeios</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Roteiro Personalizado <span className="text-rose-500">*</span></label>
              <select name="roteiroId" value={form.roteiroId} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                {roteiros.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Passageiro <span className="text-rose-500">*</span></label>
              <select name="passageiroId" value={form.passageiroId} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                {passageiros.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Vendedor <span className="text-rose-500">*</span></label>
              <select name="vendedorId" value={form.vendedorId} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                {vendedores.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
              </select>
            </div>
          </div>

          {passageiroSelecionado && (
            <p className="text-xs text-slate-500">Nacionalidade do passageiro: <strong>{passageiroSelecionado.nacionalidade || 'Não informada'}</strong></p>
          )}

          <div className="md:w-1/3">
            <label className="block text-sm font-medium text-slate-700 mb-1">Modalidade <span className="text-rose-500">*</span></label>
            <select name="modalidade" value={form.modalidade} onChange={handleChange} required
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
              <option value="">Selecione</option>
              <option value="Transfer">Transfer</option>
              <option value="Passeio">Passeio</option>
              <option value="Atrações">Atrações</option>
            </select>
          </div>

          {form.modalidade === 'Transfer' && (
            <div className="pt-6 border-t border-slate-100 space-y-6">
              <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Dados do Transfer</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Origem <span className="text-rose-500">*</span></label>
                  <input name="origem" value={form.origem} onChange={handleChange} required
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Destino <span className="text-rose-500">*</span></label>
                  <input name="destino" value={form.destino} onChange={handleChange} required
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Veículo disponível <span className="text-rose-500">*</span></label>
                  <select name="veiculoId" value={form.veiculoId} onChange={handleChange} required
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                    <option value="">Selecione</option>
                    {veiculos.map((v) => <option key={v.id} value={v.id}>{v.placa} — {v.modelo} (até {v.capacidade || '?'} pax)</option>)}
                  </select>
                </div>
              </div>

              {veiculoSelecionado && (
                <p className="text-xs text-slate-500">Propriedade do veículo: <strong>{veiculoSelecionado.tipoPropriedade || 'Não informada'}</strong></p>
              )}

              <div className="md:w-1/3">
                <label className="block text-sm font-medium text-slate-700 mb-1">Total de passageiros <span className="text-rose-500">*</span></label>
                <input name="totalPassageiros" type="number" min="0" value={form.totalPassageiros} onChange={handleChange} required
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
              </div>
            </div>
          )}

          {(form.modalidade === 'Passeio' || form.modalidade === 'Atrações') && (
            <div className="pt-6 border-t border-slate-100">
              <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">Atrações <span className="text-rose-500">*</span></h3>
              <div className="flex gap-3">
                <select value={atracaoParaAdicionar} onChange={(e) => setAtracaoParaAdicionar(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione uma atração</option>
                  {atracoesDisponiveis.map((a) => <option key={a.id} value={a.id}>{a.nome} — {a.cidade}</option>)}
                </select>
                <button type="button" onClick={handleAdicionarAtracao}
                  className="gradient-btn text-white px-6 rounded-lg font-semibold flex items-center gap-2">
                  <i className="fas fa-plus"></i> Adicionar
                </button>
              </div>
              {atracoesSelecionadas.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {atracoesSelecionadas.map((a, indice) => (
                    <span key={a.id} className="badge-active px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-2">
                      {a.nome}
                      <button type="button" onClick={() => handleRemoverAtracao(indice)} className="text-indigo-700 hover:text-rose-600">
                        <i className="fas fa-times"></i>
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {form.modalidade && (
            <div className="pt-6 border-t border-slate-100">
              <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">Composição do grupo</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quantos adultos</label>
                  <input name="quantidadeAdultos" type="number" min="0" value={form.quantidadeAdultos} onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quantas crianças</label>
                  <input name="quantidadeCriancas" type="number" min="0" value={form.quantidadeCriancas} onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quantos idosos</label>
                  <input name="quantidadeIdosos" type="number" min="0" value={form.quantidadeIdosos} onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Faixa etária das crianças - de</label>
                    <input name="faixaEtariaCriancasDe" type="number" min="0" value={form.faixaEtariaCriancasDe} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-700 mb-1">até</label>
                    <input name="faixaEtariaCriancasAte" type="number" min="0" value={form.faixaEtariaCriancasAte} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                </div>
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Faixa etária dos idosos - de</label>
                    <input name="faixaEtariaIdososDe" type="number" min="0" value={form.faixaEtariaIdososDe} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-700 mb-1">até</label>
                    <input name="faixaEtariaIdososAte" type="number" min="0" value={form.faixaEtariaIdososAte} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                </div>
              </div>

              <div className="md:w-1/3 mt-6">
                <label className="block text-sm font-medium text-slate-700 mb-1">Forma de pagamento</label>
                <select name="formaPagamento" value={form.formaPagamento} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value="">Selecione</option>
                  {FORMAS_PAGAMENTO.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
            </div>
          )}

          {erro && <p className="text-sm text-rose-500">{erro}</p>}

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
          <h3 className="text-lg font-bold text-slate-800">Passeios Cadastrados</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {reservas.length} {reservas.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Roteiro</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Passageiro</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Modalidade</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Vendedor</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reservas.map((r) => (
                <tr key={r.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4 text-slate-600">{r.roteiro?.nome || '-'}</td>
                  <td className="px-6 py-4 text-slate-700 font-medium">{r.passageiro?.nome || '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{r.modalidade}</td>
                  <td className="px-6 py-4 text-slate-600">{r.vendedor?.nome || '-'}</td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEditar(r)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Editar">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button onClick={() => handleExcluir(r.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Excluir">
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