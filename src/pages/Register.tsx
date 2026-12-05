import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { AuthDisabled, AuthShell } from '../components/AuthShell';
import { Field, FormMessage } from '../components/Field';
import { GlassButton } from '../components/ui/Glass';
import { fieldErrors, signUpSchema, validate } from '../lib/validation';

export default function Register() {
  const { t } = useApp();
  const auth = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [confirmSent, setConfirmSent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!auth.enabled) return <AuthDisabled />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const v = validate(signUpSchema, { email, password, displayName, username });
    if (!v.ok) {
      setErrors(fieldErrors(v.errors, t.errors));
      return;
    }
    setErrors({});
    setBusy(true);
    const r = await auth.signUp(v.data.email, v.data.password, v.data.username, v.data.displayName);
    setBusy(false);
    if (r.error === 'username_taken') setErrors({ username: t.authErrors.username_taken });
    else if (r.error) setFormError(t.authErrors[r.error] ?? t.authErrors.unknown);
    else if (r.needsConfirm) setConfirmSent(true);
    else navigate('/account');
  };

  if (confirmSent) {
    return (
      <AuthShell title={t.registerTitle}>
        <FormMessage kind="success">{t.confirmSent}</FormMessage>
        <Link to="/login" className="text-accent2">{t.backToLogin}</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t.registerTitle}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field id="displayName" label={t.displayName} autoComplete="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} error={errors.displayName} />
        <Field id="username" label={t.username} hint={t.usernameHint} dir="ltr" autoCapitalize="none" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} error={errors.username} />
        <Field id="email" label={t.email} type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <Field id="password" label={t.password} type="password" dir="ltr" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        {formError && <FormMessage kind="error">{formError}</FormMessage>}
        <GlassButton type="submit" variant="primary" className="w-full" disabled={busy}>{t.registerBtn}</GlassButton>
      </form>
      <Link to="/login" className="text-sm text-accent2">{t.haveAccount}</Link>
    </AuthShell>
  );
}
