import { useState, useEffect, useRef } from 'react';
import { listar, criar, atualizar, excluir } from '../api';

const MARCAS = [
  'Chevrolet', 'Fiat', 'Volkswagen', 'Toyota', 'Honda', 'Hyundai',
  'Renault', 'Nissan', 'Jeep', 'Ford', 'Peugeot', 'Citroën', 'Mitsubishi',
  'Kia', 'BMW', 'Mercedes-Benz', 'Audi', 'Volvo', 'BYD', 'CAOA Chery',
  'RAM', 'Suzuki', 'Land Rover', 'Porsche', 'Lexus', 'Mini', 'Jaguar',
];

const FORM_VAZIO = {
  placa: '', chassi: '', modelo: '', marca: '', ano: '', cor: '', categoriaVeiculoId: '',
  combustivel: '', capacidade: '', climatizado: true, quilometragem: '',
  consumoMedio: '', tipoPropriedade: 'Próprio', seguro: '',
  possuiGnv: false, tamanhoCilindroGnv: '', dataUltimaInspecaoGnv: '', dataProximaInspecaoGnv: '',
  possuiFinanciamento: false, totalParcelas: '', valorParcela: '', capacidadePortaMalas: '',
};

const ITENS_POR_PAGINA = 10;

export default function Veiculos() {
  const [veiculos, setVeiculos] = useState([]);
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const [categoriasVeiculo, setCategoriasVeiculo] = useState([]);
  const formRef = useRef(null);

  // Busca e paginação
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);

  useEffect(() => { carregarVeiculos(); carregarCategoriasVeiculo(); }, []);

  async function carregarVeiculos() {
    const dados = await listar('veiculos');
    setVeiculos(dados);
  }

  async function carregarCategoriasVeiculo() {
    setCategoriasVeiculo(await listar('categorias-veiculo'));
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (editandoId) {
      await atualizar('veiculos', editandoId, form);
    } else {
      await criar('veiculos', form);
    }
    limparFormulario();
    carregarVeiculos();
  }

  function handleEditar(v) {
    setForm({
      placa:                 v.placa,
      chassi:                v.chassi               || '',
      modelo:                v.modelo,
      marca:                 v.marca                || '',
      ano:                   v.ano                  ?? '',
      cor:                   v.cor                  || '',
      categoriaVeiculoId:    v.categoriaVeiculoId   ?? '',
      combustivel:           v.combustivel          || '',
      capacidade:            v.capacidade           ?? '',
      climatizado:           v.climatizado          ?? true,
      quilometragem:         v.quilometragem        ?? '',
      consumoMedio:          v.consumoMedio         ?? '',
      tipoPropriedade:       v.tipoPropriedade      || 'Próprio',
      seguro:                v.seguro               || '',
      possuiGnv:             v.possuiGnv            ?? false,
      tamanhoCilindroGnv:    v.tamanhoCilindroGnv   ?? '',
      dataUltimaInspecaoGnv:  v.dataUltimaInspecaoGnv  ? v.dataUltimaInspecaoGnv.substring(0, 10)  : '',
      dataProximaInspecaoGnv: v.dataProximaInspecaoGnv ? v.dataProximaInspecaoGnv.substring(0, 10) : '',
      possuiFinanciamento:   v.possuiFinanciamento  ?? false,
      totalParcelas:         v.totalParcelas        ?? '',
      valorParcela:          v.valorParcela         ?? '',
      capacidadePortaMalas:  v.capacidadePortaMalas ?? '',
    });
    setEditandoId(v.id);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  async function handleExcluir(id) {
    await excluir('veiculos', id);
    carregarVeiculos();
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setEditandoId(null);
  }

  const possuiGnv = form.possuiGnv === true || form.possuiGnv === 'true';
  const possuiFinanciamento = form.possuiFinanciamento === true || form.possuiFinanciamento === 'true';

  // Filtro de busca: Placa, Chassi, Modelo e Marca
  const veiculosFiltrados = veiculos.filter((v) =>
    `${v.placa} ${v.chassi || ''} ${v.modelo} ${v.marca || ''}`.toLowerCase()
      .includes(busca.toLowerCase())
  );
  const totalPaginas    = Math.max(1, Math.ceil(veiculosFiltrados.length / ITENS_POR_PAGINA));
  const paginaAtual     = Math.min(pagina, totalPaginas);
  const inicio          = (paginaAtual - 1) * ITENS_POR_PAGINA;
  const veiculosPagina  = veiculosFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA);

  function handleBusca(e) {
    setBusca(e.target.value);
    setPagina(1);
  }

  return (
    <>
      {/* ── Formulário ── */}
      <div ref={formRef} className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 mb-2 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-car text-xl"></i>
          </div>
          <h2 className="text-xl font-semibold text-slate-800">Cadastro de Veículos</h2>
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-2">
          Campos marcados com <span className="text-rose-500 font-semibold">*</span> são obrigatórios.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {/* Placa / Chassi / Modelo */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Placa <span className="text-rose-500">*</span></label>
              <input name="placa" value={form.placa} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all uppercase" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Chassi</label>
              <input name="chassi" value={form.chassi} onChange={handleChange} maxLength={17}
                placeholder="Ex: 9BWZZZ377VT004251"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all uppercase" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Modelo <span className="text-rose-500">*</span></label>
              <input name="modelo" value={form.modelo} onChange={handleChange} required
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Marca / Ano / Cor */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Marca</label>
              <select name="marca" value={form.marca} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                {MARCAS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ano</label>
              <input name="ano" type="number" value={form.ano} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cor</label>
              <input name="cor" value={form.cor} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Categoria / Combustível / Consumo Médio */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Categoria do veículo</label>
              <select name="categoriaVeiculoId" value={form.categoriaVeiculoId} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                {categoriasVeiculo.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Combustível</label>
              <select name="combustivel" value={form.combustivel} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="">Selecione</option>
                <option value="Gasolina">Gasolina</option>
                <option value="Etanol">Etanol</option>
                <option value="Flex">Flex</option>
                <option value="Diesel">Diesel</option>
                <option value="Elétrico">Elétrico</option>
                <option value="Híbrido">Híbrido</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Consumo médio (km/l)</label>
              <input name="consumoMedio" type="number" step="0.1" min="0" value={form.consumoMedio} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Quilometragem / Capacidade / Porta-malas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Quilometragem</label>
              <input name="quilometragem" type="number" value={form.quilometragem} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Capacidade (passageiros)</label>
              <input name="capacidade" type="number" value={form.capacidade} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Capacidade do porta-malas (L)</label>
              <input name="capacidadePortaMalas" type="number" min="0" value={form.capacidadePortaMalas} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Ar-condicionado / Propriedade / Financiamento */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ar-condicionado</label>
              <select name="climatizado" value={form.climatizado} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value={true}>Sim</option>
                <option value={false}>Não</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Propriedade do veículo</label>
              <select name="tipoPropriedade" value={form.tipoPropriedade} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value="Próprio">Próprio</option>
                <option value="Terceirizado">Terceirizado</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Possui financiamento</label>
              <select name="possuiFinanciamento" value={form.possuiFinanciamento} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                <option value={false}>Não</option>
                <option value={true}>Sim</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Campos de financiamento */}
            {possuiFinanciamento && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Total de parcelas</label>
                  <input name="totalParcelas" type="number" min="1" step="1" value={form.totalParcelas} onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Valor da parcela (R$)</label>
                  <input name="valorParcela" type="number" min="0" step="0.01" value={form.valorParcela} onChange={handleChange}
                    placeholder="0,00"
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                </div>
              </>
            )}

            {/* Apólice */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Apólice de seguro</label>
              <input name="seguro" value={form.seguro} onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>
          </div>

          {/* Bloco GNV */}
          <div className="pt-6 border-t border-slate-100">
            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">GNV</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Possui GNV</label>
                <select name="possuiGnv" value={form.possuiGnv} onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all">
                  <option value={false}>Não</option>
                  <option value={true}>Sim</option>
                </select>
              </div>
              {possuiGnv && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Tamanho do cilindro (litros)</label>
                    <input name="tamanhoCilindroGnv" type="number" step="0.1" min="0" value={form.tamanhoCilindroGnv} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Data da última inspeção/requalificação</label>
                    <input name="dataUltimaInspecaoGnv" type="date" value={form.dataUltimaInspecaoGnv} onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                  </div>
                </>
              )}
            </div>
            {possuiGnv && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Data da próxima inspeção</label>
                  <input name="dataProximaInspecaoGnv" type="date" value={form.dataProximaInspecaoGnv} onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
                </div>
              </div>
            )}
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

      {/* ── Listagem ── */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b bg-white space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-800">Veículos Cadastrados</h3>
            <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              {veiculosFiltrados.length} {veiculosFiltrados.length === 1 ? 'Registro' : 'Registros'}
            </span>
          </div>
          {/* Busca */}
          <div className="relative">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
            <input
              type="text"
              placeholder="Buscar por placa, chassi, modelo ou marca..."
              value={busca}
              onChange={handleBusca}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Placa</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Chassi</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Modelo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Marca</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Propriedade</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">GNV</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {veiculosPagina.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-400 text-sm">
                    {busca ? 'Nenhum veículo encontrado para esta busca.' : 'Nenhum veículo cadastrado.'}
                  </td>
                </tr>
              ) : veiculosPagina.map((v) => (
                <tr key={v.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4 text-slate-700 font-medium font-mono">{v.placa}</td>
                  <td className="px-6 py-4 text-slate-600 font-mono text-xs">{v.chassi || '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{v.modelo}</td>
                  <td className="px-6 py-4 text-slate-600">{v.marca || '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{v.tipoPropriedade || '-'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${v.possuiGnv ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {v.possuiGnv ? 'Sim' : 'Não'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right no-print">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleEditar(v)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Editar">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button onClick={() => handleExcluir(v.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors" title="Excluir">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Paginação */}
        {totalPaginas > 1 && (
          <div className="p-4 border-t flex items-center justify-between bg-white">
            <p className="text-xs text-slate-500">
              Exibindo {inicio + 1}–{Math.min(inicio + ITENS_POR_PAGINA, veiculosFiltrados.length)} de {veiculosFiltrados.length} registros
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                disabled={paginaAtual === 1}
                className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <i className="fas fa-chevron-left"></i>
              </button>
              {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setPagina(n)}
                  className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                    n === paginaAtual
                      ? 'bg-indigo-600 border-indigo-600 text-white font-semibold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                disabled={paginaAtual === totalPaginas}
                className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <i className="fas fa-chevron-right"></i>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
