import { useState } from 'react';
import { IconCheck, IconPalette } from '@tabler/icons-react';
import { cn } from '../../lib/utils';
import { useTheme } from '../../theme/ThemeProvider';

export function ThemeSwitcher() {
  const { theme, themeDef, themes, setTheme } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 items-center gap-2 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <IconPalette size={16} />
        <span className="hidden sm:inline">{themeDef.label}</span>
        <span className="flex items-center gap-0.5">
          {themeDef.swatches.slice(2).map((color) => (
            <span
              key={color}
              className="h-2.5 w-2.5 rounded-full border border-black/20"
              style={{ backgroundColor: color }}
            />
          ))}
        </span>
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            role="menu"
            className="animate-pop-in absolute right-0 z-50 mt-2 w-64 rounded-lg border border-border bg-card p-1.5 shadow-2xl"
          >
            <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              Tema
            </p>
            {themes.map((def) => (
              <button
                key={def.id}
                type="button"
                role="menuitemradio"
                aria-checked={def.id === theme}
                onClick={() => {
                  setTheme(def.id);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors',
                  def.id === theme ? 'bg-card-hover' : 'hover:bg-card-hover',
                )}
              >
                <span className="flex overflow-hidden rounded border border-black/20">
                  {def.swatches.map((color) => (
                    <span key={color} className="h-5 w-3" style={{ backgroundColor: color }} />
                  ))}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-text">{def.label}</span>
                  <span className="block truncate text-[10px] text-text-muted">{def.description}</span>
                </span>
                {def.id === theme ? <IconCheck size={15} className="text-accent" /> : null}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
