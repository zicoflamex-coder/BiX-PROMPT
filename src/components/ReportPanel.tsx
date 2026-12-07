import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Flag } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import { REPORT_REASONS } from '../data/reports';
import { submitReport } from '../lib/reports';
import { fieldErrors, reportSchema, validate } from '../lib/validation';
import { FormMessage, SelectField, TextAreaField } from './Field';
import { GlassButton, GlassCard } from './ui/Glass';

/** "Report this post" for signed-in users who are not the author. Hidden when no database is connected. */
export default function ReportPanel({ promptId, ownerId }: { promptId: string; ownerId?: string }) {
  const { t } = useApp();
  const auth = useAuth();
  const { source } = useCatalog();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (!auth.enabled || source !== 'live') return null;
  if (!auth.user) return <Link to="/login" className="text-sm text-muted">{t.reportLogin}</Link>;
  if (auth.user.id === ownerId) return null;
  if (done) return <FormMessage kind="success">{t.reportDone}</FormMessage>;
  if (!open) {
    return (
      <GlassButton onClick={() => setOpen(true)}>
        <Flag size={18} aria-hidden="true" />
        {t.report}
      </GlassButton>
    );
  }

  const userId = auth.user.id;
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const v = validate(reportSchema, { reason, details });
    if (!v.ok) {
      setErrors(fieldErrors(v.errors, t.errors));
      return;
    }
    setErrors({});
    setBusy(true);
    const err = await submitReport(promptId, userId, v.data.reason, v.data.details);
    setBusy(false);
    if (err) setFormError(t.authErrors[err] ?? t.authErrors.unknown);
    else setDone(true);
  };

  return (
    <GlassCard className="p-4">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <h3 className="font-bold">{t.reportTitle}</h3>
        <SelectField id="reason" label={t.reportReason} value={reason} onChange={(e) => setReason(e.target.value)} error={errors.reason}>
          {REPORT_REASONS.map((r) => (
            <option key={r} value={r}>{t.reasons[r]}</option>
          ))}
        </SelectField>
        <TextAreaField id="details" label={t.reportDetails} rows={3} value={details} onChange={(e) => setDetails(e.target.value)} error={errors.details} />
        {formError && <FormMessage kind="error">{formError}</FormMessage>}
        <div className="flex gap-3">
          <GlassButton type="submit" variant="primary" disabled={busy}>{t.reportSend}</GlassButton>
          <GlassButton onClick={() => setOpen(false)} disabled={busy}>{t.cancel}</GlassButton>
        </div>
      </form>
    </GlassCard>
  );
}
