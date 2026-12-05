import type { InputHTMLAttributes } from 'react';
import { GlassInput } from './ui/Glass';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}

export function Field({ id, label, error, hint, ...input }: FieldProps) {
  const describedBy = [error ? `${id}-err` : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-medium">{label}</label>
      <GlassInput id={id} aria-invalid={!!error} aria-describedby={describedBy} {...input} />
      {hint && <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-err`} role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>
      )}
    </div>
  );
}

export function FormMessage({ kind, children }: { kind: 'error' | 'success'; children: string }) {
  return (
    <p role={kind === 'error' ? 'alert' : 'status'} className="text-sm leading-7" style={{ color: kind === 'error' ? 'var(--danger)' : 'var(--accent-2)' }}>
      {children}
    </p>
  );
}
