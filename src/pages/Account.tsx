import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import { useEngagement } from '../app/EngagementProvider';
import { AuthDisabled } from '../components/AuthShell';
import Avatar from '../components/Avatar';
import { Field, FormMessage } from '../components/Field';
import PostGrid from '../components/PostGrid';
import { Chip, EmptyState, GlassButton, GlassCard } from '../components/ui/Glass';
import type { Profile } from '../data/types';
import { storedImageUrl } from '../lib/avatar';
import { fieldErrors, profileSchema, validate } from '../lib/validation';

function ProfileForm({ profile }: { profile: Profile }) {
  const { t } = useApp();
  const auth = useAuth();
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [website, setWebsite] = useState(profile.website ?? '');
  const [telegram, setTelegram] = useState(profile.telegram ?? '');
  const [instagram, setInstagram] = useState(profile.instagram ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaved(false);
    const v = validate(profileSchema, { displayName, username, bio, website, telegram, instagram });
    if (!v.ok) {
      setErrors(fieldErrors(v.errors, t.errors));
      return;
    }
    setErrors({});
    setBusy(true);
    const err = await auth.saveProfile(v.data);
    setBusy(false);
    if (err === 'username_taken') setErrors({ username: t.authErrors.username_taken });
    else if (err) setFormError(t.authErrors[err] ?? t.authErrors.unknown);
    else setSaved(true);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field id="displayName" label={t.displayName} value={displayName} onChange={(e) => setDisplayName(e.target.value)} error={errors.displayName} />
      <Field id="username" label={t.username} hint={t.usernameHint} dir="ltr" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} error={errors.username} />
      <Field id="bio" label={t.bio} value={bio} onChange={(e) => setBio(e.target.value)} error={errors.bio} />
      <Field id="website" label={t.website} type="url" dir="ltr" placeholder="https://" value={website} onChange={(e) => setWebsite(e.target.value)} error={errors.website} />
      <Field id="telegram" label={t.telegram} dir="ltr" autoCapitalize="none" value={telegram} onChange={(e) => setTelegram(e.target.value)} error={errors.telegram} />
      <Field id="instagram" label={t.instagram} dir="ltr" autoCapitalize="none" value={instagram} onChange={(e) => setInstagram(e.target.value)} error={errors.instagram} />
      {formError && <FormMessage kind="error">{formError}</FormMessage>}
      {saved && <FormMessage kind="success">{t.profileSaved}</FormMessage>}
      <GlassButton type="submit" variant="primary" className="w-full" disabled={busy}>{t.saveBtn}</GlassButton>
    </form>
  );
}

export default function Account() {
  const { t } = useApp();
  const auth = useAuth();
  const catalog = useCatalog();
  const eng = useEngagement();
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<'posts' | 'saved'>('posts');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');

  if (!auth.enabled) return <AuthDisabled />;
  if (auth.loading) return <p className="text-center text-muted">{t.loading}</p>;
  if (!auth.user) return <Navigate to="/login" replace />;

  const profile = auth.profile;
  const mine = catalog.prompts.filter((p) => p.userId === auth.user?.id);
  const savedPosts = catalog.prompts.filter((p) => eng.saved.has(p.id));
  const shownPosts = tab === 'posts' ? mine : savedPosts;

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="sr-only">{t.accountTitle}</h1>
      {profile ? (
        <>
          <section className="space-y-3 text-center">
            <div className="flex flex-col items-center gap-2">
              <Avatar name={profile.display_name} url={profile.avatar_path ? storedImageUrl(profile.avatar_path) : null} size={96} />
              <input
                id="avatar"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={avatarBusy}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  setAvatarBusy(true);
                  setAvatarError('');
                  void auth.changeAvatar(f).then((err) => {
                    setAvatarBusy(false);
                    if (err) setAvatarError(t.errors[err] ?? t.authErrors[err] ?? t.authErrors.unknown);
                  });
                }}
              />
              <label htmlFor="avatar" className="cursor-pointer text-sm font-medium text-accent2">
                {avatarBusy ? t.avatarBusy : t.changeAvatar}
              </label>
              {avatarError && <FormMessage kind="error">{avatarError}</FormMessage>}
            </div>
            <div>
              <p className="text-2xl font-bold">{profile.display_name}</p>
              <p className="text-muted" dir="ltr">@{profile.username}</p>
            </div>
            {profile.bio && <p className="whitespace-pre-wrap leading-8">{profile.bio}</p>}
            <p className="text-sm text-muted">
              <span className="text-xl font-bold text-main">{new Intl.NumberFormat('fa-IR').format(mine.length)}</span> {t.postsLabel}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/new" className="btn btn-primary glass glass-ctrl">{mine.length === 0 ? t.firstPost : t.newPostBtn}</Link>
              <GlassButton onClick={() => setEditing((v) => !v)} aria-expanded={editing}>{t.editProfile}</GlassButton>
              <Link to={`/u/${profile.username}`} className="btn glass glass-ctrl">{t.publicProfile}</Link>
              {auth.isAdmin && <Link to="/admin" className="btn glass glass-ctrl">{t.adminLink}</Link>}
            </div>
          </section>

          {editing && (
            <GlassCard className="space-y-5 p-6">
              <p className="text-sm text-muted" dir="ltr">{auth.user.email}</p>
              <ProfileForm key={profile.id} profile={profile} />
            </GlassCard>
          )}

          <section aria-labelledby="mine">
            <h2 id="mine" className="sr-only">{t.myPosts}</h2>
            <div className="mb-3 flex gap-2" role="group" aria-label={t.myPosts}>
              <Chip active={tab === 'posts'} onClick={() => setTab('posts')}>{t.postsOf}</Chip>
              <Chip active={tab === 'saved'} onClick={() => setTab('saved')}>{t.savedTab}</Chip>
            </div>
            {shownPosts.length === 0 ? (
              tab === 'posts' ? (
                <EmptyState title={t.noPostsTitle} text={t.noPostsText} />
              ) : (
                <EmptyState title={t.noSavedTitle} text={t.noSavedText} />
              )
            ) : (
              <PostGrid prompts={shownPosts} />
            )}
          </section>
        </>
      ) : (
        <p className="text-center text-muted">{t.loading}</p>
      )}
      <GlassButton className="w-full" onClick={() => void auth.signOut()}>{t.logout}</GlassButton>
    </div>
  );
}
