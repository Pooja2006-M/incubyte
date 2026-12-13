import bcrypt from 'bcrypt';
import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { Application } from 'express';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createDatabase } from '../../src/db/database';

export interface TestContext {
  app: Application;
  db: Database.Database;
  cleanup: () => void;
}

/**
 * Builds an isolated application instance backed by a throwaway on-disk
 * SQLite database, so every test suite exercises the real database engine
 * without sharing state with other suites.
 */
export function createTestContext(): TestContext {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-test-'));
  const db = createDatabase(path.join(dir, 'test.db'));
  const app = createApp(db);

  return {
    app,
    db,
    cleanup: () => {
      db.close();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

export interface SeededUser {
  id: string;
  email: string;
  password: string;
  role: 'user' | 'admin';
}

/**
 * Inserts a user directly, bypassing the public registration endpoint.
 * Useful for creating admin accounts, which cannot be self-registered.
 */
export function seedUser(
  db: Database.Database,
  overrides: Partial<SeededUser> = {}
): SeededUser {
  const user: SeededUser = {
    id: randomUUID(),
    email: overrides.email ?? `user-${randomUUID()}@example.com`,
    password: overrides.password ?? 'Password123!',
    role: overrides.role ?? 'user',
  };

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    user.id,
    'Seed User',
    user.email,
    bcrypt.hashSync(user.password, 4),
    user.role,
    new Date().toISOString()
  );

  return user;
}

/** Logs a seeded user in through the real API and returns its access token. */
export async function loginAs(app: Application, user: SeededUser): Promise<string> {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password: user.password });

  if (res.status !== 200) {
    throw new Error(`Login failed for ${user.email}: ${res.status} ${JSON.stringify(res.body)}`);
  }

  return res.body.token as string;
}

export function bearer(token: string): string {
  return `Bearer ${token}`;
}

export function futureDate(hoursFromNow = 48): string {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
}

export function pastDate(hoursAgo = 48): string {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

export interface EventPayload {
  code: string;
  name: string;
  venue: string;
  category: 'concert' | 'conference' | 'sports' | 'theatre';
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export function buildEvent(overrides: Partial<EventPayload> = {}): EventPayload {
  const suffix = randomUUID().slice(0, 8).toUpperCase();
  return {
    code: `EVT-${suffix}`,
    name: 'Rock Night Live',
    venue: 'Hyderabad Arena',
    category: 'concert',
    dateTime: futureDate(),
    price: 1500,
    seatsAvailable: 100,
    ...overrides,
  };
}
