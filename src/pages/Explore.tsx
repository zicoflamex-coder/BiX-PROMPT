import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import { useCatalog } from '../app/CatalogProvider';
import CatalogGate from '../components/CatalogGate';
import PromptCard, { gridClass } from '../components/PromptCard';
import SampleNotice from '../components/SampleNotice';
import { Chip, EmptyState, GlassButton, GlassInput, GlassSelect } from '../components/ui/Glass';
import { buildIndex, facetCounts, filterPrompts, parseSort, type SortKey } from '../lib/query';

const PAGE = 9;
const MAX_TAGS = 14;

function ExploreBody() {
  const { t, lang } = useApp();
  const auth = useAuth();
  const { prompts: PROMPTS, categories: CATEGORIES, source } = useCatalog();
  const [params, setParams] = useSearchParams();

  const index = useMemo(() => buildIndex(PROMPTS, CATEGORIES), [PROMPTS, CATEGORIES]);
  const tags = useMemo(() => facetCounts(PROMPTS.flatMap((p) => p.tags)).slice(0, MAX_TAGS), [PROMPTS]);
  const models = useMemo(() => facetCounts(PROMPTS.flatMap((p) => (p.model ? [p.model] : []))), [PROMPTS]);

  // Values from the URL are validated, so a hand-edited link can never leave a filter in an impossible state.
  const q = params.get('q') ?? '';
  const rawCat = params.get('cat') ?? '';
  const rawTag = params.get('tag') ?? '';
  const rawModel = params.get('model') ?? '';
  const cat = CATEGORIES.some((c) => c.id === rawCat) ? rawCat : '';
  const tag = PROMPTS.some((p) => p.tags.includes(rawTag)) ? rawTag : '';
  const model = models.some((m) => m.value === rawModel) ? rawModel : '';
  const sort = parseSort(params.get('sort'));

  const results = useMemo(
    () => filterPrompts(PROMPTS, index, { q, cat, tag, model, sort }),
    [PROMPTS, index, q, cat, tag, model, sort],
  );

  const [limit, setLimit] = useState(PAGE);
  useEffect(() => {
    setLimit(PAGE);
  }, [q, cat, tag, model, sort]);

  const setParam = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace });
  };

  const hasFilters = !!(q || cat || tag || model || sort !== 'newest');
  const sortOptions: Array<[SortKey, string]> = [
    ['newest', t.sortNewest],
    ['oldest', t.sortOldest],
    ['title', t.sortTitle],
    ...(source === 'live' ? ([['popular', t.sortPopular]] as Array<[SortKey, string]>) : []),
  ];
  const shown = results.slice(0, limit);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t.exploreTitle}</h1>

      <GlassInput
        type="search"
        value={q}
        onChange={(e) => setParam('q', e.target.value, true)}
        aria-label={t.searchLabel}
        placeholder={t.searchPlaceholder}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <GlassSelect aria-label={t.categoryLabel} value={cat} onChange={(e) => setParam('cat', e.target.value)}>
          <option value="">{t.allCategories}</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>{c[lang]}</option>
          ))}
        </GlassSelect>
        <GlassSelect aria-label={t.modelLabel} value={model} onChange={(e) => setParam('model', e.target.value)}>
          <option value="">{t.allModels}</option>
          {models.map((m) => (
            <option key={m.value} value={m.value}>{m.value}</option>
          ))}
        </GlassSelect>
        <GlassSelect
          aria-label={t.sortLabel}
          value={sort}
          onChange={(e) => setParam('sort', e.target.value === 'newest' ? '' : e.target.value)}
        >
          {sortOptions.map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </GlassSelect>
      </div>

      <div role="group" aria-label={t.tagsLabel} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {tags.map((x) => (
          <Chip key={x.value} active={tag === x.value} onClick={() => setParam('tag', tag === x.value ? '' : x.value)}>
            {x.value}
          </Chip>
        ))}
      </div>

      <SampleNotice />

      <div className="flex items-center justify-between gap-3">
        <p className="text-muted" aria-live="polite">{t.results(results.length)}</p>
        {hasFilters && (
          <GlassButton onClick={() => setParams(new URLSearchParams())}>{t.clearFilters}</GlassButton>
        )}
      </div>

      {PROMPTS.length === 0 ? (
        <div className="space-y-4 text-center">
          <EmptyState title={t.catalogEmptyTitle} text={t.catalogEmptyText} />
          {auth.enabled && (
            <Link to={auth.user ? '/new' : '/login'} className="btn btn-primary glass glass-ctrl">{t.firstPost}</Link>
          )}
        </div>
      ) : results.length === 0 ? (
        <EmptyState title={t.noResultsTitle} text={t.noResultsText} icon={<SearchX size={28} />} />
      ) : (
        <>
          <ul className={gridClass(shown)}>
            {shown.map((p) => (
              <li key={p.id}><PromptCard prompt={p} /></li>
            ))}
          </ul>
          {results.length > shown.length && (
            <div className="flex justify-center">
              <GlassButton onClick={() => setLimit((n) => n + PAGE)}>{t.loadMore}</GlassButton>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function Explore() {
  return (
    <CatalogGate>
      <ExploreBody />
    </CatalogGate>
  );
}
