import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import { ShareButton } from '../components/Actions';
import { AuthDisabled } from '../components/AuthShell';
import FollowButton from '../components/FollowButton';
import ProfileView from '../components/ProfileView';
import { EmptyState } from '../components/ui/Glass';
import type { Profile } from '../data/types';
import { storedImageUrl } from '../lib/avatar';
import { siteUrl, supabase } from '../lib/supabase';

type State = { status: 'loading' } | { status: 'missing' } | { status: 'error' } | { status: 'ok'; profile: Profile };

export default function Creator() {
  const { username } = useParams();
  const { t } = useApp();
  const { enabled, user } = useAuth();
  const catalog = useCatalog();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!supabase || !username) return;
    let active = true;
    const wanted = username.toLowerCase();
    // Keep showing the same profile while counters are re-read; show the loader only for a different one.
    setState((s) => (s.status === 'ok' && s.profile.username === wanted ? s : { status: 'loading' }));
    supabase
      .from('profiles')
      .select('*')
      .eq('username', wanted)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setState({ status: 'error' });
        else setState(data ? { status: 'ok', profile: data as Profile } : { status: 'missing' });
      });
    return () => {
      active = false;
    };
  }, [username, reloadKey]);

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
  const posts = catalog.prompts.filter((x) => x.userId === p.id);
  const isMe = user?.id === p.id;

  return (
    <ProfileView
      profile={p}
      avatarUrl={p.avatar_path ? storedImageUrl(p.avatar_path) : null}
      postsCount={posts.length}
      actions={
        <>
          {isMe ? (
            <Link to="/account" className="btn glass glass-ctrl">{t.editProfile}</Link>
          ) : (
            <FollowButton profileId={p.id} onChanged={() => setReloadKey((k) => k + 1)} />
          )}
          <ShareButton title={p.display_name} url={`${siteUrl()}#/u/${p.username}`} iconOnly />
        </>
      }
      tabs={[{ id: 'posts', label: t.postsOf, prompts: posts, emptyTitle: t.noPostsTitle, emptyText: '' }]}
    />
  );
}
