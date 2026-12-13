import { Minus, Plus, Ticket } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { formatCurrency, formatDateTime } from '../lib/format';
import { Booking, EventItem } from '../types';
import { Banner } from './Banner';
import { Modal } from './Modal';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const maxTickets = Math.max(1, event.seatsAvailable);
  const total = event.price * tickets;

  const updateTickets = (next: number) => {
    setTickets(Math.max(1, Math.min(maxTickets, Math.trunc(next) || 1)));
  };

  const handleSubmit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const booking = await api.book(event.id, tickets);
      onBooked(booking);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to book tickets right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Book your tickets"
      subtitle={`${event.name} · ${formatDateTime(event.dateTime)}`}
      onClose={onClose}
      testId="booking-modal"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800/60">
          <p className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Ticket className="h-4 w-4 text-indigo-500" />
            {formatCurrency(event.price)} per ticket · {event.seatsAvailable} seats left
          </p>
        </div>

        <div>
          <label htmlFor="ticket-count" className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Number of tickets
          </label>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              aria-label="Decrease tickets"
              onClick={() => updateTickets(tickets - 1)}
              disabled={tickets <= 1}
              className="rounded-lg border border-slate-300 p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={maxTickets}
              value={tickets}
              onChange={(changeEvent) => updateTickets(Number(changeEvent.target.value))}
              className="w-20 rounded-lg border border-slate-300 px-3 py-2 text-center text-lg font-semibold focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="button"
              aria-label="Increase tickets"
              onClick={() => updateTickets(tickets + 1)}
              disabled={tickets >= maxTickets}
              className="rounded-lg border border-slate-300 p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {error && <Banner variant="error">{error}</Banner>}

        <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">Total</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">{formatCurrency(total)}</p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
