import { maskCpfOuPassaporte, maskTelefone } from '../../masks';
import { INPUT, NOVO_CLIENTE_VAZIO } from './constants';
import ComboboxPassageiro from './ComboboxPassageiro';

export default function SeletorCliente({
  passageiros,
  passageiroId,
  modoCliente,
  onModoChange,
  novoCliente = NOVO_CLIENTE_VAZIO,
  onNovoChange,
  onSelect,
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onModoChange('existente')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${modoCliente === 'existente' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
        >
          Cliente existente
        </button>
        <button
          type="button"
          onClick={() => onModoChange('novo')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${modoCliente === 'novo' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
        >
          <i className="fas fa-user-plus mr-1"></i> Novo cliente
        </button>
      </div>

      {modoCliente === 'existente' ? (
        <ComboboxPassageiro passageiros={passageiros} value={passageiroId} onChange={onSelect} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl border border-indigo-100 bg-indigo-50/30">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Nome <span className="text-rose-500">*</span></label>
            <input
              type="text"
              value={novoCliente.nome}
              onChange={(e) => onNovoChange({ ...novoCliente, nome: e.target.value })}
              placeholder="Nome completo do cliente"
              className={INPUT}
              required={modoCliente === 'novo'}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
            <input
              type="text"
              value={novoCliente.telefone}
              onChange={(e) => onNovoChange({ ...novoCliente, telefone: maskTelefone(e.target.value) })}
              placeholder="(21) 99999-9999"
              className={INPUT}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">CPF / Passaporte</label>
            <input
              type="text"
              value={novoCliente.cpf}
              onChange={(e) => onNovoChange({ ...novoCliente, cpf: maskCpfOuPassaporte(e.target.value) })}
              className={INPUT}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
            <input
              type="email"
              value={novoCliente.email}
              onChange={(e) => onNovoChange({ ...novoCliente, email: e.target.value })}
              className={INPUT}
            />
          </div>
        </div>
      )}
    </div>
  );
}
