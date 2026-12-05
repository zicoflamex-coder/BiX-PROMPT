import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import PromptCard from '../components/PromptCard';
import SampleNotice from '../components/SampleNotice';
import { GlassButton, GlassInput } from '../components/ui/Glass';
import { CATEGORIES, PROMPTS } from '../data/prompts';
import { sortPrompts } from '../lib/query';

export default function Home() {
  const { t, lang } = useApp();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const latest = useMemo(() => sortPrompts(PROMPTS, 'newest').slice(0, 6), []);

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
          {CATEGORIES.map((c) => (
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
          <Link to="/explore" className="font-medium text-accent2">{t.viewAll}</Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {latest.map((p) => (
            <li key={p.id}><PromptCard prompt={p} /></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
