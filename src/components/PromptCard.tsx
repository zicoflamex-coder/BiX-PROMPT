import { Link } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { getCategory } from '../data/prompts';
import type { Prompt } from '../data/types';

export default function PromptCard({ prompt }: { prompt: Prompt }) {
  const { t, lang } = useApp();
  const category = getCategory(prompt.categoryId);
  return (
    <Link to={`/prompt/${prompt.id}`} className="glass glass-card flex h-full flex-col gap-3 p-5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium text-accent2">{category ? category[lang] : ''}</span>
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
