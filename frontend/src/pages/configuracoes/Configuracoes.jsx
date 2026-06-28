import { useState } from 'react';
import EmpresaTab from './EmpresaTab';
import PersonalizacaoTab from './PersonalizacaoTab';

const ABAS = [
  { id: 'empresa', rotulo: 'Empresa', icone: 'fa-building' },
  { id: 'personalizacao', rotulo: 'Personalização', icone: 'fa-palette' },
];

export default function Configuracoes() {
  const [abaAtiva, setAbaAtiva] = useState('empresa');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
          <i className="fas fa-cog text-xl"></i>
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">Configurações</h1>
          <p className="text-sm text-slate-500">Dados da empresa e identidade visual do sistema</p>
        </div>
      </div>

      <div className="no-print flex flex-wrap gap-2 border-b border-slate-200 pb-1">
        {ABAS.map((aba) => (
          <button
            key={aba.id}
            type="button"
            onClick={() => setAbaAtiva(aba.id)}
            className={`nav-item px-4 py-2 text-sm ${abaAtiva === aba.id ? 'active' : ''}`}
          >
            <i className={`fas ${aba.icone} mr-2`}></i>
            {aba.rotulo}
          </button>
        ))}
      </div>

      {abaAtiva === 'empresa' ? <EmpresaTab /> : <PersonalizacaoTab />}
    </div>
  );
}
