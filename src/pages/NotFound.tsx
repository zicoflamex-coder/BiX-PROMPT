import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { EmptyState } from '../components/ui/Glass';

export default function NotFound() {
  const { t } = useApp();
  return (
    <div className="mx-auto max-w-lg space-y-4 text-center">
      <EmptyState title={t.notFoundTitle} text={t.notFoundText} icon={<FileQuestion size={28} />} />
      <Link to="/" className="font-medium text-accent2">{t.goHome}</Link>
    </div>
  );
}
