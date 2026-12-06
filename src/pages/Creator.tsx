import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import { AuthDisabled } from '../components/AuthShell';
import PostGrid from '../components/PostGrid';
import { EmptyState, GlassCard } from '../components/ui/Glass';
import type { Profile } from '../data/types';
import { formatDate } from '../lib/format';
import { supabase } from '../lib/supabase';

type State = { status: 'loading' } | { status: 'missing' } | { status: 'error' } | { status: 'ok'; profile: Profile };

// Stored values were validated twice (form and database), but links are re-checked before rendering anyway.
const safeUrl = (u: string | null): string | null => (u && /^https?:\/\//i.test(u) ? u : null);
const safeHandle = (h: string | null): string | null => (h && /^[A-Za-z0-9_.]{1,32}$/.test(h) ? h : null);

export default function Creator() {
  const { username } = useParams();
  const { t, lang } = useApp();
  const { enabled } = useAuth();
  const catalog = useCatalog();
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    if (!supabase || !username) return;
    let active = true;
    setState({ status: 'loading' });
    supabase
      .from('profiles')
      .select('*')
      .eq('username', username.toLowerCase())
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setState({ status: 'error' });
        else setState(data ? { status: 'ok', profile: data as Profile } : { status: 'missing' });
      });
    return () => {
      active = false;
    };
  }, [username]);

  if (!enabled) return <AuthDisabled />;
  if (state.status === 'loading') return <p className="text-center text-muted">{t.loading}</p>;
  if (state.status !== 'ok') {
    return (
      <div className="mx-auto max-w-lg">
        <EmptyState
          title={state.status === 'missing' ? t.creatorNotFound : t.loadFailed}
          text={state.status === 'missing' ? t.notFoundText : t.noResultsText}
          icon={<SearchX size={28} />}
        />
      </div>
    );
  }

  const p = state.profile;
  const website = safeUrl(p.website);
  const telegram = safeHandle(p.telegram);
  const instagram = safeHandle(p.instagram);
  const posts = catalog.prompts.filter((x) => x.userId === p.id);
  const linkClass = 'glass glass-ctrl inline-flex min-h-10 items-center px-4 text-sm';

  return (
    <div className="mx-auto max-w-md space-y-5">
      <GlassCard className="space-y-4 p-6">
        <div className="flex items-center gap-4">
          <span
            className="grid size-16 shrink-0 place-items-center rounded-full text-2xl font-bold text-white"
            style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-2))' }}
            aria-hidden="true"
          >
            {Array.from(p.display_name)[0]}
          </span>
          <div>
            <h1 className="text-2xl font-bold">{p.display_name}</h1>
            <p className="text-muted" dir="ltr">@{p.username}</p>
          </div>
        </div>
        {p.bio && <p className="whitespace-pre-wrap leading-8">{p.bio}</p>}
        <ul className="flex flex-wrap gap-2">
          {website && <li><a className={linkClass} href={website} target="_blank" rel="noopener noreferrer">{t.website}</a></li>}
          {telegram && <li><a className={linkClass} href={`https://t.me/${telegram}`} target="_blank" rel="noopener noreferrer">{t.telegram}</a></li>}
          {instagram && <li><a className={linkClass} href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer">{t.instagram}</a></li>}
        </ul>
        <p className="text-sm text-muted">
          {new Intl.NumberFormat('fa-IR').format(posts.length)} {t.postsLabel} · {t.memberSince}: {formatDate(p.created_at.slice(0, 10), lang)}
        </p>
      </GlassCard>
      {posts.length > 0 && (
        <section aria-labelledby="posts">
          <h2 id="posts" className="mb-3 text-xl font-bold">{t.postsOf}</h2>
          <PostGrid prompts={posts} />
        </section>
      )}
    </div>
  );
}
