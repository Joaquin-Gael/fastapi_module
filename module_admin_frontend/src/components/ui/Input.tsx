import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leading?: React.ReactNode;
}

export function Input({ label, hint, error, leading, className, id, ...rest }: InputProps) {
  const inputId = id ?? rest.name;
  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={inputId} className="block text-xs font-semibold text-text-muted">
          {label}
        </label>
      ) : null}
      <div className="relative">
        {leading ? (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
            {leading}
          </span>
        ) : null}
        <input
          id={inputId}
          className={cn(
            'h-10 w-full rounded-md border border-border bg-bg px-3 text-sm text-text outline-none transition-colors',
            'placeholder:text-text-muted/50 focus:border-accent focus-visible:outline-none',
            leading && 'pl-9',
            error && 'border-secondary focus:border-secondary',
            className,
          )}
          {...rest}
        />
      </div>
      {error ? (
        <p className="text-xs text-secondary">{error}</p>
      ) : hint ? (
        <p className="text-xs text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
}

export function Select({ label, hint, className, id, children, ...rest }: SelectProps) {
  const selectId = id ?? rest.name;
  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={selectId} className="block text-xs font-semibold text-text-muted">
          {label}
        </label>
      ) : null}
      <select
        id={selectId}
        className={cn(
          'h-10 w-full rounded-md border border-border bg-bg px-2 text-sm text-text outline-none transition-colors',
          'focus:border-accent focus-visible:outline-none',
          className,
        )}
        {...rest}
      >
        {children}
      </select>
      {hint ? <p className="text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}
