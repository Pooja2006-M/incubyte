import {
  CalendarPlus,
  Loader2,
  Pencil,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { FormEvent, ReactNode, useCallback, useEffect, useState } from 'react';
import { Banner } from '../components/Banner';
import { Modal } from '../components/Modal';
import { api, ApiError, EventPayload } from '../lib/api';
import { formatCurrency, formatDateTime, toDateTimeLocalValue } from '../lib/format';
import { EVENT_CATEGORIES, EventCategory, EventItem } from '../types';

interface EventFormState {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: string;
  seatsAvailable: string;
}

type FormMode = { mode: 'create' } | { mode: 'edit'; event: EventItem };

const emptyForm: EventFormState = {
  code: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  price: '',
  seatsAvailable: '',
};

function toFormState(event: EventItem): EventFormState {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: toDateTimeLocalValue(event.dateTime),
    price: String(event.price),
    seatsAvailable: String(event.seatsAvailable),
  };
}

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<FormMode | null>(null);
  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEvents(await api.listEvents());
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleDelete = async (event: EventItem) => {
    if (!window.confirm(`Delete "${event.name}"? This also removes its bookings.`)) {
      return;
    }

    setError(null);
    try {
      await api.deleteEvent(event.id);
      setFlash(`"${event.name}" was deleted.`);
      await loadEvents();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to delete this event.');
    }
  };

  const handleSaved = async (message: string) => {
    setFormMode(null);
    setFlash(message);
    await loadEvents();
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Manage events</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create events, publish updates, and top up seat inventory.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormMode({ mode: 'create' })}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <CalendarPlus className="h-4 w-4" />
          Add event
        </button>
      </header>

      {flash && <Banner variant="success">{flash}</Banner>}
      {error && <Banner variant="error">{error}</Banner>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-500 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading events…
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 py-16 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <p className="text-lg font-semibold text-slate-700 dark:text-slate-200">
            No upcoming events
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create your first event to open bookings.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Event</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Seats</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {events.map((event) => (
                  <tr key={event.id} className="align-top">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{event.name}</p>
                      <p className="mt-0.5 text-xs uppercase tracking-wide text-slate-400">
                        {event.code} · {event.category}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{event.venue}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600 dark:text-slate-300">
                      {formatDateTime(event.dateTime)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600 dark:text-slate-300">
                      {formatCurrency(event.price)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-700 dark:text-slate-200">
                      {event.seatsAvailable}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSeatTarget(event)}
                          title="Add seats"
                          aria-label={`Add seats to ${event.name}`}
                          className="rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                        >
                          <PlusCircle className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormMode({ mode: 'edit', event })}
                          title="Edit event"
                          aria-label={`Edit ${event.name}`}
                          className="rounded-lg p-2 text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(event)}
                          title="Delete event"
                          aria-label={`Delete ${event.name}`}
                          className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formMode && (
        <Modal
          title={formMode.mode === 'create' ? 'Add a new event' : 'Update event'}
          subtitle={
            formMode.mode === 'create'
              ? 'Publish a new experience for attendees.'
              : `Editing ${formMode.event.name}`
          }
          onClose={() => setFormMode(null)}
          testId="event-form-modal"
        >
          <EventForm
            initial={formMode.mode === 'edit' ? toFormState(formMode.event) : emptyForm}
            mode={formMode.mode}
            eventId={formMode.mode === 'edit' ? formMode.event.id : undefined}
            onCancel={() => setFormMode(null)}
            onSaved={handleSaved}
          />
        </Modal>
      )}

      {seatTarget && (
        <AddSeatsModal
          event={seatTarget}
          onClose={() => setSeatTarget(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}

function EventForm({
  initial,
  mode,
  eventId,
  onCancel,
  onSaved,
}: {
  initial: EventFormState;
  mode: 'create' | 'edit';
  eventId?: string;
  onCancel: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const [form, setForm] = useState<EventFormState>(initial);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (patch: Partial<EventFormState>) => setForm({ ...form, ...patch });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const payload: EventPayload = {
      code: form.code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      price: Number(form.price),
      seatsAvailable: Number(form.seatsAvailable),
    };

    setSubmitting(true);
    try {
      if (mode === 'create') {
        await api.createEvent(payload);
        await onSaved(`"${payload.name}" was created.`);
      } else if (eventId) {
        await api.updateEvent(eventId, payload);
        await onSaved(`"${payload.name}" was updated.`);
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to save the event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Banner variant="error">{error}</Banner>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Event code">
          <input
            required
            value={form.code}
            onChange={(event) => update({ code: event.target.value })}
            placeholder="CONC-001"
            className={inputClass}
          />
        </Field>

        <Field label="Category">
          <select
            value={form.category}
            onChange={(event) => update({ category: event.target.value as EventCategory })}
            className={`${inputClass} capitalize`}
          >
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category} className="capitalize">
                {category}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Event name">
        <input
          required
          minLength={2}
          value={form.name}
          onChange={(event) => update({ name: event.target.value })}
          placeholder="Arijit Singh Live"
          className={inputClass}
        />
      </Field>

      <Field label="Venue">
        <input
          required
          minLength={2}
          value={form.venue}
          onChange={(event) => update({ venue: event.target.value })}
          placeholder="Gachibowli Indoor Stadium, Hyderabad"
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date and time">
          <input
            required
            type="datetime-local"
            value={form.dateTime}
            onChange={(event) => update({ dateTime: event.target.value })}
            className={inputClass}
          />
        </Field>

        <Field label="Ticket price (₹)">
          <input
            required
            type="number"
            min={0}
            step="0.01"
            value={form.price}
            onChange={(event) => update({ price: event.target.value })}
            placeholder="2499"
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Seats available">
        <input
          required
          type="number"
          min={0}
          step={1}
          value={form.seatsAvailable}
          onChange={(event) => update({ seatsAvailable: event.target.value })}
          placeholder="500"
          className={inputClass}
        />
      </Field>

      <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70"
        >
          {submitting ? 'Saving…' : mode === 'create' ? 'Create event' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

function AddSeatsModal({
  event,
  onClose,
  onSaved,
}: {
  event: EventItem;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const [seats, setSeats] = useState('50');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await api.addSeats(event.id, Number(seats));
      await onSaved(`Added ${seats} seats to "${event.name}".`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to add seats.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Add seats"
      subtitle={`${event.name} currently has ${event.seatsAvailable} seats available.`}
      onClose={onClose}
      testId="add-seats-modal"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Banner variant="error">{error}</Banner>}

        <Field label="Seats to add">
          <input
            required
            type="number"
            min={1}
            step={1}
            value={seats}
            onChange={(changeEvent) => setSeats(changeEvent.target.value)}
            className={inputClass}
          />
        </Field>

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

const inputClass =
  'mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="font-medium text-slate-700 dark:text-slate-200">{label}</span>
      {children}
    </label>
  );
}
