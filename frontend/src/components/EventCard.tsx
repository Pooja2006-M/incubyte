import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import { formatCurrency, formatDateTime, hasStarted } from '../lib/format';
import { EventItem } from '../types';

const categoryStyles: Record<EventItem['category'], string> = {
  concert: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950/60 dark:text-fuchsia-300',
  conference: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  sports: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  theatre: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
};

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.seatsAvailable <= 0;
  const started = hasStarted(event.dateTime);
  const disabled = soldOut || started;

  const buttonLabel = soldOut ? 'Sold out' : started ? 'Already started' : 'Book tickets';

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="relative flex h-28 items-end bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 p-4">
        <span
          className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${categoryStyles[event.category]}`}
        >
          {event.category}
        </span>
        <span className="rounded-lg bg-white/15 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-white backdrop-blur">
          {event.code}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="text-base font-semibold leading-snug text-slate-900 dark:text-white">
          {event.name}
        </h3>

        <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
            {event.venue}
          </p>
          <p className="flex items-start gap-2">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
            {formatDateTime(event.dateTime)}
          </p>
          <p className="flex items-start gap-2">
            <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
            {soldOut ? 'No seats left' : `${event.seatsAvailable} seats available`}
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">From</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">
              {formatCurrency(event.price)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBook(event)}
            disabled={disabled}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
