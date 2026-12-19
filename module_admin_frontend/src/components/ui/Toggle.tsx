import { cn } from '../../lib/utils';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  hint?: string;
  disabled?: boolean;
  id?: string;
}

export function Toggle({ checked, onChange, label, hint, disabled, id }: ToggleProps) {
  return (
    <div className="flex items-start justify-between gap-4">
      {label || hint ? (
        <div className="min-w-0">
          {label ? (
            <label htmlFor={id} className="block text-sm font-medium text-text">
              {label}
            </label>
          ) : null}
          {hint ? <p className="mt-0.5 text-xs text-text-muted">{hint}</p> : null}
        </div>
      ) : null}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
          'focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60',
          checked ? 'border-accent bg-accent' : 'border-border bg-card-hover',
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 transform rounded-full transition-transform',
            checked ? 'translate-x-6 bg-on-accent' : 'translate-x-1 bg-text-muted',
          )}
        />
      </button>
    </div>
  );
}
