import { Navigate, useParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import { AuthDisabled } from '../components/AuthShell';
import PostForm from '../components/PostForm';
import { EmptyState } from '../components/ui/Glass';
import NotFound from './NotFound';

export default function EditPost() {
  const { id } = useParams();
  const { t } = useApp();
  const auth = useAuth();
  const catalog = useCatalog();
  if (!auth.enabled) return <AuthDisabled />;
  if (auth.loading || catalog.status === 'loading') return <p className="text-center text-muted">{t.loading}</p>;
  if (!auth.user) return <Navigate to="/login" replace />;
  const prompt = catalog.prompts.find((p) => p.id === id);
  if (!prompt) return <NotFound />;
  if (prompt.userId !== auth.user.id) {
    return (
      <div className="mx-auto max-w-lg">
        <EmptyState title={t.forbiddenTitle} text={t.forbiddenText} icon={<Lock size={28} />} />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-3xl font-bold">{t.editTitle}</h1>
      <PostForm userId={auth.user.id} initial={prompt} />
    </div>
  );
}
