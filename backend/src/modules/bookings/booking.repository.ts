import Database from 'better-sqlite3';
import {
  BookingRecord,
  BookingStatus,
  BookingWithEvent,
  EventCategory,
} from '../../types/domain';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  e_code: string;
  e_name: string;
  e_venue: string;
  e_category: EventCategory;
  e_date_time: string;
  e_price: number;
  e_seats_available: number;
  e_created_at: string;
}

export interface CreateBookingData {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

/** Data-access layer for the `bookings` table. */
export class BookingRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: string): BookingRecord | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as
      | BookingRow
      | undefined;
    return row ? mapRow(row) : undefined;
  }

  create(input: CreateBookingData): BookingRecord {
    this.db
      .prepare(
        `INSERT INTO bookings
           (id, user_id, event_id, tickets, total_price, booked_at, status)
         VALUES
           (@id, @userId, @eventId, @tickets, @totalPrice, @bookedAt, @status)`
      )
      .run(input);

    return { ...input };
  }

  listByUser(userId: string): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
           b.*,
           e.code AS e_code,
           e.name AS e_name,
           e.venue AS e_venue,
           e.category AS e_category,
           e.date_time AS e_date_time,
           e.price AS e_price,
           e.seats_available AS e_seats_available,
           e.created_at AS e_created_at
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`
      )
      .all(userId) as BookingWithEventRow[];

    return rows.map(mapRowWithEvent);
  }

  /** Returns true when this call actually transitioned the booking to cancelled. */
  cancel(id: string): boolean {
    const result = this.db
      .prepare(
        `UPDATE bookings SET status = 'cancelled'
         WHERE id = ? AND status = 'confirmed'`
      )
      .run(id);
    return result.changes > 0;
  }
}

function mapRow(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status,
  };
}

function mapRowWithEvent(row: BookingWithEventRow): BookingWithEvent {
  return {
    ...mapRow(row),
    event: {
      id: row.event_id,
      code: row.e_code,
      name: row.e_name,
      venue: row.e_venue,
      category: row.e_category,
      dateTime: row.e_date_time,
      price: row.e_price,
      seatsAvailable: row.e_seats_available,
      createdAt: row.e_created_at,
    },
  };
}
