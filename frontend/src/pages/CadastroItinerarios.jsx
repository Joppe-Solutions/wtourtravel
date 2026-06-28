import { useState, useEffect } from 'react';
import { listar, criar, atualizar, excluir } from '../api';

const CLASSIFICACOES = [
  { value: 'ingresso',    label: 'Ingresso'    },
  { value: 'passeio',     label: 'Passeio'     },
  { value: 'restaurante', label: 'Restaurante' },
];

const STATUS_OPCOES = [
  { value: 'ativo',   label: 'Ativo'   },
  { value: 'inativo', label: 'Inativo' },
];

const FORM_VAZIO = {
  nome:                   '',
  classificacao:          '',
  descricao:              '',
  status:                 'ativo',
  valorAdultoBrasileiro:  '',
  valorCriancaBrasileiro: '',
  valorIdosoBrasileiro:   '',
  valorAdultoEstrangeiro:  '',
  valorCriancaEstrangeiro: '',
  valorIdosoEstrangeiro:   '',
};

// Formata número decimal para exibição no input (máx 2 casas)
function toInputValue(v) {
  if (v === null || v === undefined || v === '') return '';
  return String(parseFloat(v));
}

// Componente definido FORA do pai para que o React reutilize o mesmo tipo a
// cada re-render — evita perda de foco ao digitar nos campos de valor.
function CampoValor({ name, label, value, onChange }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">
        {label}
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium select-none">
          R$
        </span>
        <input
          type="number"
          min="0"
          step="0.01"
          name={name}
          value={value}
          onChange={onChange}
          placeholder="0,00"
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all"
        />
      </div>
    </div>
  );
}

