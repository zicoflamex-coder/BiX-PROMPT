import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { AuthDisabled, AuthShell } from '../components/AuthShell';
import { Field, FormMessage } from '../components/Field';
import { GlassButton } from '../components/ui/Glass';
import { fieldErrors, newPasswordSchema, validate } from '../lib/validation';

export default function ResetPassword() {
  const { t } = useApp();
  const auth = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!auth.enabled) return <AuthDisabled />;
  if (auth.loading) return <p className="text-center text-muted">{t.loading}</p>;
  // Only reachable through the e-mailed link (recovery session) or while signed in.
  if (!auth.recovery && !auth.user) {
    return (
      <AuthShell title={t.resetTitle}>
        <FormMessage kind="error">{t.resetInvalid}</FormMessage>
        <Link to="/forgot" className="text-accent2">{t.forgotTitle}</Link>
      </AuthShell>
    );
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const v = validate(newPasswordSchema, { password });
    if (!v.ok) {
      setErrors(fieldErrors(v.errors, t.errors));
      return;
    }
    setErrors({});
    setBusy(true);
    const err = await auth.setNewPassword(v.data.password);
    setBusy(false);
    if (err) setFormError(t.authErrors[err] ?? t.authErrors.unknown);
    else navigate('/account');
  };

  return (
    <AuthShell title={t.resetTitle}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field id="password" label={t.newPassword} type="password" dir="ltr" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        {formError && <FormMessage kind="error">{formError}</FormMessage>}
        <GlassButton type="submit" variant="primary" className="w-full" disabled={busy}>{t.saveBtn}</GlassButton>
      </form>
    </AuthShell>
  );
}
