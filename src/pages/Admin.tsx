import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import { AuthDisabled } from '../components/AuthShell';
import { FormMessage } from '../components/Field';
import ReportsList from '../components/ReportsList';
import { Chip, EmptyState } from '../components/ui/Glass';
import type { Report, ReportStatus } from '../data/types';
import { removePost } from '../lib/posts';
import { loadReports, setReportStatus } from '../lib/reports';

export default function Admin() {
  const { t } = useApp();
  const auth = useAuth();
  const catalog = useCatalog();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(true);
  const { isAdmin } = auth;

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    void loadReports().then((r) => {
      if (!active) return;
      if ('error' in r) setError(t.authErrors[r.error] ?? t.authErrors.unknown);
      else setReports(r.reports);
    });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  if (!auth.enabled) return <AuthDisabled />;
  if (auth.loading || (auth.user && !auth.profile)) return <p className="text-center text-muted">{t.loading}</p>;
  if (!auth.user) return <Navigate to="/login" replace />;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg">
        <EmptyState title={t.forbiddenTitle} text={t.adminForbiddenText} icon={<Lock size={28} />} />
      </div>
    );
  }

  const onStatus = async (id: string, status: ReportStatus) => {
    const err = await setReportStatus(id, status);
    if (!err) setReports((list) => (list ?? []).map((r) => (r.id === id ? { ...r, status } : r)));
    return err;
  };
  const onDeletePost = async (post: { id: string; imagePath?: string }) => {
    const err = await removePost(post as Parameters<typeof removePost>[0]);
    if (!err) {
      setReports((list) => (list ?? []).filter((r) => r.promptId !== post.id));
      await catalog.refresh();
    }
    return err;
  };

  const shown = (reports ?? []).filter((r) => !onlyOpen || r.status === 'open');
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-3xl font-bold">{t.adminTitle}</h1>
      <div className="flex gap-2" role="group">
        <Chip active={onlyOpen} onClick={() => setOnlyOpen(true)}>{t.adminOpen}</Chip>
        <Chip active={!onlyOpen} onClick={() => setOnlyOpen(false)}>{t.adminAll}</Chip>
      </div>
      {error && <FormMessage kind="error">{error}</FormMessage>}
      {reports === null && !error ? (
        <p className="text-center text-muted">{t.loading}</p>
      ) : (
        <ReportsList reports={shown} prompts={catalog.prompts} onStatus={onStatus} onDeletePost={onDeletePost} />
      )}
    </div>
  );
}
