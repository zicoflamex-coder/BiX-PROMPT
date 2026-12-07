import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import type { Prompt, Report, ReportStatus } from '../data/types';
import { formatDate } from '../lib/format';
import { FormMessage } from './Field';
import { EmptyState, GlassButton, GlassCard } from './ui/Glass';

interface Props {
  reports: Report[];
  prompts: Prompt[];
  onStatus: (id: string, status: ReportStatus) => Promise<string | null>;
  /** Deletes the reported post (which also removes its reports). Resolves to an error code or null. */
  onDeletePost: (post: Prompt) => Promise<string | null>;
}

function ReportCard({ report, post, onStatus, onDeletePost }: { report: Report; post?: Prompt } & Omit<Props, 'reports' | 'prompts'>) {
  const { t, lang } = useApp();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (job: () => Promise<string | null>) => {
    setBusy(true);
    setError('');
    const err = await job();
    setBusy(false);
    if (err) setError(t.authErrors[err] ?? t.authErrors.unknown);
  };

  return (
    <GlassCard className="space-y-3 p-4">
      <div className="flex gap-3">
        {post?.imageUrl && <img src={post.imageUrl} alt="" loading="lazy" className="h-24 w-[4.5rem] shrink-0 rounded-xl object-cover" />}
        <div className="min-w-0 flex-1 space-y-1">
          {post ? (
            <>
              <p className="line-clamp-2 font-medium leading-7">{post.title || post.model}</p>
              <p className="text-sm text-muted">{post.author}{post.authorUsername ? ` · @${post.authorUsername}` : ''}</p>
            </>
          ) : (
            <p className="text-muted">{t.postMissing}</p>
          )}
          <p className="text-sm">
            <span className="font-medium text-accent2">{t.reasons[report.reason] ?? report.reason}</span>
            {' · '}
            <span className="text-muted">{t.statuses[report.status]}</span>
          </p>
        </div>
      </div>
      {report.details && <p className="whitespace-pre-wrap rounded-2xl p-3 text-sm leading-7" style={{ background: 'var(--glass-bg)' }}>{report.details}</p>}
      <p className="text-xs text-muted">
        {t.reportedBy}: <span dir="ltr">@{report.reporter}</span> · {formatDate(report.createdAt.slice(0, 10), lang)}
      </p>

      <div className="flex flex-wrap gap-2">
        {post && <Link to={`/prompt/${post.id}`} className="glass glass-ctrl btn">{t.adminViewPost}</Link>}
        {report.status === 'open' && (
          <>
            <GlassButton disabled={busy} onClick={() => void run(() => onStatus(report.id, 'resolved'))}>{t.adminResolve}</GlassButton>
            <GlassButton disabled={busy} onClick={() => void run(() => onStatus(report.id, 'dismissed'))}>{t.adminDismiss}</GlassButton>
          </>
        )}
        {post && !confirming && <GlassButton disabled={busy} onClick={() => setConfirming(true)}>{t.adminDeletePost}</GlassButton>}
      </div>
      {post && confirming && (
        <div className="space-y-2" role="alert">
          <p className="text-sm leading-7">{t.deleteConfirm}</p>
          <div className="flex gap-2">
            <GlassButton variant="primary" disabled={busy} onClick={() => void run(() => onDeletePost(post))}>{t.deleteYes}</GlassButton>
            <GlassButton disabled={busy} onClick={() => setConfirming(false)}>{t.cancel}</GlassButton>
          </div>
        </div>
      )}
      {error && <FormMessage kind="error">{error}</FormMessage>}
    </GlassCard>
  );
}

export default function ReportsList({ reports, prompts, onStatus, onDeletePost }: Props) {
  const { t } = useApp();
  if (reports.length === 0) return <EmptyState title={t.adminNone} text="" />;
  return (
    <ul className="space-y-3">
      {reports.map((r) => (
        <li key={r.id}>
          <ReportCard report={r} post={prompts.find((p) => p.id === r.promptId)} onStatus={onStatus} onDeletePost={onDeletePost} />
        </li>
      ))}
    </ul>
  );
}
