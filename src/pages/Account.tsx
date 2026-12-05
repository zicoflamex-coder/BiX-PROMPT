import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { AuthDisabled } from '../components/AuthShell';
import { Field, FormMessage } from '../components/Field';
import { GlassButton, GlassCard } from '../components/ui/Glass';
import type { Profile } from '../data/types';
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

  if (!auth.enabled) return <AuthDisabled />;
  if (auth.loading) return <p className="text-center text-muted">{t.loading}</p>;
  if (!auth.user) return <Navigate to="/login" replace />;

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-3xl font-bold">{t.accountTitle}</h1>
      <GlassCard className="space-y-5 p-6">
        <p className="text-sm text-muted" dir="ltr">{auth.user.email}</p>
        {auth.profile ? (
          <>
            <ProfileForm key={auth.profile.id} profile={auth.profile} />
            <Link to={`/u/${auth.profile.username}`} className="block text-sm text-accent2">{t.publicProfile}</Link>
          </>
        ) : (
          <p className="text-muted">{t.loading}</p>
        )}
        <GlassButton className="w-full" onClick={() => void auth.signOut()}>{t.logout}</GlassButton>
      </GlassCard>
    </div>
  );
}
