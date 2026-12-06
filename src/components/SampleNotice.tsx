import { Info } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useCatalog } from '../app/CatalogProvider';
import { GlassCard } from './ui/Glass';

export default function SampleNotice() {
  const { t } = useApp();
  const { source } = useCatalog();
  if (source !== 'sample') return null;
  return (
    <GlassCard className="flex items-start gap-3 p-4 text-sm leading-7" role="note">
      <Info size={18} className="mt-1 shrink-0 text-accent2" aria-hidden="true" />
      <p>{t.sampleNotice}</p>
    </GlassCard>
  );
}
