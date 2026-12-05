import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';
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

const navClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-10 items-center rounded-full px-6 font-medium ${isActive ? 'btn-primary' : 'text-main'}`;

export default function Layout() {
  const { theme, t, toggleTheme, toggleLang } = useApp();
  const auth = useAuth();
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
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:pt-10">
        <nav className="mb-8 flex justify-center">
          <div className="glass glass-ctrl flex gap-1 p-1">
            <NavLink to="/" end className={navClass}>{t.navHome}</NavLink>
            <NavLink to="/explore" className={navClass}>{t.navExplore}</NavLink>
            {auth.enabled && (
              <NavLink to={auth.user ? '/account' : '/login'} className={navClass}>
                {auth.user ? t.navAccount : t.navLogin}
              </NavLink>
            )}
          </div>
        </nav>
        <Outlet />
      </main>
      <footer className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-sm text-muted">
        {t.footer}
      </footer>
    </>
  );
}
