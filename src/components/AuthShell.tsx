import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { useApp } from '../app/AppProvider';
import { EmptyState, GlassCard } from './ui/Glass';

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-3xl font-bold">{title}</h1>
      <GlassCard className="space-y-5 p-6">{children}</GlassCard>
    </div>
  );
}

/** Shown on every account page while the site has no Supabase project connected. */
export function AuthDisabled() {
  const { t } = useApp();
  return (
    <div className="mx-auto max-w-lg space-y-4 text-center">
      <EmptyState title={t.authDisabledTitle} text={t.authDisabledText} icon={<Lock size={28} />} />
      <Link to="/" className="font-medium text-accent2">{t.goHome}</Link>
    </div>
  );
}
