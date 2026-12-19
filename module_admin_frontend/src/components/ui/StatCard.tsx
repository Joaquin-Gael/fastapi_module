import { cn } from '../../lib/utils';

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  hint?: React.ReactNode;
  tone?: 'accent' | 'secondary' | 'tertiary' | 'fastapi';
}

const toneTile: Record<NonNullable<StatCardProps['tone']>, string> = {
  accent: 'bg-accent/10 text-accent border-accent/30',
  secondary: 'bg-secondary/10 text-secondary border-secondary/30',
  tertiary: 'bg-tertiary/10 text-tertiary border-tertiary/30',
  fastapi: 'bg-fastapi/10 text-fastapi border-fastapi/30',
};

export function StatCard({ label, value, icon, hint, tone = 'accent' }: StatCardProps) {
  return (
    <div className="theme-surface rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">{label}</p>
        {icon ? (
          <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg border', toneTile[tone])}>
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-text">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}
