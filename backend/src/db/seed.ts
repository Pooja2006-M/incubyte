import bcrypt from 'bcrypt';
import Database from 'better-sqlite3';
import { env } from '../config/env';
import { EventCategory } from '../types/domain';
import { EventRepository } from '../modules/events/event.repository';
import { UserRepository } from '../modules/users/user.repository';
import { generateId } from '../utils/id';
import { createDatabase } from './database';

/**
 * Makes sure the configured administrator account exists.
 * Safe to call on every boot: it only inserts when the email is missing.
 */
export function ensureAdminUser(db: Database.Database): void {
  const users = new UserRepository(db);
  if (users.findByEmail(env.adminEmail)) {
    return;
  }

  users.create({
    id: generateId(),
    name: env.adminName,
    email: env.adminEmail,
    passwordHash: bcrypt.hashSync(env.adminPassword, 10),
    role: 'admin',
    createdAt: new Date().toISOString(),
  });
}

const SAMPLE_EVENTS: Array<{
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  daysFromNow: number;
  price: number;
  seatsAvailable: number;
}> = [
  {
    code: 'CONC-001',
    name: 'Arijit Singh Live',
    venue: 'Gachibowli Indoor Stadium, Hyderabad',
    category: 'concert',
    daysFromNow: 14,
    price: 2499,
    seatsAvailable: 500,
  },
  {
    code: 'CONF-001',
    name: 'React India Conference',
    venue: 'Novotel Convention Centre, Goa',
    category: 'conference',
    daysFromNow: 30,
    price: 4999,
    seatsAvailable: 250,
  },
  {
    code: 'SPRT-001',
    name: 'India vs Australia — T20',
    venue: 'M. Chinnaswamy Stadium, Bengaluru',
    category: 'sports',
    daysFromNow: 7,
    price: 1799,
    seatsAvailable: 1200,
  },
  {
    code: 'THTR-001',
    name: 'Mughal-e-Azam: The Musical',
    venue: 'Shilpakala Vedika, Hyderabad',
    category: 'theatre',
    daysFromNow: 21,
    price: 1299,
    seatsAvailable: 300,
  },
  {
    code: 'CONC-002',
    name: 'Sunburn Arena ft. DJ Snake',
    venue: 'Phoenix Marketcity Grounds, Pune',
    category: 'concert',
    daysFromNow: 45,
    price: 1999,
    seatsAvailable: 800,
  },
  {
    code: 'CONF-002',
    name: 'AI Summit 2026',
    venue: 'Hyderabad International Convention Centre',
    category: 'conference',
    daysFromNow: 60,
    price: 3499,
    seatsAvailable: 400,
  },
];

/** Adds demo events for local development if the table is empty. */
export function seedSampleEvents(db: Database.Database): void {
  const { total } = db
    .prepare('SELECT COUNT(*) AS total FROM events')
    .get() as { total: number };

  if (total > 0) {
    return;
  }

  const events = new EventRepository(db);
  const now = new Date();

  for (const sample of SAMPLE_EVENTS) {
    const date = new Date(now.getTime() + sample.daysFromNow * 24 * 60 * 60 * 1000);
    events.create({
      id: generateId(),
      code: sample.code,
      name: sample.name,
      venue: sample.venue,
      category: sample.category,
      dateTime: date.toISOString(),
      price: sample.price,
      seatsAvailable: sample.seatsAvailable,
      createdAt: now.toISOString(),
    });
  }
}

/** CLI entry point: `npm run seed`. */
async function main(): Promise<void> {
  const db = createDatabase();
  ensureAdminUser(db);
  seedSampleEvents(db);
  console.log(`Seeded database at ${db.name}`);
  console.log(`Admin login: ${env.adminEmail} / ${env.adminPassword}`);
  db.close();
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
