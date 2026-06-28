import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useEmpresaBranding } from '../EmpresaBrandingContext';
import { obterLogoSrc } from '../utils/aplicarEmpresaBranding';

export default function Login() {
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const { entrar } = useAuth();
  const { branding } = useEmpresaBranding();
  const navigate = useNavigate();
  const logoSrc = obterLogoSrc(branding);
  const nomeEmpresa = branding?.nomeEmpresa || 'Sistema de Cadastro';

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      await entrar(login, senha);
      navigate('/passageiros');
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="glass-card rounded-2xl p-8 w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <img src={logoSrc} alt={nomeEmpresa} className="h-16 mb-4 object-contain" />
          <h1 className="text-xl font-semibold text-slate-800">{nomeEmpresa}</h1>
          <p className="text-slate-500 text-sm">Entre com seu login e senha</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Login</label>
            <input value={login} onChange={(e) => setLogin(e.target.value)} required autoFocus
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Senha</label>
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>

          {erro && <p className="text-sm text-rose-500">{erro}</p>}

          <button type="submit" disabled={carregando}
            className="gradient-btn text-white w-full py-3 rounded-xl font-semibold text-lg flex items-center justify-center gap-2 disabled:opacity-60">
            <i className="fas fa-sign-in-alt"></i> {carregando ? 'Entrando...' : 'Entrar'}
          </button>

          <p className="text-center text-sm">
            <Link to="/esqueci-senha" className="hover:underline" style={{ color: 'var(--cor-primaria)' }}>
              Esqueci minha senha
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
