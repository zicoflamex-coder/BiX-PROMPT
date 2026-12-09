import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import type { Comment, Prompt } from '../data/types';
import { storedImageUrl } from '../lib/avatar';
import { addComment, COMMENT_LIMIT, loadComments, removeComment } from '../lib/comments';
import { formatDate } from '../lib/format';
import { canDeleteComment, commentTotal } from '../lib/permissions';
import { fieldErrors, commentSchema, validate } from '../lib/validation';
import Avatar from './Avatar';
import { FormMessage, TextAreaField } from './Field';
import { GlassButton, GlassCard } from './ui/Glass';

/** Comments under a post: list, write form for signed-in users, delete for author / post owner / admin. */
export default function CommentsSection({ prompt }: { prompt: Prompt }) {
  const { t, lang } = useApp();
  const auth = useAuth();
  const { source } = useCatalog();
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const live = auth.enabled && source === 'live';

  useEffect(() => {
    if (!live) return;
    let active = true;
    setComments(null);
    setLoadError('');
    void loadComments(prompt.id).then((r) => {
      if (!active) return;
      if ('error' in r) setLoadError(t.commentsFailed);
      else setComments(r.comments);
    });
    return () => {
      active = false;
    };
  }, [prompt.id, live]);

  if (!live) return null;

  const user = auth.user;
  const profile = auth.profile;
  const total = commentTotal(comments?.length ?? 0, COMMENT_LIMIT, prompt.commentCount);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError('');
    const v = validate(commentSchema, { body });
    if (!v.ok) {
      setErrors(fieldErrors(v.errors, t.errors));
      return;
    }
    setErrors({});
    setBusy(true);
    const r = await addComment(prompt.id, user.id, v.data.body);
    setBusy(false);
    if ('error' in r) {
      setFormError(t.authErrors[r.error] ?? t.authErrors.unknown);
      return;
    }
    const mine: Comment = {
      id: r.id,
      promptId: prompt.id,
      userId: user.id,
      body: v.data.body,
      createdAt: r.createdAt,
      author: profile?.display_name ?? '—',
      authorUsername: profile?.username,
      authorAvatarUrl: profile?.avatar_path ? storedImageUrl(profile.avatar_path) : undefined,
    };
    setComments((list) => [mine, ...(list ?? [])]);
    setBody('');
  };

  const onDelete = async (id: string) => {
    setBusy(true);
    setFormError('');
    const err = await removeComment(id);
    setBusy(false);
    setConfirmId(null);
    if (err) setFormError(t.authErrors[err] ?? t.authErrors.unknown);
    else setComments((list) => (list ?? []).filter((c) => c.id !== id));
  };

  return (
    <section aria-labelledby="comments" className="space-y-4">
      <h2 id="comments" className="text-xl font-bold">
        {t.comments}
        {comments && <span className="ms-2 text-base font-normal text-muted">({new Intl.NumberFormat('fa-IR').format(total)})</span>}
      </h2>

      {user ? (
        <form onSubmit={onSubmit} noValidate className="space-y-3">
          <TextAreaField
            id="comment"
            label={t.comments}
            rows={3}
            dir="auto"
            placeholder={t.commentPlaceholder}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            counter={t.chars(body.trim().length, 500)}
            error={errors.body}
          />
          {formError && <FormMessage kind="error">{formError}</FormMessage>}
          <GlassButton type="submit" variant="primary" disabled={busy || body.trim().length === 0}>{t.commentSend}</GlassButton>
        </form>
      ) : (
        <Link to="/login" className="text-sm text-muted">{t.commentLogin}</Link>
      )}

      {loadError ? (
        <FormMessage kind="error">{loadError}</FormMessage>
      ) : comments === null ? (
        <p className="text-muted">{t.loading}</p>
      ) : comments.length === 0 ? (
        <p className="text-muted">{t.noComments}</p>
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => {
            const mayDelete = canDeleteComment({ commentUserId: c.userId, postOwnerId: prompt.userId, viewerId: user?.id, isAdmin: auth.isAdmin });
            return (
              <li key={c.id}>
                <GlassCard className="space-y-2 p-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={c.author} url={c.authorAvatarUrl} size={36} />
                    <div className="min-w-0 flex-1">
                      {c.authorUsername ? (
                        <Link to={`/u/${c.authorUsername}`} className="font-medium">{c.author}</Link>
                      ) : (
                        <span className="font-medium">{c.author}</span>
                      )}
                      <p className="text-xs text-muted">{formatDate(c.createdAt.slice(0, 10), lang)}</p>
                    </div>
                    {mayDelete && confirmId !== c.id && (
                      <button type="button" className="text-sm text-muted" onClick={() => setConfirmId(c.id)} disabled={busy}>{t.deleteComment}</button>
                    )}
                  </div>
                  <p dir="auto" className="whitespace-pre-wrap break-words leading-8">{c.body}</p>
                  {confirmId === c.id && (
                    <div className="flex gap-2" role="alert">
                      <GlassButton variant="primary" disabled={busy} onClick={() => void onDelete(c.id)}>{t.deleteYes}</GlassButton>
                      <GlassButton disabled={busy} onClick={() => setConfirmId(null)}>{t.cancel}</GlassButton>
                    </div>
                  )}
                </GlassCard>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
