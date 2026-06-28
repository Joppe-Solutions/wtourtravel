import { useEffect, useState } from 'react';
import { listar, salvarSingleton } from '../../api';
import { useEmpresaBranding } from '../../EmpresaBrandingContext';
import { obterLogoSrc } from '../../utils/aplicarEmpresaBranding';

const FORM_VAZIO = {
  corPrimaria: '#4f46e5',
  corSecundaria: '#312e81',
  tema: 'light',
  logoData: null,
  faviconData: null,
};

const MAX_IMAGEM_BYTES = 2 * 1024 * 1024;

function lerArquivoComoDataUrl(arquivo) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo'));
    reader.readAsDataURL(arquivo);
  });
}

function MediaUpload({ rotulo, descricao, valor, onChange, onRemover }) {
  async function handleFile(e) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    if (!arquivo.type.startsWith('image/')) {
      alert('Selecione um arquivo de imagem (PNG, JPG ou SVG).');
      return;
    }
    if (arquivo.size > MAX_IMAGEM_BYTES) {
      alert('A imagem deve ter no máximo 2 MB.');
      return;
    }
    try {
      const dataUrl = await lerArquivoComoDataUrl(arquivo);
      onChange(dataUrl);
    } catch (error) {
      alert(error.message);
    }
    e.target.value = '';
  }

  return (
    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
      <p className="text-sm font-medium text-slate-700">{rotulo}</p>
      <p className="text-xs text-slate-400 mb-3">{descricao}</p>
      <div className="flex flex-wrap items-center gap-4">
        <div className="w-24 h-24 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden">
          {valor ? (
            <img src={valor} alt={rotulo} className="max-w-full max-h-full object-contain" />
          ) : (
            <i className="fas fa-image text-2xl text-slate-300"></i>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label className="cursor-pointer inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700">
            <i className="fas fa-upload"></i> Enviar imagem
            <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
          </label>
          {valor && (
            <button type="button" onClick={onRemover}
              className="text-sm text-rose-500 hover:text-rose-600 text-left">
              <i className="fas fa-trash-alt mr-1"></i> Remover
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PersonalizacaoTab() {
  const [form, setForm] = useState(FORM_VAZIO);
  const [salvo, setSalvo] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const { recarregar, branding } = useEmpresaBranding();

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setCarregando(true);
    try {
      const dados = await listar('configuracao-empresa');
      setForm({
        corPrimaria: dados.corPrimaria ?? '#4f46e5',
        corSecundaria: dados.corSecundaria ?? '#312e81',
        tema: dados.tema ?? 'light',
        logoData: dados.logoData ?? null,
        faviconData: dados.faviconData ?? null,
      });
    } finally {
      setCarregando(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSalvando(true);
    try {
      await salvarSingleton('configuracao-empresa', form);
      setSalvo(true);
      await recarregar();
    } catch (error) {
      alert(error.message);
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return <p className="text-slate-400">Carregando personalização...</p>;
  }

  const previewLogo = form.logoData || obterLogoSrc(branding);

  return (
    <div className="no-print space-y-6 max-w-3xl">
      <div className="glass-card rounded-2xl p-6 md:p-8">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Pré-visualização</h2>
        <div
          className="rounded-xl p-6 border border-slate-200"
          style={{
            background: form.tema === 'dark' ? '#0f172a' : '#ffffff',
            color: form.tema === 'dark' ? '#e2e8f0' : '#1e293b',
            borderColor: form.corPrimaria,
          }}
        >
          <div className="flex items-center gap-4">
            <img src={previewLogo} alt="Logo" className="h-12 object-contain" />
            <div>
              <p className="font-semibold" style={{ color: form.corSecundaria }}>
                {branding?.nomeEmpresa || 'Sistema de Cadastro'}
              </p>
              <button type="button" className="mt-2 px-4 py-1.5 rounded-lg text-white text-sm"
                style={{ background: `linear-gradient(135deg, ${form.corPrimaria}, ${form.corSecundaria})` }}>
                Botão exemplo
              </button>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 md:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cor primária</label>
            <div className="flex gap-2">
              <input type="color" value={form.corPrimaria}
                onChange={(e) => { setForm({ ...form, corPrimaria: e.target.value }); setSalvo(false); }}
                className="w-12 h-10 rounded cursor-pointer border border-slate-200" />
              <input value={form.corPrimaria}
                onChange={(e) => { setForm({ ...form, corPrimaria: e.target.value }); setSalvo(false); }}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 input-focus" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cor secundária</label>
            <div className="flex gap-2">
              <input type="color" value={form.corSecundaria}
                onChange={(e) => { setForm({ ...form, corSecundaria: e.target.value }); setSalvo(false); }}
                className="w-12 h-10 rounded cursor-pointer border border-slate-200" />
              <input value={form.corSecundaria}
                onChange={(e) => { setForm({ ...form, corSecundaria: e.target.value }); setSalvo(false); }}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 input-focus" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tema</label>
            <select value={form.tema}
              onChange={(e) => { setForm({ ...form, tema: e.target.value }); setSalvo(false); }}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus">
              <option value="light">Claro</option>
              <option value="dark">Escuro (sidebar)</option>
            </select>
          </div>
        </div>

        <MediaUpload
          rotulo="Logo"
          descricao="Exibido no login, menu lateral e vouchers. PNG ou JPG, até 2 MB."
          valor={form.logoData}
          onChange={(logoData) => { setForm({ ...form, logoData }); setSalvo(false); }}
          onRemover={() => { setForm({ ...form, logoData: null }); setSalvo(false); }}
        />

        <MediaUpload
          rotulo="Favicon"
          descricao="Ícone da aba do navegador. Recomendado 32×32 ou 64×64 px."
          valor={form.faviconData}
          onChange={(faviconData) => { setForm({ ...form, faviconData }); setSalvo(false); }}
          onRemover={() => { setForm({ ...form, faviconData: null }); setSalvo(false); }}
        />

        <div className="pt-2 flex items-center gap-3">
          <button type="submit" disabled={salvando}
            className="gradient-btn text-white px-8 py-3 rounded-xl font-semibold flex items-center gap-2 disabled:opacity-60">
            <i className="fas fa-save"></i> {salvando ? 'Salvando...' : 'Salvar personalização'}
          </button>
          {salvo && <span className="text-sm text-emerald-600 font-medium">Personalização salva!</span>}
        </div>
      </form>
    </div>
  );
}