export default function CadastroItinerarios() {
  const [itinerarios, setItinerarios] = useState([]);
  const [form, setForm]               = useState(FORM_VAZIO);
  const [editandoId, setEditandoId]   = useState(null);
  const [carregando, setCarregando]   = useState(false);
  const [erro, setErro]               = useState('');
  const [busca, setBusca]             = useState('');

  useEffect(() => {
    carregarItinerarios();
  }, []);

  async function carregarItinerarios() {
    try {
      const lista = await listar('cadastro-itinerarios');
      setItinerarios(Array.isArray(lista) ? lista : []);
    } catch {
      setErro('Erro ao carregar itinerários.');
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    if (!form.nome.trim()) { setErro('O campo Nome é obrigatório.'); return; }
    setCarregando(true);
    try {
      const toNum = (v) => (v === '' ? null : parseFloat(v));
      const payload = {
        nome:                   form.nome.trim(),
        classificacao:          form.classificacao || null,
        descricao:              form.descricao.trim() || null,
        status:                 form.status || 'ativo',
        valorAdultoBrasileiro:  toNum(form.valorAdultoBrasileiro),
        valorCriancaBrasileiro: toNum(form.valorCriancaBrasileiro),
        valorIdosoBrasileiro:   toNum(form.valorIdosoBrasileiro),
        valorAdultoEstrangeiro:  toNum(form.valorAdultoEstrangeiro),
        valorCriancaEstrangeiro: toNum(form.valorCriancaEstrangeiro),
        valorIdosoEstrangeiro:   toNum(form.valorIdosoEstrangeiro),
      };
      if (editandoId) {
        await atualizar('cadastro-itinerarios', editandoId, payload);
      } else {
        await criar('cadastro-itinerarios', payload);
      }
      limparFormulario();
      await carregarItinerarios();
    } catch (err) {
      setErro(err.message || 'Erro ao salvar itinerário.');
    } finally {
      setCarregando(false);
    }
  }

  function handleEditar(item) {
    setForm({
      nome:                   item.nome          || '',
      classificacao:          item.classificacao || '',
      descricao:              item.descricao     || '',
      status:                 item.status        || 'ativo',
      valorAdultoBrasileiro:  toInputValue(item.valorAdultoBrasileiro),
      valorCriancaBrasileiro: toInputValue(item.valorCriancaBrasileiro),
      valorIdosoBrasileiro:   toInputValue(item.valorIdosoBrasileiro),
      valorAdultoEstrangeiro:  toInputValue(item.valorAdultoEstrangeiro),
      valorCriancaEstrangeiro: toInputValue(item.valorCriancaEstrangeiro),
      valorIdosoEstrangeiro:   toInputValue(item.valorIdosoEstrangeiro),
    });
    setEditandoId(item.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleExcluir(id) {
    if (!window.confirm('Deseja excluir este itinerário?')) return;
    try {
      await excluir('cadastro-itinerarios', id);
      await carregarItinerarios();
    } catch (err) {
      setErro(err.message || 'Erro ao excluir.');
    }
  }

  function limparFormulario() {
    setForm(FORM_VAZIO);
    setEditandoId(null);
    setErro('');
  }

  const classificacaoLabel = (v) =>
    CLASSIFICACOES.find((c) => c.value === v)?.label || v || '—';

  const badgeClasse = (v) => {
    if (v === 'ingresso')    return 'bg-blue-100 text-blue-700';
    if (v === 'passeio')     return 'bg-emerald-100 text-emerald-700';
    if (v === 'restaurante') return 'bg-amber-100 text-amber-700';
    return 'bg-slate-100 text-slate-600';
  };

  const statusBadgeClasse = (v) =>
    v === 'ativo'
      ? 'bg-emerald-100 text-emerald-700'
      : 'bg-slate-100 text-slate-500';

  const itensFiltrados = itinerarios.filter((it) => {
    if (!busca.trim()) return true;
    const t = busca.toLowerCase();
    return [it.nome, it.classificacao, it.descricao, it.status]
      .some((v) => v && String(v).toLowerCase().includes(t));
  });

  return (
    <>
      {/* ── Formulário ── */}
      <div className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 mb-2 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-route text-xl"></i>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-800">
              {editandoId ? 'Editar Itinerário' : 'Cadastro de Itinerário'}
            </h2>
            <p className="text-sm text-slate-500">
              Registre itinerários disponíveis para ingressos, passeios e restaurantes
            </p>
          </div>
        </div>

        {erro && (
          <div className="mt-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg px-4 py-3 flex items-center gap-2 text-sm">
            <i className="fas fa-exclamation-circle"></i>
            {erro}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 mt-6">

          {/* ── Identificação ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* Nome */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nome <span className="text-rose-500">*</span>
              </label>
              <input
                name="nome"
                value={form.nome}
                onChange={handleChange}
                required
                placeholder="Ex: City Tour Rio de Janeiro"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all"
              />
            </div>

            {/* Classificação */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Classificação
              </label>
              <select
                name="classificacao"
                value={form.classificacao}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all"
              >
                <option value="">Selecione...</option>
                {CLASSIFICACOES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all"
              >
                {STATUS_OPCOES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            {/* Descrição — largura total */}
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Descrição
              </label>
              <textarea
                name="descricao"
                value={form.descricao}
                onChange={handleChange}
                rows={3}
                placeholder="Descreva o itinerário, pontos de interesse, observações..."
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-y"
              />
            </div>
          </div>

          {/* ── Tabela de Valores ── */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">

            {/* Cabeçalho da seção */}
            <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex items-center gap-2">
              <i className="fas fa-tags text-indigo-500 text-sm"></i>
              <span className="text-sm font-semibold text-slate-700">Tabela de Valores</span>
              <span className="text-xs text-slate-400 ml-1">(opcional)</span>
            </div>

            <div className="p-5 space-y-5">

              {/* Linha 1 — Brasileiros */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                    <i className="fas fa-flag text-[10px]"></i>
                    Brasileiros
                  </span>
                </div>
                <div className="grid grid-net grid-cols-1 md:grid-cols-3 gap-4">
                  <CampoValor name="valorAdultoBrasileiro"  label="Adulto"  value={form.valorAdultoBrasileiro}  onChange={handleChange} />
                  <CampoValor name="valorCriancaBrasileiro" label="Criança" value={form.valorCriancaBrasileiro} onChange={handleChange} />
                  <CampoValor name="valorIdosoBrasileiro"   label="Idoso"   value={form.valorIdosoBrasileiro}   onChange={handleChange} />
                </div>
              </div>

              {/* Divisor */}
              <div className="border-t border-slate-100" />

              {/* Linha 2 — Estrangeiros */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
                    <i className="fas fa-globe text-[10px]"></i>
                    Estrangeiros
                  </span>
                </div>
                <div className="grid grid-net grid-cols-1 md:grid-cols-3 gap-4">
                  <CampoValor name="valorAdultoEstrangeiro"  label="Adulto"  value={form.valorAdultoEstrangeiro}  onChange={handleChange} />
                  <CampoValor name="valorCriancaEstrangeiro" label="Criança" value={form.valorCriancaEstrangeiro} onChange={handleChange} />
                  <CampoValor name="valorIdosoEstrangeiro"   label="Idoso"   value={form.valorIdosoEstrangeiro}   onChange={handleChange} />
                </div>
              </div>

            </div>
          </div>

          {/* ── Botões ── */}
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={carregando}
              className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold text-lg flex items-center gap-2 disabled:opacity-60"
            >
              <i className={`fas ${carregando ? 'fa-spinner fa-spin' : 'fa-save'}`}></i>
              {editandoId ? 'Salvar alterações' : 'Cadastrar'}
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

      {/* ── Listagem ── */}
      <div className="glass-card rounded-2xl p-6 md:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h3 className="text-lg font-semibold text-slate-800">
            Itinerários cadastrados
            <span className="ml-2 text-sm font-normal text-slate-400">
              ({itensFiltrados.length})
            </span>
          </h3>
          <div className="relative w-full sm:w-72">
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, classificação..."
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all"
            />
          </div>
        </div>

        {itensFiltrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <i className="fas fa-route text-4xl mb-3"></i>
            <p className="text-sm">
              {busca ? 'Nenhum resultado encontrado.' : 'Nenhum itinerário cadastrado ainda.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left font-semibold text-slate-600 py-3 px-4">Nome</th>
                  <th className="text-left font-semibold text-slate-600 py-3 px-4">Classificação</th>
                  <th className="text-left font-semibold text-slate-600 py-3 px-4">Status</th>
                  <th className="text-left font-semibold text-slate-600 py-3 px-4">Valores BR</th>
                  <th className="text-left font-semibold text-slate-600 py-3 px-4">Valores Ext.</th>
                  <th className="text-left font-semibold text-slate-600 py-3 px-4">Descrição</th>
                  <th className="text-center font-semibold text-slate-600 py-3 px-4">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {itensFiltrados.map((it) => {

                  // Formata valor para exibição compacta: "Ad R$10 / Cr R$5 / Id R$8"
                  const fmtValor = (v) =>
                    v != null ? `R$ ${parseFloat(v).toFixed(2).replace('.', ',')}` : null;

                  const valoresBR = [
                    it.valorAdultoBrasileiro  != null ? `Ad ${fmtValor(it.valorAdultoBrasileiro)}`  : null,
                    it.valorCriancaBrasileiro != null ? `Cr ${fmtValor(it.valorCriancaBrasileiro)}` : null,
                    it.valorIdosoBrasileiro   != null ? `Id ${fmtValor(it.valorIdosoBrasileiro)}`   : null,
                  ].filter(Boolean);

                  const valoresExt = [
                    it.valorAdultoEstrangeiro  != null ? `Ad ${fmtValor(it.valorAdultoEstrangeiro)}`  : null,
                    it.valorCriancaEstrangeiro != null ? `Cr ${fmtValor(it.valorCriancaEstrangeiro)}` : null,
                    it.valorIdosoEstrangeiro   != null ? `Id ${fmtValor(it.valorIdosoEstrangeiro)}`   : null,
                  ].filter(Boolean);

                  return (
                    <tr key={it.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-medium text-slate-800">{it.nome}</td>

                      <td className="py-3 px-4">
                        {it.classificacao ? (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeClasse(it.classificacao)}`}>
                            {classificacaoLabel(it.classificacao)}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusBadgeClasse(it.status)}`}>
                          {it.status === 'ativo' ? (
                            <><i className="fas fa-circle text-[8px] mr-1.5"></i>Ativo</>
                          ) : (
                            <><i className="fas fa-circle text-[8px] mr-1.5"></i>Inativo</>
                          )}
                        </span>
                      </td>

                      {/* Valores Brasileiros */}
                      <td className="py-3 px-4 text-slate-600 text-xs">
                        {valoresBR.length > 0 ? (
                          <div className="flex flex-col gap-0.5">
                            {valoresBR.map((v, i) => <span key={i}>{v}</span>)}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Valores Estrangeiros */}
                      <td className="py-3 px-4 text-slate-600 text-xs">
                        {valoresExt.length > 0 ? (
                          <div className="flex flex-col gap-0.5">
                            {valoresExt.map((v, i) => <span key={i}>{v}</span>)}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-500 max-w-xs">
                        <span className="line-clamp-2">
                          {it.descricao || <span className="text-slate-400">—</span>}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleEditar(it)}
                            className="w-8 h-8 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 flex items-center justify-center transition-colors"
                            title="Editar"
                          >
                            <i className="fas fa-edit text-xs"></i>
                          </button>
                          <button
                            onClick={() => handleExcluir(it.id)}
                            className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors"
                            title="Excluir"
                          >
                            <i className="fas fa-trash text-xs"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}