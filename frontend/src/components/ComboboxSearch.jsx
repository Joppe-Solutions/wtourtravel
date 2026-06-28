import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const LISTBOX_GAP = 4;
const LISTBOX_MAX_HEIGHT = 260;

export default function ComboboxSearch({
  label,
  value,
  options = [],
  onChange,
  placeholder = 'Selecione...',
  emptyMessage = 'Nenhum resultado encontrado.',
  helperText,
  error,
  required = false,
  disabled = false,
  clearable = true,
  inputClassName = '',
}) {
  const componentId = useId();
  const wrapperRef = useRef(null);
  const inputWrapperRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState(null);

  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  const displayedValue = open ? query : (selectedOption?.label ?? '');

  const filteredOptions = useMemo(() => {
    if (!open) return options;
    const term = query.trim().toLowerCase();
    if (!term) return options;
    return options.filter(
      (option) => option.label.toLowerCase().includes(term)
        || option.description?.toLowerCase().includes(term)
        || option.value.toLowerCase().includes(term),
    );
  }, [open, options, query]);

  const updatePosition = useCallback(() => {
    const element = inputWrapperRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom - LISTBOX_GAP;
    const spaceAbove = rect.top - LISTBOX_GAP;
    const preferBottom = spaceBelow >= LISTBOX_MAX_HEIGHT || spaceBelow >= spaceAbove;
    const placement = preferBottom ? 'bottom' : 'top';
    const maxHeight = Math.max(160, Math.min(LISTBOX_MAX_HEIGHT, placement === 'bottom' ? spaceBelow : spaceAbove));

    setPosition({
      top: placement === 'bottom' ? rect.bottom + LISTBOX_GAP : rect.top - LISTBOX_GAP,
      left: rect.left,
      width: rect.width,
      placement,
      maxHeight,
    });
  }, []);

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open, updatePosition, filteredOptions.length]);

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(event) {
      const target = event.target;
      if (wrapperRef.current?.contains(target) || listRef.current?.contains(target)) return;
      setOpen(false);
      setQuery('');
    }

    function handleReposition() { updatePosition(); }

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (open) setActiveIndex(filteredOptions.findIndex((option) => option.value === value));
  }, [filteredOptions, open, value]);

  function openDropdown() {
    if (disabled) return;
    setOpen(true);
    setQuery('');
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function closeDropdown() {
    setOpen(false);
    setQuery('');
  }

  function selectOption(option) {
    if (option.disabled) return;
    onChange(option.value);
    closeDropdown();
  }

  function clearSelection() {
    onChange('');
    setQuery('');
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) { openDropdown(); return; }
      setActiveIndex((current) => Math.min(filteredOptions.length - 1, current + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((current) => Math.max(0, current - 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = filteredOptions[activeIndex];
      if (target) selectOption(target);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeDropdown();
    }
  }

  const listboxStyle = position ? {
    position: 'fixed',
    top: position.placement === 'bottom' ? position.top : undefined,
    bottom: position.placement === 'top' ? window.innerHeight - position.top : undefined,
    left: position.left,
    width: position.width,
    maxHeight: position.maxHeight,
  } : undefined;

  const listbox = open && position ? createPortal(
    <ul
      id={`${componentId}-listbox`}
      ref={listRef}
      role="listbox"
      className="places-autocomplete-dropdown"
      style={listboxStyle}
    >
      {filteredOptions.length === 0 ? (
        <li className="px-4 py-3 text-sm text-slate-400">{emptyMessage}</li>
      ) : filteredOptions.map((option, index) => {
        const isSelected = option.value === value;
        const isActive = index === activeIndex;
        return (
          <li key={option.value} role="option" aria-selected={isSelected}>
            <button
              type="button"
              className={`places-autocomplete-item ${isActive ? 'is-active' : ''} ${isSelected ? 'bg-indigo-50' : ''}`}
              onMouseDown={(e) => { e.preventDefault(); selectOption(option); }}
              onMouseEnter={() => setActiveIndex(index)}
            >
              <span className="places-autocomplete-main">{option.label}</span>
              {option.description && (
                <span className="places-autocomplete-secondary">{option.description}</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>,
    document.body,
  ) : null;

  return (
    <div ref={wrapperRef}>
      {label && (
        <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor={componentId}>
          {label}{required && <span className="text-rose-500"> *</span>}
        </label>
      )}
      <div ref={inputWrapperRef} className="relative flex items-stretch">
        <input
          id={componentId}
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${componentId}-listbox`}
          autoComplete="off"
          placeholder={placeholder}
          value={displayedValue}
          disabled={disabled}
          onChange={(event) => {
            if (!open) setOpen(true);
            setQuery(event.target.value);
          }}
          onFocus={() => { if (!open) openDropdown(); }}
          onKeyDown={handleKeyDown}
          className={`${inputClassName} pr-16`}
        />
        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {clearable && selectedOption && !disabled && (
            <button
              type="button"
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded"
              onClick={clearSelection}
              aria-label="Limpar seleção"
            >
              <i className="fas fa-times text-xs"></i>
            </button>
          )}
          <button
            type="button"
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded"
            onClick={() => (open ? closeDropdown() : openDropdown())}
            aria-label="Abrir lista"
            tabIndex={-1}
          >
            <i className={`fas fa-chevron-down text-xs transition-transform ${open ? 'rotate-180' : ''}`}></i>
          </button>
        </div>
      </div>
      {error ? (
        <p className="text-xs text-rose-600 mt-1">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-400 mt-1">{helperText}</p>
      ) : null}
      {listbox}
    </div>
  );
}
