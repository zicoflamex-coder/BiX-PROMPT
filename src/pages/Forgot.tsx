import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { AuthDisabled, AuthShell } from '../components/AuthShell';
import { Field, FormMessage } from '../components/Field';
import { GlassButton } from '../components/ui/Glass';
import { fieldErrors, resetRequestSchema, validate } from '../lib/validation';

export default function Forgot() {
  const { t } = useApp();
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!auth.enabled) return <AuthDisabled />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const v = validate(resetRequestSchema, { email });
    if (!v.ok) {
      setErrors(fieldErrors(v.errors, t.errors));
      return;
    }
    setErrors({});
    setBusy(true);
    const err = await auth.sendReset(v.data.email);
    setBusy(false);
    if (err) setFormError(t.authErrors[err] ?? t.authErrors.unknown);
    else setSent(true);
  };

  return (
    <AuthShell title={t.forgotTitle}>
      {sent ? (
        <FormMessage kind="success">{t.resetSent}</FormMessage>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Field id="email" label={t.email} type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
          {formError && <FormMessage kind="error">{formError}</FormMessage>}
          <GlassButton type="submit" variant="primary" className="w-full" disabled={busy}>{t.sendResetBtn}</GlassButton>
        </form>
      )}
      <Link to="/login" className="text-sm text-accent2">{t.backToLogin}</Link>
    </AuthShell>
  );
}
