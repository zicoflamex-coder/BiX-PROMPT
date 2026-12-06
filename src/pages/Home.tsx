import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import CatalogGate from '../components/CatalogGate';
import PromptCard, { gridClass } from '../components/PromptCard';
import SampleNotice from '../components/SampleNotice';
import { EmptyState, GlassButton, GlassInput } from '../components/ui/Glass';
import { sortPrompts } from '../lib/query';

function HomeBody() {
  const { t, lang } = useApp();
  const auth = useAuth();
  const { prompts, categories } = useCatalog();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const latest = useMemo(() => sortPrompts(prompts, 'newest').slice(0, 8), [prompts]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    navigate(v ? `/explore?q=${encodeURIComponent(v)}` : '/explore');
  };

  return (
    <div className="space-y-12">
      <section className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold leading-[1.5] sm:text-5xl sm:leading-[1.4]">{t.heroTitle}</h1>
        <p className="mt-4 text-muted">{t.heroText}</p>
        <form onSubmit={onSubmit} role="search" className="mt-8 flex gap-2">
          <GlassInput
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label={t.searchLabel}
            placeholder={t.searchPlaceholder}
          />
          <GlassButton type="submit" variant="primary" icon aria-label={t.searchBtn}>
            <Search size={20} />
          </GlassButton>
        </form>
      </section>

      <SampleNotice />

      <section aria-labelledby="cats">
        <h2 id="cats" className="mb-4 text-xl font-bold">{t.categories}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => (
            <li key={c.id}>
              <Link to={`/explore?cat=${c.id}`} className="glass glass-card block px-4 py-5 text-center font-medium">
                {c[lang]}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="latest">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="latest" className="text-xl font-bold">{t.latest}</h2>
          {latest.length > 0 && <Link to="/explore" className="font-medium text-accent2">{t.viewAll}</Link>}
        </div>
        {latest.length === 0 ? (
          <div className="space-y-4 text-center">
            <EmptyState title={t.catalogEmptyTitle} text={t.catalogEmptyText} />
            {auth.enabled && (
              <Link to={auth.user ? '/new' : '/login'} className="btn btn-primary glass glass-ctrl">{t.firstPost}</Link>
            )}
          </div>
        ) : (
          <ul className={gridClass(latest)}>
            {latest.map((p) => (
              <li key={p.id}><PromptCard prompt={p} /></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function Home() {
  return (
    <CatalogGate>
      <HomeBody />
    </CatalogGate>
  );
}
