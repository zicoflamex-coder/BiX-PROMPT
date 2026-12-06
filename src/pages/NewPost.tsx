import { Navigate } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import { AuthDisabled } from '../components/AuthShell';
import PostForm from '../components/PostForm';

export default function NewPost() {
  const { t } = useApp();
  const auth = useAuth();
  const catalog = useCatalog();
  if (!auth.enabled) return <AuthDisabled />;
  if (auth.loading || catalog.status === 'loading') return <p className="text-center text-muted">{t.loading}</p>;
  if (!auth.user) return <Navigate to="/login" replace />;
  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-3xl font-bold">{t.newTitle}</h1>
      <PostForm userId={auth.user.id} />
    </div>
  );
}
