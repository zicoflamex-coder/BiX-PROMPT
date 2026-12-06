import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const cx = (...a: Array<string | false | undefined>) => a.filter(Boolean).join(' ');

export function GlassPanel({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('glass glass-panel', className)} {...p} />;
}

export function GlassCard({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('glass glass-card', className)} {...p} />;
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'glass' | 'primary';
  icon?: boolean;
}
export function GlassButton({ variant = 'glass', icon, className, type = 'button', ...p }: BtnProps) {
  return (
    <button
      type={type}
      className={cx('glass glass-ctrl btn', variant === 'primary' && 'btn-primary', icon && 'btn-icon', className)}
      {...p}
    />
  );
}

export function GlassInput({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx('glass glass-ctrl w-full min-h-12 px-5 bg-transparent text-main placeholder:text-muted disabled:opacity-70', className)}
      {...p}
    />
  );
}

export function GlassSelect({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx('glass glass-ctrl min-h-11 px-4 bg-transparent text-main', className)} {...p} />;
}

export function GlassTextarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx('glass w-full rounded-[22px] bg-transparent p-4 leading-8 text-main placeholder:text-muted', className)}
      {...p}
    />
  );
}

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}
export function Chip({ active, className, ...p }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={!!active}
      className={cx('glass glass-ctrl shrink-0 min-h-10 px-4 text-sm text-main', active && 'btn-primary', className)}
      {...p}
    />
  );
}

export function EmptyState({ title, text, icon }: { title: string; text: string; icon?: ReactNode }) {
  return (
    <GlassCard className="p-8 text-center">
      {icon && <div className="mb-3 flex justify-center text-accent2">{icon}</div>}
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-1 text-muted">{text}</p>
    </GlassCard>
  );
}
