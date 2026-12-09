import { useState, type ReactNode } from 'react';
import { useApp } from '../app/AppProvider';
import type { Profile, Prompt } from '../data/types';
import { formatCount, formatDate } from '../lib/format';
import Avatar from './Avatar';
import PostGrid from './PostGrid';
import { EmptyState } from './ui/Glass';

export interface ProfileTab {
  id: string;
  label: string;
  prompts: Prompt[];
  emptyTitle: string;
  emptyText: string;
}

interface Props {
  profile: Profile;
  avatarUrl: string | null;
  postsCount: number;
  /** Buttons under the statistics (follow / edit / share …). */
  actions?: ReactNode;
  /** Small control pinned to the picture's corner (e.g. the camera button). */
  avatarControl?: ReactNode;
  /** Extra blocks between the buttons and the tabs (e.g. the edit form). */
  extra?: ReactNode;
  tabs: ProfileTab[];
  footer?: ReactNode;
}

// Links come from user input: only http(s) websites and plain handles are ever rendered as links.
const safeUrl = (u?: string | null): string | null => (u && /^https?:\/\//i.test(u) ? u : null);
const safeHandle = (h?: string | null): string | null => (h && /^[A-Za-z0-9_.]{1,32}$/.test(h) ? h : null);

/** Instagram / Digi-AI style profile: round picture, name, three counters, actions, tabs and a post grid. */
export default function ProfileView({ profile, avatarUrl, postsCount, actions, avatarControl, extra, tabs, footer }: Props) {
  const { t, lang } = useApp();
  const [active, setActive] = useState(tabs[0]?.id ?? '');
  const tab = tabs.find((x) => x.id === active) ?? tabs[0];

  const website = safeUrl(profile.website);
  const telegram = safeHandle(profile.telegram);
  const instagram = safeHandle(profile.instagram);
  const linkClass = 'glass glass-ctrl inline-flex min-h-9 items-center px-4 text-sm';

  const stats: Array<[string, number]> = [
    [t.postsLabel, postsCount],
    [t.followersLabel, profile.follower_count ?? 0],
    [t.followingLabel, profile.following_count ?? 0],
  ];

  return (
    <div className="mx-auto max-w-md space-y-6">
      <section className="space-y-4 text-center">
        <div className="relative mx-auto w-fit">
          <div className="rounded-full p-[3px]" style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-2))' }}>
            <div className="rounded-full p-1" style={{ background: 'var(--solid)' }}>
              <Avatar name={profile.display_name} url={avatarUrl} size={104} />
            </div>
          </div>
          {avatarControl && <div className="absolute bottom-0 end-0">{avatarControl}</div>}
        </div>

        <div>
          <h1 className="text-2xl font-bold">{profile.display_name}</h1>
          <p className="text-muted" dir="ltr">@{profile.username}</p>
        </div>

        {profile.bio && <p className="whitespace-pre-wrap leading-8">{profile.bio}</p>}

        {(website || telegram || instagram) && (
          <ul className="flex flex-wrap justify-center gap-2">
            {website && <li><a className={linkClass} href={website} target="_blank" rel="noopener noreferrer">{t.website}</a></li>}
            {telegram && <li><a className={linkClass} href={`https://t.me/${telegram}`} target="_blank" rel="noopener noreferrer">{t.telegram}</a></li>}
            {instagram && <li><a className={linkClass} href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer">{t.instagram}</a></li>}
          </ul>
        )}

        <dl className="glass glass-card grid grid-cols-3 py-3">
          {stats.map(([label, n], i) => (
            <div
              key={label}
              className={`flex flex-col-reverse items-center gap-0.5 ${i > 0 ? 'border-s' : ''}`}
              style={{ borderColor: 'var(--glass-border)' }}
            >
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-xl font-bold">{formatCount(n, lang)}</dd>
            </div>
          ))}
        </dl>

        {actions && <div className="flex flex-wrap items-center justify-center gap-2">{actions}</div>}
        <p className="text-xs text-muted">{t.memberSinceShort}: {formatDate(profile.created_at.slice(0, 10), lang)}</p>
      </section>

      {extra}

      {tab && (
        <section aria-label={tab.label} className="space-y-3">
          {tabs.length > 1 ? (
            <div role="tablist" className="glass glass-ctrl flex p-1">
              {tabs.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="tab"
                  aria-selected={x.id === tab.id}
                  onClick={() => setActive(x.id)}
                  className={`min-h-10 flex-1 rounded-full text-sm font-medium ${x.id === tab.id ? 'btn-primary' : 'text-main'}`}
                >
                  {x.label}
                </button>
              ))}
            </div>
          ) : (
            <h2 className="text-lg font-bold">{tab.label}</h2>
          )}
          {tab.prompts.length === 0 ? <EmptyState title={tab.emptyTitle} text={tab.emptyText} /> : <PostGrid prompts={tab.prompts} />}
        </section>
      )}

      {footer}
    </div>
  );
}
