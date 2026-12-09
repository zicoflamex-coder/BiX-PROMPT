import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import { useEngagement } from '../app/EngagementProvider';
import { AuthDisabled } from '../components/AuthShell';
import { Field, FormMessage } from '../components/Field';
import { ShareButton } from '../components/Actions';
import ProfileView from '../components/ProfileView';
import { GlassButton, GlassCard } from '../components/ui/Glass';
import type { Profile } from '../data/types';
import { storedImageUrl } from '../lib/avatar';
import { siteUrl } from '../lib/supabase';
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
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const uid = auth.user?.id;
  const { refreshProfile } = auth;

  // Counters (followers…) change while the user is elsewhere, so re-read the profile when this page opens.
  useEffect(() => {
    if (uid) void refreshProfile();
  }, [uid]);

  if (!auth.enabled) return <AuthDisabled />;
  if (auth.loading) return <p className="text-center text-muted">{t.loading}</p>;
  if (!auth.user) return <Navigate to="/login" replace />;
  const profile = auth.profile;
  if (!profile) return <p className="text-center text-muted">{t.loading}</p>;

  const mine = catalog.prompts.filter((p) => p.userId === uid);
  const savedPosts = catalog.prompts.filter((p) => eng.saved.has(p.id));

  const avatarControl = (
    <>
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
      <label
        htmlFor="avatar"
        aria-label={t.cameraLabel}
        aria-busy={avatarBusy}
        className={`btn-primary grid size-9 cursor-pointer place-items-center rounded-full text-white ${avatarBusy ? 'opacity-60' : ''}`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
      </label>
    </>
  );

  return (
    <ProfileView
      profile={profile}
      avatarUrl={profile.avatar_path ? storedImageUrl(profile.avatar_path) : null}
      postsCount={mine.length}
      avatarControl={avatarControl}
      actions={
        <>
          <GlassButton onClick={() => setEditing((v) => !v)} aria-expanded={editing}>{t.editProfile}</GlassButton>
          <Link to="/new" className="btn btn-primary glass glass-ctrl">{mine.length === 0 ? t.firstPost : t.newPostBtn}</Link>
          <ShareButton title={profile.display_name} url={`${siteUrl()}#/u/${profile.username}`} iconOnly />
        </>
      }
      extra={
        <>
          {avatarBusy && <p className="text-center text-sm text-muted" role="status">{t.avatarBusy}</p>}
          {avatarError && <div className="text-center"><FormMessage kind="error">{avatarError}</FormMessage></div>}
          <div className="flex flex-wrap justify-center gap-4 text-sm">
            <Link to={`/u/${profile.username}`} className="text-accent2">{t.openMyPublic}</Link>
            {auth.isAdmin && <Link to="/admin" className="text-accent2">{t.adminLink}</Link>}
          </div>
          {editing && (
            <GlassCard className="space-y-5 p-6">
              <h2 className="sr-only">{t.editProfile}</h2>
              <p className="text-sm text-muted" dir="ltr">{auth.user.email}</p>
              <ProfileForm key={profile.id} profile={profile} />
            </GlassCard>
          )}
        </>
      }
      tabs={[
        { id: 'posts', label: t.postsOf, prompts: mine, emptyTitle: t.noPostsTitle, emptyText: t.noPostsText },
        { id: 'saved', label: t.savedTab, prompts: savedPosts, emptyTitle: t.noSavedTitle, emptyText: t.noSavedText },
      ]}
      footer={<GlassButton className="w-full" onClick={() => void auth.signOut()}>{t.logout}</GlassButton>}
    />
  );
}
