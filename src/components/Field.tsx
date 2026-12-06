import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { GlassInput, GlassSelect, GlassTextarea } from './ui/Glass';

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

const danger = { color: 'var(--danger)' };

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  counter?: string;
}

export function TextAreaField({ id, label, error, hint, counter, ...area }: TextAreaFieldProps) {
  const describedBy = [error ? `${id}-err` : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-medium">{label}</label>
        {counter && <span className="text-sm text-muted" dir="ltr">{counter}</span>}
      </div>
      <GlassTextarea id={id} aria-invalid={!!error} aria-describedby={describedBy} {...area} />
      {hint && <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="text-sm" style={danger}>{error}</p>}
    </div>
  );
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}

export function SelectField({ id, label, error, children, ...select }: SelectFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-medium">{label}</label>
      <GlassSelect id={id} className="w-full" aria-invalid={!!error} {...select}>{children}</GlassSelect>
      {error && <p role="alert" className="text-sm" style={danger}>{error}</p>}
    </div>
  );
}
