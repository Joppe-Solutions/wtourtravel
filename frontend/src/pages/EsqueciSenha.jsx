import { useState } from 'react';
import { Link } from 'react-router-dom';
import { esqueciSenha } from '../api';

export default function EsqueciSenha() {
  const [email, setEmail] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setMensagem('');
    setCarregando(true);
    try {
      const resposta = await esqueciSenha(email);
      setMensagem(resposta.mensagem);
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
          <h1 className="text-xl font-semibold text-slate-800">Recuperar senha</h1>
          <p className="text-slate-500 text-sm text-center">Informe seu e-mail cadastrado</p>
        </div>

        {mensagem ? (
          <div className="text-center space-y-4">
            <p className="text-sm text-slate-600">{mensagem}</p>
            <Link to="/login" className="text-indigo-600 hover:underline text-sm">Voltar para o login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 input-focus transition-all" />
            </div>

            {erro && <p className="text-sm text-rose-500">{erro}</p>}

            <button type="submit" disabled={carregando}
              className="gradient-btn text-white w-full py-3 rounded-xl font-semibold text-lg disabled:opacity-60">
              {carregando ? 'Enviando...' : 'Solicitar redefinição'}
            </button>

            <p className="text-center text-sm">
              <Link to="/login" className="text-indigo-600 hover:underline">Voltar para o login</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}