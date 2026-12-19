import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { GooeyInput } from './ui/gooey-input';

const pages = [
  { title: 'Overview', path: '/', keywords: 'inicio home portada' },
  {
    title: 'Instalación',
    path: '/installation',
    keywords: 'pip install dependencias setup',
  },
  {
    title: 'Primeros pasos',
    path: '/getting-started',
    keywords: 'configuración quickstart iniciar',
  },
  {
    title: 'Arquitectura',
    path: '/architecture',
    keywords: 'estructura routers módulos diseño',
  },
  {
    title: 'Contribuir',
    path: '/contributing',
    keywords: 'desarrollo tests pr contribuir',
  },
  { title: 'Changelog', path: '/changelog', keywords: 'versiones cambios releases' },
  {
    title: 'Preguntas frecuentes',
    path: '/faq',
    keywords: 'faq dudas ayuda problemas',
  },
  {
    title: 'API Playground',
    path: '/playground',
    keywords: 'fetch http cliente test api peticiones headers json xml form postman',
  },
];

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function DocsSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return [];
    return pages
      .filter((page) =>
        normalize(`${page.title} ${page.keywords}`).includes(q),
      )
      .slice(0, 5);
  }, [query]);

  const go = (path: string) => {
    navigate(path);
    setQuery('');
    setOpen(false);
  };

  return (
    <div className="relative">
      <GooeyInput
        placeholder="Buscar en la docs…"
        value={query}
        onValueChange={setQuery}
        onOpenChange={setOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results[0]) {
            go(results[0].path);
          }
          if (e.key === 'Escape') {
            setQuery('');
            setOpen(false);
          }
        }}
      />

      {open && results.length > 0 && (
        <div className="absolute right-0 top-12 z-40 w-64 overflow-hidden rounded-md border border-border bg-card shadow-lg">
          {results.map((result) => (
            <button
              key={result.path}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(result.path)}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-text transition-colors hover:bg-card-hover"
            >
              <span className="truncate">{result.title}</span>
              <span className="shrink-0 font-mono text-[10px] text-accent">
                {result.path === '/' ? '/overview' : result.path}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
