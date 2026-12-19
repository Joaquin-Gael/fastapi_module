import { cn } from '../../lib/utils';

/** Marca del panel: `fastapi` (teal) + `-module` (acento) + subtítulo Admin. */
export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent/30 bg-bg">
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path
            d="M13 2 4.5 13.2h6.1L9.8 22 19.5 9.9h-6.2L13 2Z"
            fill="var(--accent)"
          />
        </svg>
      </span>
      {!compact ? (
        <div className="min-w-0 leading-none">
          <p className="text-sm font-bold tracking-tight">
            <span className="text-fastapi">fastapi</span>
            <span className="text-accent">-module</span>
          </p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-text-muted">
            Admin
          </p>
        </div>
      ) : null}
    </div>
  );
}
