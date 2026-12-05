import { Link, Outlet } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { GlassButton, GlassPanel } from './ui/Glass';

export default function Layout() {
  const { theme, t, toggleTheme, toggleLang } = useApp();
  return (
    <>
      <div className="aurora" aria-hidden="true" />
      <header className="sticky top-0 z-20 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <GlassPanel className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2.5 font-bold" aria-label="BiX PROMPT">
            <span
              className="grid size-9 place-items-center rounded-xl text-white"
              style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-2))' }}
            >
              B
            </span>
            <span dir="ltr" className="tracking-wide">BiX PROMPT</span>
          </Link>
          <div className="flex items-center gap-2">
            <GlassButton onClick={toggleLang} className="px-4">{t.language}</GlassButton>
            <GlassButton icon onClick={toggleTheme} aria-label={t.theme}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </GlassButton>
          </div>
        </GlassPanel>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:pt-14">
        <Outlet />
      </main>
      <footer className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-sm text-muted">
        {t.footer}
      </footer>
    </>
  );
}
