import Database from 'better-sqlite3';
import { EventCategory, EventRecord } from '../../types/domain';

interface EventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  date_time: string;
  price: number;
  seats_available: number;
  created_at: string;
}

export interface CreateEventData {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number;
  seatsAvailable: number;
  createdAt: string;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

/** Data-access layer for the `events` table. */
export class EventRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: string): EventRecord | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as
      | EventRow
      | undefined;
    return row ? mapRow(row) : undefined;
  }

  findByCode(code: string): EventRecord | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as
      | EventRow
      | undefined;
    return row ? mapRow(row) : undefined;
  }

  listUpcoming(now: string): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(now) as EventRow[];
    return rows.map(mapRow);
  }

  search(filters: EventFilters, now: string): EventRecord[] {
    const clauses = ['date_time > @now'];
    const params: Record<string, string | number> = { now };

    if (filters.name) {
      clauses.push('LOWER(name) LIKE @name');
      params.name = `%${filters.name.toLowerCase()}%`;
    }

    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE @venue');
      params.venue = `%${filters.venue.toLowerCase()}%`;
    }

    if (filters.category) {
      clauses.push('category = @category');
      params.category = filters.category;
    }

    if (filters.from) {
      clauses.push('date_time >= @from');
      params.from = filters.from;
    }

    if (filters.to) {
      clauses.push('date_time <= @to');
      params.to = filters.to;
    }

    if (filters.minPrice !== undefined) {
      clauses.push('price >= @minPrice');
      params.minPrice = filters.minPrice;
    }

    if (filters.maxPrice !== undefined) {
      clauses.push('price <= @maxPrice');
      params.maxPrice = filters.maxPrice;
    }

    const rows = this.db
      .prepare(
        `SELECT * FROM events
         WHERE ${clauses.join(' AND ')}
         ORDER BY date_time ASC`
      )
      .all(params) as EventRow[];

    return rows.map(mapRow);
  }

  create(input: CreateEventData): EventRecord {
    this.db
      .prepare(
        `INSERT INTO events
           (id, code, name, venue, category, date_time, price, seats_available, created_at)
         VALUES
           (@id, @code, @name, @venue, @category, @dateTime, @price, @seatsAvailable, @createdAt)`
      )
      .run(input);

    return { ...input };
  }

  update(id: string, patch: Partial<Omit<CreateEventData, 'id' | 'createdAt'>>): EventRecord | undefined {
    const columns: Record<keyof typeof patch, string> = {
      code: 'code',
      name: 'name',
      venue: 'venue',
      category: 'category',
      dateTime: 'date_time',
      price: 'price',
      seatsAvailable: 'seats_available',
    };

    const assignments: string[] = [];
    const params: Record<string, string | number> = { id };

    for (const key of Object.keys(patch) as Array<keyof typeof patch>) {
      const value = patch[key];
      if (value === undefined) {
        continue;
      }
      assignments.push(`${columns[key]} = @${key}`);
      params[key] = value;
    }

    if (assignments.length > 0) {
      this.db
        .prepare(`UPDATE events SET ${assignments.join(', ')} WHERE id = @id`)
        .run(params);
    }

    return this.findById(id);
  }

  delete(id: string): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  addSeats(id: string, seats: number): EventRecord | undefined {
    this.db
      .prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?')
      .run(seats, id);
    return this.findById(id);
  }
}

function mapRow(row: EventRow): EventRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    price: row.price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
  };
}
