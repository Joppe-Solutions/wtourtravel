import { useEffect, useMemo, useRef, useState } from 'react';
import ComboboxSearch from '../ComboboxSearch';
import { findAirlineByIata, toAirlineComboboxOptions } from '../../data/airline-catalog';
import { guessAirportFromText, toAirportComboboxOptions } from '../../data/airport-catalog';
import { fetchFlightLookupResult, scopeFlightLookupToAirport } from '../../lib/amadeus-api';
import {
  boardingTimeToFlightDate,
  buildFlightCode,
  sanitizeFlightNumberDigits,
} from '../../lib/flight-code';
import FlightInfoCard from './FlightInfoCard';
import { INPUT } from './constants';

export default function FlightLookupPanel({
  titulo = 'Informações do voo',
  rota,
  enderecoHint = '',
  onRotaChange,
  inputClassName = INPUT,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const airportAutoFillSkippedRef = useRef(Boolean(rota.codigoAeroporto?.trim()));

  const airlineOptions = useMemo(() => toAirlineComboboxOptions(), []);
  const airportOptions = useMemo(() => toAirportComboboxOptions(), []);

  const combinedFlightCode = buildFlightCode(rota.codigoCompanhia || '', rota.numeroVooDigitos || '');
  const flightDate = boardingTimeToFlightDate(rota.horarioVoo || '');

  const displayResult = useMemo(
    () => (result ? scopeFlightLookupToAirport(result, rota.codigoAeroporto) : null),
    [result, rota.codigoAeroporto],
  );

  useEffect(() => {
    if (airportAutoFillSkippedRef.current) return;
    if (rota.codigoAeroporto?.trim() || !enderecoHint.trim()) return;
    const guessed = guessAirportFromText(enderecoHint);
    if (guessed) onRotaChange('codigoAeroporto', guessed);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rota.codigoAeroporto, enderecoHint]);

  useEffect(() => {
    if (rota.horarioVoo?.trim() || !rota.horarioEmbarque?.trim()) return;
    onRotaChange('horarioVoo', rota.horarioEmbarque);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rota.horarioEmbarque, rota.horarioVoo]);

  function resetLookup() {
    setError(null);
    setResult(null);
  }

  function patch(field, value) {
    onRotaChange(field, value);
  }

  function handleCarrierChange(value) {
    resetLookup();
    patch('codigoCompanhia', value);
    const airline = findAirlineByIata(value);
    if (airline) patch('companhiaAerea', airline.name);
  }

  function handleAirportChange(value) {
    airportAutoFillSkippedRef.current = true;
    resetLookup();
    patch('codigoAeroporto', value);
  }

  async function handleLookup() {
    resetLookup();
    const flightCode = buildFlightCode(rota.codigoCompanhia || '', rota.numeroVooDigitos || '');
    if (!flightCode) {
      setError('Selecione a companhia e informe o número do voo.');
      return;
    }
    if (!flightDate) {
      setError('Informe a data e horário do voo.');
      return;
    }

    setLoading(true);
    try {
      const mapped = await fetchFlightLookupResult({
        flightCode,
        scheduledDepartureDate: flightDate,
      });

      if (rota.codigoAeroporto?.trim()) {
        const expected = rota.codigoAeroporto.trim().toUpperCase();
        const routeCodes = mapped.route.map((code) => code.toUpperCase());
        if (!routeCodes.includes(expected)) {
          setError(`O voo encontrado (${mapped.route.join(' → ')}) não passa pelo aeroporto ${expected}.`);
          return;
        }
      }

      setResult(mapped);
      patch('companhiaAerea', rota.companhiaAerea?.trim() || mapped.airline);
      if (mapped.departureTime && !rota.horarioEmbarque?.trim()) {
        patch('horarioEmbarque', mapped.departureTime);
      }
    } catch (lookupError) {
      setError(lookupError instanceof Error ? lookupError.message : 'Falha ao consultar o voo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 pt-4 border-t border-slate-100/80">
      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-500 mb-1">{titulo}</p>
      <p className="text-[11px] text-slate-400 mb-3">
        Companhia, número e data são necessários para consultar o status na Amadeus.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Data/hora do voo</label>
          <input
            type="datetime-local"
            value={rota.horarioVoo || ''}
            onChange={(e) => { resetLookup(); patch('horarioVoo', e.target.value); }}
            className={inputClassName}
          />
        </div>

        <ComboboxSearch
          label="Companhia aérea"
          value={rota.codigoCompanhia || ''}
          options={airlineOptions}
          onChange={handleCarrierChange}
          placeholder="Buscar por nome ou sigla (LA, G3...)"
          emptyMessage="Nenhuma companhia encontrada."
          inputClassName={inputClassName}
          required
        />

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Número do voo</label>
          <input
            type="text"
            inputMode="numeric"
            value={rota.numeroVooDigitos || ''}
            onChange={(e) => {
              resetLookup();
              patch('numeroVooDigitos', sanitizeFlightNumberDigits(e.target.value));
            }}
            placeholder="3321"
            className={inputClassName}
          />
        </div>

        <ComboboxSearch
          label="Aeroporto (IATA)"
          value={rota.codigoAeroporto || ''}
          options={airportOptions}
          onChange={handleAirportChange}
          placeholder="GIG, GRU, SDU..."
          emptyMessage="Nenhum aeroporto encontrado."
          helperText="Opcional. Valida se o voo passa por este aeroporto (útil em escalas)."
          inputClassName={inputClassName}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 mt-3">
        <button
          type="button"
          onClick={() => void handleLookup()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-indigo-200 bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50 disabled:opacity-50"
        >
          <i className="fas fa-plane-departure"></i>
          {loading ? 'Consultando...' : 'Consultar voo'}
        </button>
        {combinedFlightCode ? (
          <span className="text-xs text-slate-500 font-mono">Voo {combinedFlightCode}</span>
        ) : null}
      </div>

      <FlightInfoCard
        flightCode={combinedFlightCode}
        airline={rota.companhiaAerea || findAirlineByIata(rota.codigoCompanhia || '')?.name}
        result={displayResult}
        loading={loading}
        error={error}
        missingDate={!flightDate}
      />
    </div>
  );
}
