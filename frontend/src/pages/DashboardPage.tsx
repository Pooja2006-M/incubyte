import { CalendarSearch, Filter, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banner } from '../components/Banner';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { api, ApiError, SearchFilters } from '../lib/api';
import { Booking, EVENT_CATEGORIES, EventCategory, EventItem } from '../types';

interface FilterForm {
  name: string;
  venue: string;
  category: EventCategory | '';
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

const emptyFilters: FilterForm = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

function toApiFilters(form: FilterForm): SearchFilters {
  return {
    name: form.name.trim() || undefined,
    venue: form.venue.trim() || undefined,
    category: form.category || undefined,
    from: form.from ? new Date(`${form.from}T00:00:00`).toISOString() : undefined,
    to: form.to ? new Date(`${form.to}T23:59:59.999`).toISOString() : undefined,
    minPrice: form.minPrice || undefined,
    maxPrice: form.maxPrice || undefined,
  };
}

function hasFilters(filters: SearchFilters): boolean {
  return Object.values(filters).some((value) => value !== undefined && value !== '');
}

export function DashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<FilterForm>(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async (filters?: SearchFilters) => {
    setLoading(true);
    setError(null);

    try {
      const data =
        filters && hasFilters(filters) ? await api.searchEvents(filters) : await api.listEvents();
      setEvents(data);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleFilterSubmit = (event: FormEvent) => {
    event.preventDefault();
    void loadEvents(toApiFilters(form));
  };

  const handleReset = () => {
    setForm(emptyFilters);
    void loadEvents();
  };

  const handleBooked = (booking: Booking) => {
    setSelectedEvent(null);
    setFlash(
      `Booked ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for ${booking.event.name}.`
    );
    void loadEvents(toApiFilters(form));
  };

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-10 text-white shadow-lg sm:px-10">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-fuchsia-300/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            {events.length} event{events.length === 1 ? '' : 's'} live
          </p>
          <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
            Find your next unforgettable experience
          </h1>
          <p className="mt-3 max-w-xl text-indigo-100">
            Browse concerts, conferences, sports, and theatre. Filter by venue, date, or budget,
            then reserve your seats in a couple of clicks.
          </p>
        </div>
      </section>

      {flash && (
        <Banner variant="success">
          {flash}{' '}
          <Link to="/bookings" className="font-semibold underline">
            View my bookings
          </Link>
        </Banner>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          <Filter className="h-4 w-4 text-indigo-500" />
          Search events
        </div>

        <form onSubmit={handleFilterSubmit} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-300">Name</span>
            <input
              type="text"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="e.g. Arijit"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-300">Venue</span>
            <input
              type="text"
              value={form.venue}
              onChange={(event) => setForm({ ...form, venue: event.target.value })}
              placeholder="e.g. Hyderabad"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-300">Category</span>
            <select
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value as EventCategory | '' })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All categories</option>
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category} className="capitalize">
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-300">Min price</span>
            <input
              type="number"
              min={0}
              value={form.minPrice}
              onChange={(event) => setForm({ ...form, minPrice: event.target.value })}
              placeholder="₹ 0"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-300">From date</span>
            <input
              type="date"
              value={form.from}
              onChange={(event) => setForm({ ...form, from: event.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-300">To date</span>
            <input
              type="date"
              value={form.to}
              onChange={(event) => setForm({ ...form, to: event.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="text-sm">
            <span className="mb-1 block text-slate-600 dark:text-slate-300">Max price</span>
            <input
              type="number"
              min={0}
              value={form.maxPrice}
              onChange={(event) => setForm({ ...form, maxPrice: event.target.value })}
              placeholder="₹ 5000"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <CalendarSearch className="h-4 w-4" />
              Search
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </form>
      </section>

      {error && <Banner variant="error">{error}</Banner>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-500 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading events…
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 py-16 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <p className="text-lg font-semibold text-slate-700 dark:text-slate-200">No events found</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try widening your filters or check back soon.
          </p>
        </div>
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </section>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}
