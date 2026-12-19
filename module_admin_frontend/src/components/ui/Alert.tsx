import { cn } from '../../lib/utils';

export type AlertTone = 'info' | 'success' | 'error' | 'warning';

const tones: Record<AlertTone, string> = {
  info: 'border-fastapi/40 bg-fastapi/10 text-fastapi',
  success: 'border-accent/40 bg-accent/10 text-accent',
  error: 'border-secondary/40 bg-secondary/10 text-secondary',
  warning: 'border-tertiary/40 bg-tertiary/10 text-tertiary',
};

export function Alert({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: AlertTone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('rounded-md border px-3 py-2 text-sm', tones[tone], className)}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <div className={cn(title && 'mt-0.5', 'text-[13px] leading-relaxed')}>{children}</div> : null}
    </div>
  );
}
