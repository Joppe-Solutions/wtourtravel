import { useEffect, useRef, useState } from 'react';

export default function ComboboxPassageiro({
  passageiros,
  value,
  onChange,
  placeholder = 'Selecione o cliente',
  inputClassName = 'bg-slate-50',
}) {
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState(false);
  const ref = useRef(null);
  const selecionado = passageiros.find((p) => p.id === Number(value));
  const filtrados = passageiros.filter((p) =>
    `${p.nome} ${p.cpf || ''}`.toLowerCase().includes(busca.toLowerCase()),
  );

  useEffect(() => {
    function fechar(e) {
      if (ref.current && !ref.current.contains(e.target)) setAberto(false);
    }
    document.addEventListener('mousedown', fechar);
    return () => document.removeEventListener('mousedown', fechar);
  }, []);

  return (
    <div ref={ref} className="relative">
      <div
        className={`w-full px-4 py-2.5 rounded-lg border border-slate-200 ${inputClassName} input-focus cursor-pointer flex items-center justify-between transition-all`}
        onClick={() => setAberto((a) => !a)}
      >
        <span className={selecionado ? 'text-slate-800' : 'text-slate-400'}>
          {selecionado
            ? `${selecionado.nome}${selecionado.cpf ? ` — ${selecionado.cpf}` : ''}`
            : placeholder}
        </span>
        <i className="fas fa-chevron-down text-slate-400 text-xs"></i>
      </div>
      {aberto && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg">
          <div className="p-2 border-b">
            <input
              autoFocus
              type="text"
              placeholder="Buscar cliente..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full px-3 py-1.5 rounded border border-slate-200 text-sm outline-none"
            />
          </div>
          <div className="max-h-48 overflow-y-auto">
            {filtrados.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-400">Nenhum resultado</p>
            ) : filtrados.map((p) => (
              <div
                key={p.id}
                className={`px-4 py-2.5 text-sm cursor-pointer hover:bg-indigo-50 ${Number(value) === p.id ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700'}`}
                onClick={() => { onChange(p.id); setBusca(''); setAberto(false); }}
              >
                {p.nome}{p.cpf ? ` — ${p.cpf}` : ''}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
