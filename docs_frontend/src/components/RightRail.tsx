import { useState } from 'react';

export function RightRail() {
  const [copied, setCopied] = useState(false);

  const copyInstall = async () => {
    await navigator.clipboard.writeText('pip install fastapi-module');
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <aside className="hidden md:block fixed top-[72px] bottom-0 right-0 w-[240px] z-10 overflow-y-auto border-l border-border bg-sidebar">
      <div className="space-y-4 p-4">
        <div className="rounded-sm border border-border bg-card p-4">
          <h3 className="mb-3 text-sm font-semibold text-text">Instalación</h3>
          <code className="block overflow-x-auto whitespace-nowrap rounded-sm border border-border bg-bg px-1.5 py-1.5 font-mono text-[10px] text-text">
            pip install fastapi-module
          </code>
          <button
            type="button"
            onClick={copyInstall}
            className="mt-2 w-full rounded-sm bg-border px-2 py-1 text-[10px] font-semibold text-text-muted transition-colors hover:bg-accent hover:text-on-accent"
            aria-label="Copiar comando de instalación"
          >
            {copied ? '✓ copiado' : 'copiar'}
          </button>
        </div>

        <div className="rounded-sm border border-border bg-card p-4">
          <h3 className="mb-3 text-sm font-semibold text-text">Recursos</h3>
          <nav className="space-y-2 text-xs">
            <a
              href="https://github.com/fastapi-module"
              target="_blank"
              rel="noopener noreferrer"
              className="block text-text-muted transition-colors hover:text-accent"
            >
              Repositorio GitHub ↗
            </a>
            <a
              href="/swagger"
              target="_blank"
              rel="noopener noreferrer"
              className="block text-text-muted transition-colors hover:text-accent"
            >
              API · Swagger UI ↗
            </a>
            <a
              href="#/faq"
              className="block text-text-muted transition-colors hover:text-accent"
            >
              Preguntas frecuentes
            </a>
          </nav>
        </div>

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-1 text-xs text-text-muted transition-colors hover:text-accent"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="18 15 12 9 6 15" />
          </svg>
          Volver arriba
        </button>
      </div>
    </aside>
  );
}
