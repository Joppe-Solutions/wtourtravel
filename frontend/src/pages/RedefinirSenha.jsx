import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { redefinirSenha } from '../api';

export default function RedefinirSenha() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');

    if (novaSenha !== confirmarSenha) {
      setErro('As senhas não coincidem.');
      return;
    }

    setCarregando(true);
    try {
      await redefinirSenha(token, novaSenha);
      navigate('/login');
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
          <img src="/logo.jpg" alt="World Tour Travel" className="h-16 mb-4 object-contain" />
          <h1 className="text-xl font-semibold text-slate-800">Redefinir senha</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Token de redefinição</label>
            <input value={token} onChange={(e) => setToken(e.target.value)} required
              placeholder="Cole aqui o token recebido"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all font-mono text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nova senha</label>
            <input type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} required
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Confirmar nova senha</label>
            <input type="password" value={confirmarSenha} onChange={(e) => setConfirmarSenha(e.target.value)} required
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
          </div>

          {erro && <p className="text-sm text-rose-500">{erro}</p>}

          <button type="submit" disabled={carregando}
            className="gradient-btn text-white w-full py-3 rounded-xl font-semibold text-lg disabled:opacity-60">
            {carregando ? 'Salvando...' : 'Redefinir senha'}
          </button>

          <p className="text-center text-sm">
            <Link to="/login" className="text-indigo-600 hover:underline">Voltar para o login</Link>
          </p>
        </form>
      </div>
    </div>
  );
}