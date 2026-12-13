import Database from 'better-sqlite3';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/AppError';
import { BookingRecord, BookingWithEvent } from '../../types/domain';
import { generateId } from '../../utils/id';
import { EventRepository } from '../events/event.repository';
import { BookTicketsInput } from './booking.schema';
import { BookingRepository } from './booking.repository';

/**
 * Booking business rules: seat ledger integrity, ownership, and
 * event-start guards. Seat mutations and booking writes run inside a single
 * SQLite transaction so availability can never drift.
 */
export class BookingService {
  constructor(
    private readonly db: Database.Database,
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository
  ) {}

  book(userId: string, eventId: string, input: BookTicketsInput): BookingWithEvent {
    const event = this.events.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    if (hasStarted(event.dateTime)) {
      throw new BadRequestError('Event has already started', 'EVENT_PAST');
    }

    if (input.tickets > event.seatsAvailable) {
      throw new BadRequestError('Not enough seats available', 'NOT_ENOUGH_SEATS');
    }

    const createBooking = this.db.transaction((): BookingRecord => {
      // Conditional update keeps the ledger correct even with concurrent requests.
      const seatsChanged = this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available - ?
           WHERE id = ? AND seats_available >= ?`
        )
        .run(input.tickets, eventId, input.tickets);

      if (seatsChanged.changes === 0) {
        throw new BadRequestError('Not enough seats available', 'NOT_ENOUGH_SEATS');
      }

      return this.bookings.create({
        id: generateId(),
        userId,
        eventId,
        tickets: input.tickets,
        totalPrice: roundCurrency(event.price * input.tickets),
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
      });
    });

    const booking = createBooking();
    return this.withCurrentEvent(booking);
  }

  listForUser(userId: string): BookingWithEvent[] {
    return this.bookings.listByUser(userId);
  }

  cancel(userId: string, bookingId: string): BookingWithEvent {
    const booking = this.bookings.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings', 'FORBIDDEN');
    }

    if (booking.status === 'cancelled') {
      throw new ConflictError('Booking is already cancelled', 'ALREADY_CANCELLED');
    }

    const event = this.events.findById(booking.eventId);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    if (hasStarted(event.dateTime)) {
      throw new BadRequestError(
        'Cannot cancel a booking after the event has started',
        'EVENT_ALREADY_STARTED'
      );
    }

    const cancelBooking = this.db.transaction(() => {
      const cancelled = this.bookings.cancel(booking.id);
      if (!cancelled) {
        throw new ConflictError('Booking is already cancelled', 'ALREADY_CANCELLED');
      }

      this.db
        .prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?')
        .run(booking.tickets, booking.eventId);

      return this.bookings.findById(booking.id)!;
    });

    return this.withCurrentEvent(cancelBooking());
  }

  private withCurrentEvent(booking: BookingRecord): BookingWithEvent {
    const event = this.events.findById(booking.eventId);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return { ...booking, event };
  }
}

function hasStarted(dateTime: string): boolean {
  return new Date(dateTime).getTime() <= Date.now();
}

function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}
