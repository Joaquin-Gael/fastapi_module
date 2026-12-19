import { cn } from '../../lib/utils';

export type BadgeTone = 'accent' | 'secondary' | 'tertiary' | 'fastapi' | 'muted' | 'outline';

const tones: Record<BadgeTone, string> = {
  accent: 'border-accent/40 bg-accent/10 text-accent',
  secondary: 'border-secondary/40 bg-secondary/10 text-secondary',
  tertiary: 'border-tertiary/40 bg-tertiary/10 text-tertiary',
  fastapi: 'border-fastapi/40 bg-fastapi/10 text-fastapi',
  muted: 'border-border bg-card-hover text-text-muted',
  outline: 'border-border bg-transparent text-text',
};

export function Badge({
  tone = 'muted',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-tight',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Punto de estado con etiqueta. */
export function StatusDot({ active }: { active: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn('h-2 w-2 rounded-full', active ? 'bg-accent' : 'bg-secondary')}
        aria-hidden="true"
      />
      <span className={cn('text-xs font-medium', active ? 'text-accent' : 'text-secondary')}>
        {active ? 'Activo' : 'Inactivo'}
      </span>
    </span>
  );
}
