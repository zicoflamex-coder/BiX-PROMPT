import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
import BottomNav from './BottomNav';
import { GlassButton, GlassPanel } from './ui/Glass';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** After the e-mailed reset link is opened, the auth client reports a recovery session: send the user to the new-password form. */
function RecoveryRedirect() {
  const { recovery } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (recovery) navigate('/reset-password', { replace: true });
  }, [recovery, navigate]);
  return null;
}

export default function Layout() {
  const { theme, t, toggleTheme, toggleLang } = useApp();
  return (
    <>
      <ScrollToTop />
      <RecoveryRedirect />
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
      <main className="mx-auto max-w-5xl px-4 pb-36 pt-6 sm:pt-10">
        <Outlet />
        <footer className="mt-16 text-center text-sm text-muted">{t.footer}</footer>
      </main>
      <BottomNav />
    </>
  );
}
