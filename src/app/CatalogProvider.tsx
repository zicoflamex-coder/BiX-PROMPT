import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { CATEGORIES, PROMPTS } from '../data/prompts';
import type { Category, Prompt } from '../data/types';
import { loadCatalog } from '../lib/posts';
import { isConfigured } from '../lib/supabase';

export type CatalogStatus = 'loading' | 'ready' | 'error';

export interface CatalogData {
  categories: Category[];
  prompts: Prompt[];
  /** 'sample' = built-in demo content (no database connected); 'live' = real posts from the database */
  source: 'sample' | 'live';
}

interface Ctx extends CatalogData {
  status: CatalogStatus;
  /** Technical reason of the last failed load (shown on the error screen). */
  error?: string;
  category: (id: string) => Category | undefined;
  /** Re-reads the catalog without showing the loading state (used after publish / edit / delete). */
  refresh: () => Promise<void>;
  /** Re-reads after a failed first load. */
  retry: () => Promise<void>;
}

const CatalogContext = createContext<Ctx | null>(null);

type State = CatalogData & { status: CatalogStatus; error?: string };

const initialState = (initial?: CatalogData): State => {
  if (initial) return { ...initial, status: 'ready' };
  if (isConfigured) return { categories: [], prompts: [], source: 'live', status: 'loading' };
  return { categories: CATEGORIES, prompts: PROMPTS, source: 'sample', status: 'ready' };
};

/** `initial` is a test seam: it skips the network and serves the given data. */
export function CatalogProvider({ children, initial }: { children: ReactNode; initial?: CatalogData }) {
  const [state, setState] = useState<State>(() => initialState(initial));

  const refresh = async () => {
    if (!isConfigured || initial) return;
    try {
      const data = await loadCatalog();
      setState({ ...data, source: 'live', status: 'ready', error: undefined });
    } catch (e) {
      const reason = String((e as { message?: unknown } | null)?.message ?? e).slice(0, 200);
      setState((s) => (s.prompts.length > 0 ? s : { ...s, status: 'error', error: reason }));
    }
  };

  const retry = async () => {
    setState((s) => ({ ...s, status: 'loading' }));
    await refresh();
  };

  useEffect(() => {
    void refresh();
  }, []);

  const value: Ctx = {
    ...state,
    category: (id) => state.categories.find((c) => c.id === id),
    refresh,
    retry,
  };
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): Ctx {
  const c = useContext(CatalogContext);
  if (!c) throw new Error('useCatalog must be used inside CatalogProvider');
  return c;
}
