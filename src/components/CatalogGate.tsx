import type { ReactNode } from 'react';
import { CloudOff } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useCatalog } from '../app/CatalogProvider';
import { EmptyState, GlassButton } from './ui/Glass';

/** Renders its children once the catalog is ready; otherwise a loading or retry state. */
export default function CatalogGate({ children }: { children: ReactNode }) {
  const { t } = useApp();
  const { status, retry, error } = useCatalog();
  if (status === 'loading') return <p className="py-16 text-center text-muted">{t.loading}</p>;
  if (status === 'error') {
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <EmptyState title={t.loadFailed} text={t.noResultsText} icon={<CloudOff size={28} />} />
        <GlassButton onClick={() => void retry()}>{t.retry}</GlassButton>
        {error && <p className="break-words text-xs text-muted" dir="ltr">{error}</p>}
      </div>
    );
  }
  return <>{children}</>;
}
