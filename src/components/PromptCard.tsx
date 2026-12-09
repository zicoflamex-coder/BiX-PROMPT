import { Link } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useCatalog } from '../app/CatalogProvider';
import { useEngagement } from '../app/EngagementProvider';
import type { Prompt } from '../data/types';

/** Image posts are shown in a tight 2-column grid; text-only samples need wider cards. */
export const gridClass = (list: Prompt[]): string =>
  list.some((p) => p.imageUrl) ? 'grid grid-cols-2 gap-3 lg:grid-cols-4' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

export default function PromptCard({ prompt }: { prompt: Prompt }) {
  const { t, lang } = useApp();
  const { category, source } = useCatalog();
  const likes = useEngagement().likeCount(prompt);
  const cat = category(prompt.categoryId);

  if (prompt.imageUrl) {
    return (
      <Link to={`/prompt/${prompt.id}`} className="glass glass-card block overflow-hidden">
        <div className="relative">
          <img
            src={prompt.imageUrl}
            alt={prompt.title || prompt.model}
            loading="lazy"
            decoding="async"
            width={prompt.imageWidth}
            height={prompt.imageHeight}
            className="aspect-[4/5] w-full object-cover"
          />
          <span className="absolute end-2 top-2 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm" dir="ltr">
            {prompt.model}
          </span>
        </div>
        {(prompt.title || (source === 'live' && (likes > 0 || (prompt.commentCount ?? 0) > 0))) && (
          <div className="flex items-start justify-between gap-2 p-3 text-sm leading-7">
            <p className="line-clamp-2 min-w-0">{prompt.title}</p>
            {source === 'live' && (likes > 0 || (prompt.commentCount ?? 0) > 0) && (
              <span className="flex shrink-0 gap-2 text-muted">
                {likes > 0 && <span aria-label={t.like}>♥ {new Intl.NumberFormat('fa-IR').format(likes)}</span>}
                {(prompt.commentCount ?? 0) > 0 && <span aria-label={t.comments}>💬 {new Intl.NumberFormat('fa-IR').format(prompt.commentCount ?? 0)}</span>}
              </span>
            )}
          </div>
        )}
      </Link>
    );
  }

  return (
    <Link to={`/prompt/${prompt.id}`} className="glass glass-card flex h-full flex-col gap-3 p-5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium text-accent2">{cat ? cat[lang] : ''}</span>
        {prompt.sample && (
          <span className="rounded-full border px-2 py-0.5 text-xs text-muted" style={{ borderColor: 'var(--glass-border)' }}>
            {t.sampleBadge}
          </span>
        )}
      </div>
      <h3 className="text-lg font-bold leading-8">{prompt.title}</h3>
      <p className="line-clamp-2 leading-7 text-muted">{prompt.description}</p>
      <ul className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs text-muted">
        {prompt.tags.slice(0, 3).map((tag) => (
          <li key={tag}>#{tag}</li>
        ))}
      </ul>
    </Link>
  );
}
