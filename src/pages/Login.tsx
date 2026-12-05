import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { AuthDisabled, AuthShell } from '../components/AuthShell';
import { Field, FormMessage } from '../components/Field';
import { GlassButton } from '../components/ui/Glass';
import { fieldErrors, signInSchema, validate } from '../lib/validation';

export default function Login() {
  const { t } = useApp();
  const auth = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!auth.enabled) return <AuthDisabled />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const v = validate(signInSchema, { email, password });
    if (!v.ok) {
      setErrors(fieldErrors(v.errors, t.errors));
      return;
    }
    setErrors({});
    setBusy(true);
    const err = await auth.signIn(v.data.email, v.data.password);
    setBusy(false);
    if (err) setFormError(t.authErrors[err] ?? t.authErrors.unknown);
    else navigate('/account');
  };

  return (
    <AuthShell title={t.loginTitle}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field id="email" label={t.email} type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <Field id="password" label={t.password} type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        {formError && <FormMessage kind="error">{formError}</FormMessage>}
        <GlassButton type="submit" variant="primary" className="w-full" disabled={busy}>{t.loginBtn}</GlassButton>
      </form>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Link to="/forgot" className="text-accent2">{t.forgotLink}</Link>
        <Link to="/register" className="text-accent2">{t.noAccount}</Link>
      </div>
    </AuthShell>
  );
}
