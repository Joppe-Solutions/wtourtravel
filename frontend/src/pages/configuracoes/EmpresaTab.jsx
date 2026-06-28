import { useEffect, useState } from 'react';
import { listar, salvarSingleton } from '../../api';
import { useEmpresaBranding } from '../../EmpresaBrandingContext';

const FORM_VAZIO = {
  nomeEmpresa: '',
  cnpj: '',
  email: '',
  telefone: '',
  endereco: '',
};

function formatarData(valor) {
  if (!valor) return null;
  try {
    return new Date(valor).toLocaleString('pt-BR');
  } catch {
    return null;
  }
}

export default function EmpresaTab() {
  const [form, setForm] = useState(FORM_VAZIO);
  const [salvo, setSalvo] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [atualizadoEm, setAtualizadoEm] = useState(null);
  const { recarregar } = useEmpresaBranding();

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setCarregando(true);
    try {
      const dados = await listar('configuracao-empresa');
      setForm({
        nomeEmpresa: dados.nomeEmpresa ?? '',
        cnpj: dados.cnpj ?? '',
        email: dados.email ?? '',
        telefone: dados.telefone ?? '',
        endereco: dados.endereco ?? '',
      });
      setAtualizadoEm(dados.atualizadoEm);
    } finally {
      setCarregando(false);
    }
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setSalvo(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSalvando(true);
    try {
      const dados = await salvarSingleton('configuracao-empresa', form);
      setAtualizadoEm(dados.atualizadoEm);
      setSalvo(true);
      await recarregar();
    } catch (error) {
      alert(error.message);
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return <p className="text-slate-400">Carregando dados da empresa...</p>;
  }

  return (
    <div className="no-print glass-card rounded-2xl p-6 md:p-8 max-w-3xl">
      {atualizadoEm && (
        <p className="text-xs text-slate-400 mb-4">
          Última atualização: {formatarData(atualizadoEm)}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Nome da empresa</label>
            <input name="nomeEmpresa" value={form.nomeEmpresa} onChange={handleChange}
              placeholder="Ex: World Tour Travel"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">CNPJ</label>
            <input name="cnpj" value={form.cnpj} onChange={handleChange}
              placeholder="00.000.000/0000-00"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
            <input name="telefone" value={form.telefone} onChange={handleChange}
              placeholder="(21) 99999-9999"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
            <input name="email" type="email" value={form.email} onChange={handleChange}
              placeholder="contato@empresa.com"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Endereço</label>
            <textarea name="endereco" value={form.endereco} onChange={handleChange} rows={3}
              placeholder="Rua, número, bairro, cidade — UF"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all resize-none" />
          </div>
        </div>

        <div className="pt-2 flex items-center gap-3">
          <button type="submit" disabled={salvando}
            className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold flex items-center gap-2 disabled:opacity-60">
            <i className="fas fa-save"></i> {salvando ? 'Salvando...' : 'Salvar'}
          </button>
          {salvo && <span className="text-sm text-emerald-600 font-medium">Dados salvos!</span>}
        </div>
      </form>
    </div>
  );
}
