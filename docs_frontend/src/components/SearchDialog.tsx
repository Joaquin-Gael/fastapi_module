import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import { FlexSearch } from '../lib/flexsearch-index';

interface SearchDialogProps {
  isOpen: boolean;
  onClose: () => void;
  index: FlexSearch | null;
}

interface SearchItem {
  title: string;
  path: string;
  snippet: string;
}

export function SearchDialog({ isOpen, onClose, index }: SearchDialogProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchItem[]>([]);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults([]);
      setActive(-1);
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setQuery(e.target.value);
      setActive(-1);
      if (!index) return;
      setResults(index.search(e.target.value));
    },
    [index],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((prev) => Math.min(prev + 1, results.length - 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((prev) => Math.max(prev - 1, -1));
        return;
      }
      if (e.key === 'Enter' && active >= 0) {
        e.preventDefault();
        onClose();
      }
    },
    [active, results.length, onClose],
  );

  const handleSelect = useCallback(() => {
    setQuery('');
    setResults([]);
    setActive(-1);
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="z-50 w-full max-w-2xl bg-card border border-border rounded-sm shadow-xl m-4 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-border flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            placeholder="Buscar documentación…"
            className="flex-1 bg-bg border border-border text-text rounded-sm px-3 py-2 text-sm focus:border-accent focus:outline-none transition"
            onChange={handleChange}
            onKeyDown={handleKeyDown}
          />
          <button
            onClick={onClose}
            className="p-1 rounded-sm text-text-muted hover:text-accent transition"
            aria-label="Cerrar"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="p-4 overflow-y-auto max-h-[60vh]">
          {results.length === 0 ? (
            <p className="text-text-muted text-sm">
              {query ? 'No se encontraron resultados' : 'Escribe para buscar'}
            </p>
          ) : (
            <ul className="space-y-1">
              {results.map((item, i) => (
                <li key={item.path}>
                  <button
                    onClick={() => handleSelect()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSelect();
                      }
                      if (e.key === 'Escape') onClose();
                    }}
                    role="option"
                    aria-selected={active === i}
                    className={`w-full flex flex-col gap-1 px-3 py-2.5 rounded-sm text-sm transition ${active === i ? 'bg-accent text-on-accent' : 'text-text hover:bg-card/50'}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{item.title}</span>
                      <span className="text-xs text-text-muted">{item.path}</span>
                    </div>
                    <p className="text-text-muted text-[12px] leading-snug">
                      {item.snippet}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
