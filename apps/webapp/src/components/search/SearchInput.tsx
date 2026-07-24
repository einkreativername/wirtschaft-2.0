/**
 * SearchInput mit Auto-Complete Suggestions
 *
 * - Debounce 250ms
 * - Dropdown mit Top-10 Vorschlägen
 * - Enter / Click navigiert zu /search?q=...
 * - Material-Symbols "search" + "close"
 */
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSuggestions } from '@/lib/search';

interface SearchInputProps {
  initialQuery?: string;
  placeholder?: string;
  onSubmit?: (query: string) => void;
  className?: string;
}

export function SearchInput({
  initialQuery = '',
  placeholder = 'Suche nach Produkten, Gruppen, Regionen…',
  onSubmit,
  className = '',
}: SearchInputProps) {
  const [value, setValue] = useState(initialQuery);
  const [debouncedValue, setDebouncedValue] = useState(initialQuery);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const blurTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce 250ms
  useEffect(() => {
    const t = setTimeout(() => setDebouncedValue(value), 250);
    return () => clearTimeout(t);
  }, [value]);

  const { data: suggestionsData } = useSuggestions(debouncedValue, 10);
  const suggestions = suggestionsData?.suggestions ?? [];

  // Close on outside click
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submit = (query: string) => {
    setShowSuggestions(false);
    if (onSubmit) onSubmit(query);
    else navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = activeIdx >= 0 && suggestions[activeIdx] ? suggestions[activeIdx] : value;
      submit(q);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
          search
        </span>
        <input
          type="search"
          role="combobox"
          aria-expanded={showSuggestions && suggestions.length > 0}
          aria-autocomplete="list"
          aria-controls="search-suggestions"
          data-testid="search-input"
          className="w-full pl-10 pr-10 h-10 rounded-md border border-input bg-background text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setShowSuggestions(true);
            setActiveIdx(-1);
          }}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => {
            // Delay to allow click on suggestion
            blurTimeout.current = setTimeout(() => setShowSuggestions(false), 200);
          }}
          onKeyDown={onKeyDown}
        />
        {value && (
          <button
            type="button"
            aria-label="Eingabe löschen"
            data-testid="search-clear"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => {
              if (blurTimeout.current) clearTimeout(blurTimeout.current);
              setValue('');
              setShowSuggestions(false);
            }}
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <ul
          id="search-suggestions"
          role="listbox"
          data-testid="search-suggestions"
          className="absolute z-50 top-full left-0 right-0 mt-1 bg-popover border border-border rounded-md shadow-md max-h-60 overflow-auto"
        >
          {suggestions.map((s, idx) => (
            <li
              key={`${s}-${idx}`}
              role="option"
              aria-selected={idx === activeIdx}
              data-testid={`search-suggestion-${idx}`}
              className={`px-3 py-2 cursor-pointer text-sm flex items-center gap-2 ${
                idx === activeIdx ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50'
              }`}
              onMouseDown={(e) => {
                e.preventDefault();
                if (blurTimeout.current) clearTimeout(blurTimeout.current);
                submit(s);
              }}
              onMouseEnter={() => setActiveIdx(idx)}
            >
              <span className="material-symbols-outlined text-base text-muted-foreground">search</span>
              <span className="truncate">{s}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
