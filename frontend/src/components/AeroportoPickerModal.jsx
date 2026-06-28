import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import ComboboxSearch from './ComboboxSearch';
import { airportToEndereco, findAirportByIata, toAirportComboboxOptions } from '../data/airport-catalog';
import { INPUT } from './reservas/constants';

export default function AeroportoPickerModal({ aberto, onClose, onSelect }) {
  const options = useMemo(() => toAirportComboboxOptions(), []);

  useEffect(() => {
    if (!aberto) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [aberto]);

  if (!aberto) return null;

  function handleSelect(iata) {
    if (!iata) return;
    const airport = findAirportByIata(iata);
    if (airport) {
      onSelect(airportToEndereco(airport));
      onClose();
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="aeroporto-picker-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        aria-label="Fechar"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 p-6 z-10">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 id="aeroporto-picker-title" className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <i className="fas fa-plane text-indigo-600"></i>
              Selecionar aeroporto
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Escolha um aeroporto do catálogo para preencher o endereço automaticamente.
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg">
            <i className="fas fa-times"></i>
          </button>
        </div>

        <ComboboxSearch
          label="Aeroporto"
          value=""
          options={options}
          onChange={handleSelect}
          placeholder="Buscar por sigla, cidade ou nome (GIG, Galeão...)"
          emptyMessage="Nenhum aeroporto encontrado."
          inputClassName={INPUT}
          clearable={false}
        />

        <p className="text-xs text-slate-400 mt-4">
          Catálogo local com os principais aeroportos. Para endereços fora da lista, use a busca do Google Places no campo.
        </p>
      </div>
    </div>,
    document.body,
  );
}
