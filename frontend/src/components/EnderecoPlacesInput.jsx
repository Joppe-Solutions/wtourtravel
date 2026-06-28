import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import AeroportoPickerModal from './AeroportoPickerModal';
import {
  createPlacesSessionToken,
  fetchPlaceDetailsAsEndereco,
  fetchPlaceSuggestions,
} from '../lib/places-api';

const DEBOUNCE_MS = 300;

export default function EnderecoPlacesInput({
  value = '',
  onChange,
  placeholder = 'Digite o endereço...',
  className = '',
  required = false,
  showAirportPicker = false,
}) {
  const listboxId = useId();
  const containerRef = useRef(null);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);
  const abortRef = useRef(null);
  const sessionTokenRef = useRef(createPlacesSessionToken());
  const onChangeRef = useRef(onChange);

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [predictions, setPredictions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [dropdownStyle, setDropdownStyle] = useState(null);
  const [modalAeroporto, setModalAeroporto] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    function fechar(e) {
      const alvo = e.target;
      if (containerRef.current?.contains(alvo)) return;
      if (dropdownRef.current?.contains(alvo)) return;
      setOpen(false);
      setActiveIndex(-1);
    }
    // click (não mousedown): evita fechar o portal antes do handler da sugestão rodar
    document.addEventListener('click', fechar);
    return () => {
      document.removeEventListener('click', fechar);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    function reposicionar() {
      atualizarPosicaoDropdown();
    }

    window.addEventListener('resize', reposicionar);
    window.addEventListener('scroll', reposicionar, true);
    return () => {
      window.removeEventListener('resize', reposicionar);
      window.removeEventListener('scroll', reposicionar, true);
    };
  }, [open, predictions.length]);

  function atualizarPosicaoDropdown() {
    if (!inputRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    setDropdownStyle({
      top: rect.bottom + 4,
      left: rect.left,
      width: rect.width,
    });
  }

  async function buscarSugestoes(texto) {
    const trimmed = texto.trim();
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    const { signal } = abortRef.current;

    if (trimmed.length < 2) {
      setPredictions([]);
      setOpen(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');

    try {
      const results = await fetchPlaceSuggestions(trimmed, sessionTokenRef.current, signal);
      if (signal.aborted) return;
      setPredictions(results);
      setOpen(results.length > 0);
      setActiveIndex(-1);
      atualizarPosicaoDropdown();
    } catch (error) {
      if (signal.aborted) return;
      setPredictions([]);
      setOpen(false);
      setLoadError(error.message || 'Falha ao buscar endereços.');
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }

  function agendarBusca(texto) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => buscarSugestoes(texto), DEBOUNCE_MS);
  }

  function handleInputChange(e) {
    const texto = e.target.value;
    onChangeRef.current({
      endereco: texto,
      cidade: '',
      estado: '',
      lat: null,
      lon: null,
    });
    setLoadError('');
    agendarBusca(texto);
  }

  async function selecionarSugestao(suggestion) {
    if (!suggestion?.placeId) return;

    const rotuloImediato = suggestion.description || suggestion.mainText || '';
    onChangeRef.current({
      endereco: rotuloImediato,
      cidade: '',
      estado: '',
      lat: null,
      lon: null,
    });

    setOpen(false);
    setPredictions([]);
    setActiveIndex(-1);
    setLoading(true);
    setLoadError('');

    try {
      const endereco = await fetchPlaceDetailsAsEndereco(
        suggestion.placeId,
        sessionTokenRef.current,
      );
      onChangeRef.current(endereco);
      sessionTokenRef.current = createPlacesSessionToken();
    } catch (error) {
      setLoadError(error.message || 'Falha ao carregar endereço.');
    } finally {
      setLoading(false);
    }
  }

  function handleSugestaoPointerDown(e, suggestion) {
    e.preventDefault();
    e.stopPropagation();
    selecionarSugestao(suggestion);
  }

  function handleKeyDown(e) {
    if (!open || predictions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % predictions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? predictions.length - 1 : i - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      selecionarSugestao(predictions[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  const dropdown = open && predictions.length > 0 && dropdownStyle
    ? createPortal(
      <ul
        ref={dropdownRef}
        id={listboxId}
        role="listbox"
        className="places-autocomplete-dropdown"
        style={dropdownStyle}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {predictions.map((item, index) => (
          <li key={item.placeId} role="option" aria-selected={index === activeIndex}>
            <button
              type="button"
              className={`places-autocomplete-item ${index === activeIndex ? 'is-active' : ''}`}
              onMouseDown={(e) => handleSugestaoPointerDown(e, item)}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <span className="places-autocomplete-main">{item.mainText}</span>
              {item.secondaryText && (
                <span className="places-autocomplete-secondary">{item.secondaryText}</span>
              )}
            </button>
          </li>
        ))}
      </ul>,
      document.body,
    )
    : null;

  return (
    <div ref={containerRef} className="places-autocomplete">
      <div className="relative flex items-stretch gap-2">
        <div className="relative flex-1 min-w-0">
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={handleInputChange}
            onFocus={() => {
              if (predictions.length > 0) {
                atualizarPosicaoDropdown();
                setOpen(true);
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            required={required}
            className={`${className} ${showAirportPicker ? 'pr-10' : ''}`}
            autoComplete="off"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
          />
          {loading && (
            <span className="places-autocomplete-spinner">
              <i className="fas fa-spinner fa-spin text-slate-400 text-sm"></i>
            </span>
          )}
        </div>
        {showAirportPicker && (
          <button
            type="button"
            title="Selecionar aeroporto"
            aria-label="Selecionar aeroporto"
            onClick={() => setModalAeroporto(true)}
            className="shrink-0 px-3 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
          >
            <i className="fas fa-plane"></i>
          </button>
        )}
      </div>
      {loadError && (
        <p className="text-xs text-rose-600 mt-1">
          <i className="fas fa-exclamation-circle mr-1"></i>{loadError}
        </p>
      )}
      {dropdown}
      {showAirportPicker && (
        <AeroportoPickerModal
          aberto={modalAeroporto}
          onClose={() => setModalAeroporto(false)}
          onSelect={(dados) => onChangeRef.current(dados)}
        />
      )}
    </div>
  );
}
