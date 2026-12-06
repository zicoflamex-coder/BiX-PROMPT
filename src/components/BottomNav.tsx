import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useAuth } from '../app/AuthProvider';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

const itemClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-w-[4.5rem] flex-col items-center gap-1 rounded-2xl px-3 py-1.5 text-xs font-medium ${isActive ? 'text-accent2' : 'text-muted'}`;

export default function BottomNav() {
  const { t } = useApp();
  const auth = useAuth();
  const signedIn = !!auth.user;
  return (
    <nav aria-label="main" className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="glass glass-panel mx-auto flex max-w-md items-center justify-around px-2 py-2">
        <NavLink to="/" end className={itemClass}>
          <Icon><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></Icon>
          {t.navHome}
        </NavLink>
        <NavLink to="/explore" className={itemClass}>
          <Icon><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Icon>
          {t.navExplore}
        </NavLink>
        {auth.enabled && (
          <>
            <Link
              to={signedIn ? '/new' : '/login'}
              aria-label={t.navCreate}
              className="btn-primary grid size-12 place-items-center rounded-full text-white"
            >
              <Icon><path d="M12 5v14M5 12h14" /></Icon>
            </Link>
            <NavLink to={signedIn ? '/account' : '/login'} className={itemClass}>
              <Icon><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Icon>
              {signedIn ? t.navAccount : t.navLogin}
            </NavLink>
          </>
        )}
      </div>
    </nav>
  );
}
