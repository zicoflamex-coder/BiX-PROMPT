import { Inbox } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { EmptyState, GlassCard, GlassInput } from '../components/ui/Glass';

export default function Home() {
  const { t } = useApp();
  return (
    <div className="space-y-12">
      <section className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold leading-[1.5] sm:text-5xl sm:leading-[1.4]">{t.heroTitle}</h1>
        <p className="mt-4 text-muted">{t.heroText}</p>
        <div className="mt-8">
          <GlassInput disabled aria-label={t.searchLabel} placeholder={t.searchSoon} />
        </div>
      </section>

      <section aria-labelledby="cats">
        <h2 id="cats" className="mb-4 text-xl font-bold">{t.categories}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {t.cats.map((c) => (
            <li key={c}>
              <GlassCard className="px-4 py-5 text-center font-medium">{c}</GlassCard>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <EmptyState title={t.emptyTitle} text={t.emptyText} icon={<Inbox size={28} />} />
      </section>
    </div>
  );
}
