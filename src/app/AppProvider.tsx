import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { strings, type Lang, type Strings } from './i18n';

type Theme = 'dark' | 'light';
interface Ctx {
  theme: Theme;
  lang: Lang;
  t: Strings;
  toggleTheme: () => void;
  toggleLang: () => void;
}
const AppContext = createContext<Ctx | null>(null);

function read<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return allowed.includes(v as T) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const prefersLight = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: light)').matches;
  const [theme, setTheme] = useState<Theme>(() => read<Theme>('bix-theme', ['dark', 'light'], prefersLight ? 'light' : 'dark'));
  const [lang, setLang] = useState<Lang>(() => read<Lang>('bix-lang', ['fa', 'en'], 'fa'));

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.lang = lang;
    root.dir = lang === 'fa' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('bix-theme', theme);
      localStorage.setItem('bix-lang', lang);
    } catch { /* storage may be blocked */ }
  }, [theme, lang]);

  const value = useMemo<Ctx>(() => ({
    theme, lang, t: strings(lang),
    toggleTheme: () => setTheme((x) => (x === 'dark' ? 'light' : 'dark')),
    toggleLang: () => setLang((x) => (x === 'fa' ? 'en' : 'fa')),
  }), [theme, lang]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): Ctx {
  const c = useContext(AppContext);
  if (!c) throw new Error('useApp must be used inside AppProvider');
  return c;
}
