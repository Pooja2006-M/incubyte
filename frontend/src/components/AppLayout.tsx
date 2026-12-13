import { CalendarDays, LogOut, ShieldCheck, Sparkles, Ticket, TicketCheck } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkBase =
  'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition';

function navClass({ isActive }: { isActive: boolean }): string {
  return isActive
    ? `${linkBase} bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300`
    : `${linkBase} text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white`;
}

/** Authenticated application shell with responsive navigation. */
export function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur dark:border-slate-800 dark:bg-slate-900/85">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link to="/dashboard" className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Ticket className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">EventTicket</span>
          </Link>

          <nav className="order-3 flex w-full items-center gap-1 sm:order-none sm:ml-4 sm:w-auto">
            <NavLink to="/dashboard" className={navClass}>
              <Sparkles className="h-4 w-4" />
              Explore
            </NavLink>
            <NavLink to="/bookings" className={navClass}>
              <TicketCheck className="h-4 w-4" />
              My bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navClass}>
                <CalendarDays className="h-4 w-4" />
                Manage events
              </NavLink>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-4">{user?.name}</p>
              <p className="text-xs capitalize text-slate-500 dark:text-slate-400">
                {user?.role === 'admin' ? (
                  <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                    <ShieldCheck className="h-3 w-3" /> Administrator
                  </span>
                ) : (
                  'Attendee'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-900 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        EventTicket · Built with React, Express, and SQLite
      </footer>
    </div>
  );
}
