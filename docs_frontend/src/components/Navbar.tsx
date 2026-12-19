import { useState } from 'react';
import logoUrl from '../assets/logo.svg';
import { ThemeToggle, type Theme } from './ThemeToggle';
import { DocsSearch } from './DocsSearch';

interface NavbarProps {
  theme: Theme;
  onThemeToggle: () => void;
}

const navLinks = [
  { label: 'Guías', href: '#/getting-started' },
  { label: 'Arquitectura', href: '#/architecture' },
  { label: 'Playground', href: '#/playground' },
  { label: 'Changelog', href: '#/changelog' },
];

export function Navbar({ theme, onThemeToggle }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 h-[72px] shrink-0 border-b border-border/60 bg-sidebar/70 backdrop-blur-xl">
      <div className="flex h-full items-center justify-between gap-4 px-5">
        <a href="#/" className="flex items-center gap-3">
          <img
            src={logoUrl}
            alt="fastapi-module logo"
            className="h-11 w-11 rounded-lg ring-1 ring-accent/30"
          />
          <div className="flex flex-col leading-none">
            <span className="text-lg font-bold tracking-tight">
              <span className="text-fastapi">fastapi</span>
              <span className="text-accent">-module</span>
            </span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-text-muted">
              Documentación
            </span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-secondary/50 bg-secondary/15 px-2 py-0.5 text-[10px] font-semibold text-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
            v1.0.0
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-3 py-2 rounded-md text-sm font-medium text-text-muted hover:text-text hover:bg-card transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="hidden sm:block">
            <DocsSearch />
          </div>

          <ThemeToggle theme={theme} onToggle={onThemeToggle} />

          <a
            href="https://github.com/fastapi-module"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="p-2 rounded-md bg-card border border-border text-text-muted hover:text-accent hover:border-accent transition-colors"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.17c-3.2.7-3.88-1.37-3.88-1.37-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.78 2.73 1.27 3.4.97.11-.76.41-1.27.74-1.56-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.4-5.25 5.69.42.36.79 1.08.79 2.18v3.23c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
            </svg>
          </a>

          <button
            type="button"
            aria-label="Abrir menú"
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-md bg-card border border-border text-text-muted hover:text-accent hover:border-accent transition-colors lg:hidden"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-sidebar px-5 py-3 lg:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2 text-sm text-text-muted hover:bg-card hover:text-text"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
