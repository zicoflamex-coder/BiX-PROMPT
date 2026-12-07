import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Heart } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import { useEngagement } from '../app/EngagementProvider';
import type { Prompt } from '../data/types';
import { FormMessage } from './Field';
import { GlassButton } from './ui/Glass';

/** Like and save buttons for a post. Signed-out visitors are sent to the login page when they tap. */
export default function LikeSaveBar({ prompt }: { prompt: Prompt }) {
  const { t } = useApp();
  const auth = useAuth();
  const { source } = useCatalog();
  const eng = useEngagement();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  if (!auth.enabled || source !== 'live') return null;
  const liked = eng.liked.has(prompt.id);
  const saved = eng.saved.has(prompt.id);

  const act = (job: (id: string) => Promise<string | null>) => async () => {
    if (!auth.user) {
      navigate('/login');
      return;
    }
    setError('');
    const err = await job(prompt.id);
    if (err) setError(t.authErrors[err] ?? t.authErrors.unknown);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3">
        <GlassButton onClick={act(eng.toggleLike)} aria-pressed={liked} aria-label={liked ? t.unlike : t.like}>
          <Heart size={18} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
          <span>{new Intl.NumberFormat('fa-IR').format(eng.likeCount(prompt))}</span>
        </GlassButton>
        <GlassButton onClick={act(eng.toggleSave)} aria-pressed={saved}>
          <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          {saved ? t.savedDone : t.save}
        </GlassButton>
      </div>
      {error && <FormMessage kind="error">{error}</FormMessage>}
    </div>
  );
}
