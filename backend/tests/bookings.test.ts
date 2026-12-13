import request from 'supertest';
import {
  bearer,
  buildEvent,
  createTestContext,
  EventPayload,
  futureDate,
  loginAs,
  pastDate,
  seedUser,
  SeededUser,
  TestContext,
} from './helpers/testApp';

describe('Bookings API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let alice: SeededUser;
  let aliceToken: string;
  let bobToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = seedUser(ctx.db, { role: 'admin', email: 'admin@example.com' });
    alice = seedUser(ctx.db, { email: 'alice@example.com' });
    const bob = seedUser(ctx.db, { email: 'bob@example.com' });
    adminToken = await loginAs(ctx.app, admin);
    aliceToken = await loginAs(ctx.app, alice);
    bobToken = await loginAs(ctx.app, bob);
  });

  afterEach(() => {
    ctx.cleanup();
  });

  async function createEvent(payload: Partial<EventPayload> = {}) {
    const res = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', bearer(adminToken))
      .send(buildEvent(payload));

    return res.body as { id: string; price: number; seatsAvailable: number };
  }

  function book(eventId: string, tickets: unknown, token = aliceToken) {
    return request(ctx.app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', bearer(token))
      .send({ tickets });
  }

  function cancel(bookingId: string, token = aliceToken) {
    return request(ctx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', bearer(token));
  }

  async function seatsOf(eventId: string): Promise<number> {
    // Read straight from the database so past events (hidden from the
    // upcoming-only API) are still observable in assertions.
    const row = ctx.db
      .prepare('SELECT seats_available FROM events WHERE id = ?')
      .get(eventId) as { seats_available: number };
    return row.seats_available;
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets and decreases availability', async () => {
      const event = await createEvent({ price: 1500, seatsAvailable: 10 });

      const res = await book(event.id, 2);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventId: event.id,
        tickets: 2,
        totalPrice: 3000,
        status: 'confirmed',
      });
      expect(res.body.id).toEqual(expect.any(String));
      expect(res.body.bookedAt).toEqual(expect.any(String));
      expect(await seatsOf(event.id)).toBe(8);
    });

    it('requires authentication', async () => {
      const event = await createEvent();

      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .send({ tickets: 1 });

      expect(res.status).toBe(401);
    });

    it.each([0, -1, 1.5])(
      'rejects invalid ticket count %p without changing availability',
      async (tickets) => {
        const event = await createEvent({ seatsAvailable: 10 });

        const res = await book(event.id, tickets);

        expect(res.status).toBe(400);
        expect(await seatsOf(event.id)).toBe(10);
      }
    );

    it('rejects booking more tickets than available without changing availability', async () => {
      const event = await createEvent({ seatsAvailable: 3 });

      const res = await book(event.id, 4);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('NOT_ENOUGH_SEATS');
      expect(await seatsOf(event.id)).toBe(3);
    });

    it('allows booking the last remaining seats', async () => {
      const event = await createEvent({ seatsAvailable: 3 });

      const res = await book(event.id, 3);

      expect(res.status).toBe(201);
      expect(await seatsOf(event.id)).toBe(0);
    });

    it('rejects booking an event that has already started', async () => {
      const event = await createEvent({ dateTime: pastDate(1) });

      const res = await book(event.id, 1);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_PAST');
      expect(await seatsOf(event.id)).toBe(100);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await book('missing-event', 1);

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
    });
  });

  describe('GET /api/bookings/me', () => {
    it('lists only the current user bookings with event details', async () => {
      const event = await createEvent({ name: 'Jazz Evening', price: 900 });
      const aliceBooking = await book(event.id, 2);
      await book(event.id, 1, bobToken);

      const res = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', bearer(aliceToken));

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].id).toBe(aliceBooking.body.id);
      expect(res.body[0].event).toMatchObject({ id: event.id, name: 'Jazz Evening' });
      expect(res.body[0].tickets).toBe(2);
    });

    it('returns an empty list for a user with no bookings', async () => {
      const res = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', bearer(aliceToken));

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('requires authentication', async () => {
      const res = await request(ctx.app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels the owner booking and returns seats to availability', async () => {
      const event = await createEvent({ seatsAvailable: 10 });
      const booking = await book(event.id, 3);

      const res = await cancel(booking.body.id);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('cancelled');
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('rejects cancellation by another user', async () => {
      const event = await createEvent();
      const booking = await book(event.id, 2);

      const res = await cancel(booking.body.id, bobToken);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
      expect(await seatsOf(event.id)).toBe(98);
    });

    it('rejects cancelling a booking twice', async () => {
      const event = await createEvent();
      const booking = await book(event.id, 2);
      await cancel(booking.body.id);

      const res = await cancel(booking.body.id);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ALREADY_CANCELLED');
      expect(await seatsOf(event.id)).toBe(100);
    });

    it('rejects cancelling after the event has started', async () => {
      const event = await createEvent();
      const booking = await book(event.id, 2);

      ctx.db
        .prepare('UPDATE events SET date_time = ? WHERE id = ?')
        .run(pastDate(1), event.id);

      const res = await cancel(booking.body.id);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
      expect(await seatsOf(event.id)).toBe(98);
    });

    it('returns 404 for an unknown booking', async () => {
      const res = await cancel('missing-booking');

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('BOOKING_NOT_FOUND');
    });
  });
});
