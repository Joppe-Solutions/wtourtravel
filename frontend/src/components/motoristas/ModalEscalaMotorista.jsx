import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buscarDisponibilidadesMotorista,
  excluirDisponibilidadeMotorista,
  listarTurnosMotorista,
  salvarDisponibilidadeMotorista,
} from '../../api';

const INPUT = 'w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm input-focus transition-all';

function toDateOnly(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(12, 0, 0, 0);
  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function formatWeekday(date) {
  return date.toLocaleDateString('pt-BR', { weekday: 'long' });
}

function formatDayShort(date) {
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function isPastDay(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const check = new Date(date);
  check.setHours(0, 0, 0, 0);
  return check < today;
}

export default function ModalEscalaMotorista({ aberto, motorista, onFechar }) {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [entries, setEntries] = useState([]);
  const [turnos, setTurnos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [editandoDia, setEditandoDia] = useState(null);
  const [formDia, setFormDia] = useState({ turno: 't06_18', observacao: '' });
  const [salvando, setSalvando] = useState(false);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const weekRangeLabel = useMemo(() => {
    const end = addDays(weekStart, 6);
    const fmt = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    return `${fmt(weekStart)} — ${fmt(end)}`;
  }, [weekStart]);

  const from = toDateOnly(weekStart);
  const to = toDateOnly(addDays(weekStart, 6));

  const entryByDate = useMemo(() => {
    const map = {};
    entries.forEach((e) => { map[e.data] = e; });
    return map;
  }, [entries]);

  const carregar = useCallback(async () => {
    if (!motorista?.id) return;
    setLoading(true);
    setErro('');
    try {
      const lista = await buscarDisponibilidadesMotorista(motorista.id, { from, to });
      setEntries(lista);
    } catch (e) {
      setErro(e.message || 'Erro ao carregar escala');
    } finally {
      setLoading(false);
    }
  }, [from, to, motorista?.id]);

  useEffect(() => {
    if (!aberto) return;
    listarTurnosMotorista()
      .then(setTurnos)
      .catch(() => setTurnos([
        { code: 't03_15', label: '03h às 15h' },
        { code: 't06_18', label: '06h às 18h' },
        { code: 't14_02', label: '14h às 02h' },
        { code: 't17_05', label: '17h às 05h' },
      ]));
  }, [aberto]);

  useEffect(() => {
    if (aberto && motorista?.id) {
      carregar();
    } else {
      setEditandoDia(null);
      setErro('');
    }
  }, [aberto, motorista?.id, carregar]);

  if (!aberto || !motorista) return null;

  const abrirEdicao = (date) => {
    const data = toDateOnly(date);
    const existing = entryByDate[data];
    setEditandoDia(data);
    setFormDia({
      turno: existing?.turno || 't06_18',
      observacao: existing?.observacao || '',
    });
  };

  const handleSalvarDia = async () => {
    if (!editandoDia) return;
    setSalvando(true);
    setErro('');
    try {
      const salvo = await salvarDisponibilidadeMotorista(motorista.id, {
        data: editandoDia,
        turno: formDia.turno,
        observacao: formDia.observacao.trim() || undefined,
      });
      setEntries((prev) => {
        const next = prev.filter((e) => e.data !== salvo.data);
        return [...next, salvo].sort((a, b) => a.data.localeCompare(b.data));
      });
      setEditandoDia(null);
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  };

  const handleRemoverDia = async () => {
    if (!editandoDia) return;
    setSalvando(true);
    setErro('');
    try {
      await excluirDisponibilidadeMotorista(motorista.id, editandoDia);
      setEntries((prev) => prev.filter((e) => e.data !== editandoDia));
      setEditandoDia(null);
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  };

  const diasMarcados = entries.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-1">Escala de trabalho</p>
              <h3 className="text-xl font-bold text-slate-800">{motorista.nome}</h3>
              <p className="text-sm text-slate-500 mt-1">
                Declarada pelo motorista no app ou ajustada pela central.
                {diasMarcados > 0 && (
                  <span className="text-emerald-600 font-medium"> {diasMarcados} dia{diasMarcados !== 1 ? 's' : ''} nesta semana.</span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onFechar}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Fechar"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {erro && (
            <div className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-4 py-3">
              {erro}
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setWeekStart((w) => addDays(w, -7))}
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              ← Semana anterior
            </button>
            <span className="text-sm font-semibold text-slate-700">{weekRangeLabel}</span>
            <button
              type="button"
              onClick={() => setWeekStart((w) => addDays(w, 7))}
              className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              Próxima semana →
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500 text-center py-8">Carregando escala...</p>
          ) : (
            <div className="space-y-2">
              {weekDays.map((day) => {
                const data = toDateOnly(day);
                const entry = entryByDate[data];
                const past = isPastDay(day);
                const isEditing = editandoDia === data;

                return (
                  <div
                    key={data}
                    className={`rounded-xl border transition-colors ${
                      entry
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : 'border-slate-200 bg-slate-50/50'
                    } ${past ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase text-slate-400">{formatWeekday(day)}</p>
                        <p className="font-medium text-slate-800">{formatDayShort(day)}</p>
                        {entry ? (
                          <>
                            <p className="text-sm text-emerald-700 font-semibold mt-1">{entry.turnoLabel}</p>
                            {entry.observacao && (
                              <p className="text-sm text-slate-600 mt-0.5 italic">"{entry.observacao}"</p>
                            )}
                          </>
                        ) : (
                          <p className="text-sm text-slate-400 mt-1">Sem disponibilidade declarada</p>
                        )}
                      </div>
                      {!past && (
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditandoDia(null) : abrirEdicao(day))}
                          className="shrink-0 px-3 py-1.5 text-sm rounded-lg border border-indigo-200 text-indigo-600 hover:bg-indigo-50 font-medium"
                        >
                          {isEditing ? 'Fechar' : entry ? 'Editar' : 'Marcar'}
                        </button>
                      )}
                    </div>

                    {isEditing && (
                      <div className="px-4 pb-4 pt-0 border-t border-slate-100/80 space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Turno</label>
                          <select
                            value={formDia.turno}
                            onChange={(e) => setFormDia((f) => ({ ...f, turno: e.target.value }))}
                            className={INPUT}
                          >
                            {turnos.map((t) => (
                              <option key={t.code} value={t.code}>{t.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Observação (opcional)</label>
                          <textarea
                            rows={2}
                            value={formDia.observacao}
                            onChange={(e) => setFormDia((f) => ({ ...f, observacao: e.target.value }))}
                            placeholder="Ex.: disponível após 8h"
                            className={`${INPUT} resize-none`}
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleSalvarDia}
                            disabled={salvando}
                            className="gradient-btn text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-60"
                          >
                            {salvando ? 'Salvando...' : 'Salvar'}
                          </button>
                          {entry && (
                            <button
                              type="button"
                              onClick={handleRemoverDia}
                              disabled={salvando}
                              className="px-4 py-2 rounded-lg text-sm font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 disabled:opacity-60"
                            >
                              Remover
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 border-t bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onFechar}
            className="px-6 py-2.5 rounded-xl bg-slate-200 text-slate-700 font-semibold hover:bg-slate-300 transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
