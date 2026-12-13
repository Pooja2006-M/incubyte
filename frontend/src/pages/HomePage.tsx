import {
  ArrowRight,
  CalendarCheck,
  Film,
  Music,
  Presentation,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const categories = [
  { name: 'Concerts', icon: Music, blurb: 'Live music and arena nights', tone: 'text-fuchsia-500' },
  { name: 'Conferences', icon: Presentation, blurb: 'Talks, summits, and workshops', tone: 'text-sky-500' },
  { name: 'Sports', icon: Trophy, blurb: 'Stadium clashes and finals', tone: 'text-emerald-500' },
  { name: 'Theatre', icon: Film, blurb: 'Musicals, plays, and shows', tone: 'text-amber-500' },
];

const steps = [
  {
    icon: Search,
    title: 'Discover',
    text: 'Search by name, venue, category, date, or budget to find the perfect event.',
  },
  {
    icon: CalendarCheck,
    title: 'Reserve',
    text: 'Pick how many seats you need. Availability updates instantly and safely.',
  },
  {
    icon: Ticket,
    title: 'Enjoy',
    text: 'Manage every booking in one place, and cancel any time before the show starts.',
  },
];

/** Public landing page shown before the visitor signs in. */
export function HomePage() {
  const { user } = useAuth();
  const primaryTarget = user ? '/dashboard' : '/register';
  const primaryLabel = user ? 'Go to dashboard' : 'Create free account';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur dark:border-slate-800 dark:bg-slate-900/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Ticket className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">EventTicket</span>
          </Link>

          {user ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <nav className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Create account
                <ArrowRight className="h-4 w-4" />
              </Link>
            </nav>
          )}
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white">
          <div className="absolute -right-24 -top-32 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-40 left-1/4 h-96 w-96 rounded-full bg-fuchsia-300/20 blur-3xl" />

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-28">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                Concerts · Conferences · Sports · Theatre
              </p>
              <h1 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">
                Book unforgettable events in seconds.
              </h1>
              <p className="mt-4 max-w-xl text-lg text-indigo-100">
                Discover what is happening around you, compare venues and prices, and lock in your
                seats with a booking flow that never oversells.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to={primaryTarget}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
                >
                  {primaryLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Sign in
                </Link>
              </div>

              <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-4 text-sm text-indigo-100">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" />
                  Secure JWT sessions
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4" />
                  Instant seat updates
                </div>
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4" />
                  Free cancellation before start
                </div>
              </dl>
            </div>

            <div className="relative mx-auto w-full max-w-sm rounded-3xl border border-white/20 bg-white/10 p-5 shadow-2xl backdrop-blur">
              <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-lg">
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-500">
                  This weekend
                </p>
                <p className="mt-2 text-lg font-bold">Arijit Singh Live</p>
                <p className="text-sm text-slate-500">Gachibowli Indoor Stadium, Hyderabad</p>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-slate-500">500 seats left</span>
                  <span className="font-bold">₹2,499</span>
                </div>
                <div className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-center text-sm font-semibold text-white">
                  Book tickets
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/15 px-4 py-3 text-sm">
                <Trophy className="h-5 w-5 text-amber-300" />
                <div>
                  <p className="font-semibold">India vs Australia · T20</p>
                  <p className="text-xs text-indigo-100">Only 1,200 seats left</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold">Something for every kind of night out</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Browse curated categories and filter down to the event that fits your plans.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map(({ name, icon: Icon, blurb, tone }) => (
              <div
                key={name}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <Icon className={`h-6 w-6 ${tone}`} />
                <p className="mt-3 font-semibold">{name}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{blurb}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-2xl font-bold">Three steps from browsing to booked</h2>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, text }, index) => (
                <div key={title} className="relative rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
                  <span className="absolute right-5 top-5 text-4xl font-black text-slate-100 dark:text-slate-800">
                    {index + 1}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-900 px-6 py-12 text-center text-white sm:px-12">
            <h2 className="text-3xl font-bold">Your next great night out is one click away.</h2>
            <p className="mx-auto mt-3 max-w-xl text-indigo-200">
              Create an account to start booking, or sign in to pick up where you left off.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to={primaryTarget}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
              >
                {primaryLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        EventTicket · Built with React, Express, and SQLite
      </footer>
    </div>
  );
}
