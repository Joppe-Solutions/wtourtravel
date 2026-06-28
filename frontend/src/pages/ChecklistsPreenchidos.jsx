import { useEffect, useState } from 'react';
import { listar, buscarPorId } from '../api';

export default function ChecklistsPreenchidos() {
  const [checklists, setChecklists] = useState([]);
  const [detalhe, setDetalhe] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);

  useEffect(() => { carregar(); }, []);

  async function carregar() {
    setChecklists(await listar('vehicle-checklists'));
  }

  async function verDetalhe(id) {
    setCarregandoDetalhe(true);
    try {
      setDetalhe(await buscarPorId('vehicle-checklists', id));
    } finally {
      setCarregandoDetalhe(false);
    }
  }

  return (
    <>
      <div className="no-print glass-card rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex items-center gap-3 border-b pb-4">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fas fa-clipboard-check text-xl"></i>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-800">Checklists Preenchidos</h2>
            <p className="text-sm text-slate-500 mt-1">
              Histórico de checklists enviados pelos motoristas no app. Somente visualização.
            </p>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b flex justify-between items-center bg-white">
          <h3 className="text-lg font-bold text-slate-800">Registros de Checklist</h3>
          <span className="badge-active px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {checklists.length} {checklists.length === 1 ? 'Registro' : 'Registros'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Modelo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Veículo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Motorista</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Reserva</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {checklists.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-400">Nenhum checklist preenchido ainda.</td>
                </tr>
              ) : checklists.map((c) => (
                <tr key={c.id} className="table-row-highlight transition-colors">
                  <td className="px-6 py-4 text-slate-600 font-mono">#{c.id}</td>
                  <td className="px-6 py-4 text-slate-700 font-medium">
                    {c.checklist_template?.name || `Template #${c.checklist_template_id}`}
                  </td>
                  <td className="px-6 py-4 text-slate-600">#{c.vehicle_id}</td>
                  <td className="px-6 py-4 text-slate-600">#{c.employee_id}</td>
                  <td className="px-6 py-4 text-slate-600">{c.booking_id ? `#${c.booking_id}` : '—'}</td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                      {LABEL_STATUS[c.status] || c.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right no-print">
                    <button
                      type="button"
                      onClick={() => verDetalhe(c.id)}
                      disabled={carregandoDetalhe}
                      className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="Ver detalhes"
                    >
                      <i className="fas fa-eye"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {detalhe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 no-print">
          <div className="glass-card rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 md:p-8">
            <div className="flex items-center gap-3 border-b pb-4 mb-4">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
                <i className="fas fa-clipboard-list text-xl"></i>
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Checklist #{detalhe.id}</h3>
                <p className="text-sm text-slate-500">
                  {detalhe.checklist_template?.name} · {LABEL_STATUS[detalhe.status] || detalhe.status}
                </p>
              </div>
            </div>
            {detalhe.observations && (
              <p className="text-sm text-slate-600 mb-4">
                <span className="font-semibold text-slate-700">Observações:</span> {detalhe.observations}
              </p>
            )}
            <ul className="space-y-2">
              {(detalhe.vehicle_checklist_responses || []).map((r) => {
                const item = (detalhe.template_snapshot || []).find((s) => s.id === r.checklist_template_item_id);
                return (
                  <li key={r.id} className="border border-slate-100 rounded-xl p-4 bg-slate-50/50 text-sm">
                    <p className="font-medium text-slate-800">{item?.label || `Item #${r.checklist_template_item_id}`}</p>
                    <p className="text-slate-600 mt-1">
                      {r.value_ok != null && (r.value_ok ? 'OK' : 'Não OK')}
                      {r.value_numeric != null && ` · ${r.value_numeric}`}
                      {r.value_text && ` · ${r.value_text}`}
                      {r.value_date && ` · ${new Date(r.value_date).toLocaleDateString('pt-BR')}`}
                    </p>
                  </li>
                );
              })}
            </ul>
            <button type="button" onClick={() => setDetalhe(null)}
              className="mt-6 w-full py-3 rounded-xl font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
