import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { CopyButton, ShareButton } from '../components/Actions';
import PromptCard from '../components/PromptCard';
import SampleNotice from '../components/SampleNotice';
import { GlassCard } from '../components/ui/Glass';
import { getCategory, PROMPTS } from '../data/prompts';
import { formatDate } from '../lib/format';
import { relatedPrompts } from '../lib/query';
import NotFound from './NotFound';

export default function PromptDetail() {
  const { id } = useParams();
  const { t, lang } = useApp();
  const prompt = PROMPTS.find((p) => p.id === id);
  const related = useMemo(() => (prompt ? relatedPrompts(PROMPTS, prompt) : []), [prompt]);

  useEffect(() => {
    if (!prompt) return;
    const previous = document.title;
    document.title = `${prompt.title} · BiX PROMPT`;
    return () => {
      document.title = previous;
    };
  }, [prompt]);

  if (!prompt) return <NotFound />;
  const category = getCategory(prompt.categoryId);

  return (
    <article className="space-y-6">
      <Link to="/explore" className="inline-flex items-center gap-2 font-medium text-accent2">
        <ArrowRight size={18} className="ltr:rotate-180" aria-hidden="true" />
        {t.back}
      </Link>

      <header className="space-y-3">
        {category && (
          <Link to={`/explore?cat=${category.id}`} className="font-medium text-accent2">{category[lang]}</Link>
        )}
        <h1 className="text-3xl font-bold leading-[1.5]">{prompt.title}</h1>
        <p className="leading-8 text-muted">{prompt.description}</p>
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
          <div className="flex gap-1.5"><dt>{t.author}:</dt><dd>{prompt.author}</dd></div>
          <div className="flex gap-1.5"><dt>{t.publishedOn}:</dt><dd>{formatDate(prompt.createdAt, lang)}</dd></div>
          {prompt.model && <div className="flex gap-1.5"><dt>{t.modelLabel}:</dt><dd dir="ltr">{prompt.model}</dd></div>}
        </dl>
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
      </header>

      <SampleNotice />

      <section aria-labelledby="body">
        <h2 id="body" className="mb-3 text-xl font-bold">{t.promptText}</h2>
        <GlassCard className="glass-read p-5">
          <p dir="auto" className="whitespace-pre-wrap break-words leading-9">{prompt.body}</p>
        </GlassCard>
        <div className="mt-4 flex flex-wrap gap-3">
          <CopyButton text={prompt.body} />
          <ShareButton title={prompt.title} />
        </div>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related" className="pt-4">
          <h2 id="related" className="mb-4 text-xl font-bold">{t.related}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <li key={p.id}><PromptCard prompt={p} /></li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
