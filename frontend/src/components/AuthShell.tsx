import { Ticket } from 'lucide-react';
import { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

/** Shared marketing + form layout for the login and registration screens. */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950 lg:flex-row">
      <aside className="relative hidden flex-1 overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-fuchsia-400/20 blur-3xl" />

        <Link to="/" className="relative flex items-center gap-2 text-xl font-bold">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <Ticket className="h-5 w-5" />
          </span>
          EventTicket
        </Link>

        <div className="relative max-w-md">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-200">
            Live events, zero hassle
          </p>
          <h2 className="mt-4 text-4xl font-bold leading-tight">
            Your next unforgettable night starts here.
          </h2>
          <p className="mt-4 text-indigo-100">
            Concerts, conferences, sports, and theatre — discover what is happening around you and
            lock in your seats in seconds.
          </p>
        </div>

        <p className="relative text-xs text-indigo-200">
          Built as a full-stack TDD kata with React, Express, and SQLite.
        </p>
      </aside>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 text-indigo-600 dark:text-indigo-400 lg:hidden"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Ticket className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold">EventTicket</span>
          </Link>

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>

          <div className="mt-6">{children}</div>

          <div className="mt-6 text-sm text-slate-600 dark:text-slate-400">{footer}</div>
        </div>
      </main>
    </div>
  );
}
