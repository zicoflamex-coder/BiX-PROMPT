import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import { CopyButton, ShareButton } from '../components/Actions';
import Avatar from '../components/Avatar';
import CatalogGate from '../components/CatalogGate';
import CommentsSection from '../components/CommentsSection';
import { FormMessage } from '../components/Field';
import PromptCard, { gridClass } from '../components/PromptCard';
import LikeSaveBar from '../components/LikeSaveBar';
import ReportPanel from '../components/ReportPanel';
import SampleNotice from '../components/SampleNotice';
import { GlassButton, GlassCard } from '../components/ui/Glass';
import { formatDate } from '../lib/format';
import { removePost } from '../lib/posts';
import { relatedPrompts } from '../lib/query';
import NotFound from './NotFound';

function DetailBody() {
  const { id } = useParams();
  const { t, lang } = useApp();
  const { user, isAdmin } = useAuth();
  const { prompts, category, refresh } = useCatalog();
  const navigate = useNavigate();
  const prompt = prompts.find((p) => p.id === id);
  const related = useMemo(() => (prompt ? relatedPrompts(prompts, prompt) : []), [prompts, prompt]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!prompt) return;
    const previous = document.title;
    document.title = `${prompt.title || prompt.model} · BiX PROMPT`;
    return () => {
      document.title = previous;
    };
  }, [prompt]);

  if (!prompt) return <NotFound />;
  const cat = category(prompt.categoryId);
  const isOwner = !!user && prompt.userId === user.id;
  const canDelete = isOwner || isAdmin;

  const onDelete = async () => {
    setBusy(true);
    setError('');
    const err = await removePost(prompt);
    if (err) {
      setError(t.authErrors[err] ?? t.authErrors.unknown);
      setBusy(false);
      return;
    }
    await refresh();
    navigate('/explore', { replace: true });
  };

  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <Link to="/explore" className="inline-flex items-center gap-2 font-medium text-accent2">
        <ArrowRight size={18} className="ltr:rotate-180" aria-hidden="true" />
        {t.back}
      </Link>

      {prompt.imageUrl && (
        <img
          src={prompt.imageUrl}
          alt={prompt.title || prompt.model}
          width={prompt.imageWidth}
          height={prompt.imageHeight}
          style={{ aspectRatio: prompt.imageWidth && prompt.imageHeight ? `${prompt.imageWidth} / ${prompt.imageHeight}` : undefined }}
          className="w-full rounded-3xl object-cover"
        />
      )}

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {cat && <Link to={`/explore?cat=${cat.id}`} className="font-medium text-accent2">{cat[lang]}</Link>}
          {prompt.model && (
            <Link
              to={`/explore?model=${encodeURIComponent(prompt.model)}`}
              className="glass glass-ctrl inline-flex min-h-8 items-center px-3"
              dir="ltr"
            >
              {prompt.model}
            </Link>
          )}
        </div>
        {prompt.title && <h1 className="whitespace-pre-wrap text-2xl font-bold leading-[1.7]">{prompt.title}</h1>}
        {prompt.description && <p className="leading-8 text-muted">{prompt.description}</p>}
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
          <div className="flex items-center gap-2">
            <dt className="sr-only">{t.author}</dt>
            <dd className="flex items-center gap-2">
              <Avatar name={prompt.author} url={prompt.authorAvatarUrl} size={28} />
              {prompt.authorUsername ? (
                <Link to={`/u/${prompt.authorUsername}`} className="font-medium text-accent2">{prompt.author}</Link>
              ) : (
                prompt.author
              )}
            </dd>
          </div>
          <div className="flex gap-1.5"><dt>{t.publishedOn}:</dt><dd>{formatDate(prompt.createdAt.slice(0, 10), lang)}</dd></div>
        </dl>
        {prompt.tags.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {prompt.tags.map((tag) => (
              <li key={tag}>
                <Link
                  to={`/explore?tag=${encodeURIComponent(tag)}`}
                  className="glass glass-ctrl inline-flex min-h-9 items-center px-3 text-sm"
                >
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </header>

      <SampleNotice />

      <section aria-labelledby="body">
        <h2 id="body" className="mb-3 text-xl font-bold">{t.promptText}</h2>
        <GlassCard className="glass-read p-5">
          <p dir="auto" className="whitespace-pre-wrap break-words leading-9">{prompt.body}</p>
        </GlassCard>
        <div className="mt-4">
          <LikeSaveBar prompt={prompt} />
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <CopyButton text={prompt.body} />
          <ShareButton title={prompt.title || prompt.model || ''} />
          {isOwner && (
            <Link to={`/prompt/${prompt.id}/edit`} className="glass glass-ctrl btn">
              <Pencil size={18} aria-hidden="true" />
              {t.editBtn}
            </Link>
          )}
          {canDelete && !confirming && (
            <GlassButton onClick={() => setConfirming(true)}>
              <Trash2 size={18} aria-hidden="true" />
              {t.deleteBtn}
            </GlassButton>
          )}
        </div>
        {confirming && (
          <GlassCard className="mt-4 space-y-3 p-4" role="alert">
            <p className="leading-8">{t.deleteConfirm}</p>
            <div className="flex gap-3">
              <GlassButton variant="primary" onClick={() => void onDelete()} disabled={busy}>{t.deleteYes}</GlassButton>
              <GlassButton onClick={() => setConfirming(false)} disabled={busy}>{t.cancel}</GlassButton>
            </div>
          </GlassCard>
        )}
        {error && <div className="mt-3"><FormMessage kind="error">{error}</FormMessage></div>}
        <div className="mt-4">
          <ReportPanel promptId={prompt.id} ownerId={prompt.userId} />
        </div>
      </section>

      <CommentsSection prompt={prompt} />

      {related.length > 0 && (
        <section aria-labelledby="related" className="pt-4">
          <h2 id="related" className="mb-4 text-xl font-bold">{t.related}</h2>
          <ul className={gridClass(related)}>
            {related.map((p) => (
              <li key={p.id}><PromptCard prompt={p} /></li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export default function PromptDetail() {
  return (
    <CatalogGate>
      <DetailBody />
    </CatalogGate>
  );
}
