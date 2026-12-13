import { CalendarDays, Loader2, MapPin, Ticket, TicketX } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banner } from '../components/Banner';
import { api, ApiError } from '../lib/api';
import { formatCurrency, formatDate, formatDateTime, hasStarted } from '../lib/format';
import { Booking } from '../types';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setBookings(await api.myBookings());
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (booking: Booking) => {
    const confirmed = window.confirm(
      `Cancel ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for ${booking.event.name}?`
    );
    if (!confirmed) {
      return;
    }

    setCancellingId(booking.id);
    setError(null);

    try {
      await api.cancelBooking(booking.id);
      setFlash(`Your booking for ${booking.event.name} was cancelled.`);
      await loadBookings();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to cancel this booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My bookings</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Every ticket you have reserved, in one place.
        </p>
      </header>

      {flash && <Banner variant="success">{flash}</Banner>}
      {error && <Banner variant="error">{error}</Banner>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-500 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading your bookings…
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 py-16 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <TicketX className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-lg font-semibold text-slate-700 dark:text-slate-200">
            No bookings yet
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Find something exciting and reserve your seats.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Explore events
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => {
            const cancellable = booking.status === 'confirmed' && !hasStarted(booking.event.dateTime);

            return (
              <li
                key={booking.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {booking.event.name}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-indigo-500" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4 text-indigo-500" />
                      {formatDateTime(booking.event.dateTime)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Ticket className="h-4 w-4 text-indigo-500" />
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Booked on {formatDate(booking.bookedAt)} · Total{' '}
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-wide text-slate-400">Paid</p>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>
                  {cancellable && (
                    <button
                      type="button"
                      onClick={() => void handleCancel(booking)}
                      disabled={cancellingId === booking.id}
                      className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/50"
                    >
                      {cancellingId === booking.id ? 'Cancelling…' : 'Cancel'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
