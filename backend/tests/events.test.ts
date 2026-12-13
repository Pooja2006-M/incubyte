import request from 'supertest';
import {
  bearer,
  buildEvent,
  EventPayload,
  futureDate,
  loginAs,
  pastDate,
  seedUser,
  TestContext,
  createTestContext,
} from './helpers/testApp';

describe('Events API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = seedUser(ctx.db, { role: 'admin', email: 'admin@example.com' });
    const user = seedUser(ctx.db, { email: 'user@example.com' });
    adminToken = await loginAs(ctx.app, admin);
    userToken = await loginAs(ctx.app, user);
  });

  afterEach(() => {
    ctx.cleanup();
  });

  async function createEvent(payload: Partial<EventPayload> = {}) {
    const res = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', bearer(adminToken))
      .send(buildEvent(payload));

    return res;
  }

  describe('authorization', () => {
    it('rejects unauthenticated access to the event list', async () => {
      const res = await request(ctx.app).get('/api/events');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects non-admin event creation with 403', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', bearer(userToken))
        .send(buildEvent());

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ADMIN_ONLY');
    });
  });

  describe('POST /api/events', () => {
    it('creates an event as an admin', async () => {
      const payload = buildEvent({
        code: 'ROCK-2026',
        name: 'Rock Night',
        venue: 'Hyderabad Arena',
        category: 'concert',
        price: 1500,
        seatsAvailable: 120,
      });

      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', bearer(adminToken))
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        code: 'ROCK-2026',
        name: 'Rock Night',
        venue: 'Hyderabad Arena',
        category: 'concert',
        price: 1500,
        seatsAvailable: 120,
      });
      expect(res.body.id).toEqual(expect.any(String));
      expect(res.body.dateTime).toBe(payload.dateTime);
    });

    it('rejects a duplicate event code with 409', async () => {
      await createEvent({ code: 'DUP-CODE' });

      const res = await createEvent({ code: 'DUP-CODE' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
    });

    it('treats event codes as case-insensitive', async () => {
      await createEvent({ code: 'MiXeD-Code' });

      const res = await createEvent({ code: 'mixed-code' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
    });

    it('rejects an invalid event payload with 400', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', bearer(adminToken))
        .send({
          code: '',
          name: '',
          venue: '',
          category: 'party',
          dateTime: 'not-a-date',
          price: -5,
          seatsAvailable: 1.5,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events ordered by date', async () => {
      const soon = await createEvent({ name: 'Soon', dateTime: futureDate(10) });
      const later = await createEvent({ name: 'Later', dateTime: futureDate(100) });
      const past = await createEvent({ name: 'Past', dateTime: pastDate(10) });

      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', bearer(userToken));

      expect(res.status).toBe(200);
      expect(res.body.map((event: { name: string }) => event.name)).toEqual([
        soon.body.name,
        later.body.name,
      ]);
      expect(res.body.map((event: { id: string }) => event.id)).not.toContain(past.body.id);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await createEvent({
        code: 'CON-1',
        name: 'Tech Conference',
        venue: 'Bengaluru Hall',
        category: 'conference',
        price: 2000,
        dateTime: futureDate(24),
      });
      await createEvent({
        code: 'SPT-1',
        name: 'Cricket Finals',
        venue: 'Mumbai Stadium',
        category: 'sports',
        price: 800,
        dateTime: futureDate(72),
      });
      await createEvent({
        code: 'THE-1',
        name: 'Classic Theatre',
        venue: 'Delhi Arts',
        category: 'theatre',
        price: 500,
        dateTime: futureDate(120),
      });
    });

    async function search(query: string) {
      return request(ctx.app)
        .get(`/api/events/search${query}`)
        .set('Authorization', bearer(userToken));
    }

    it('filters by name', async () => {
      const res = await search('?name=cricket');

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].name).toBe('Cricket Finals');
    });

    it('filters by venue', async () => {
      const res = await search('?venue=bengaluru');

      expect(res.body).toHaveLength(1);
      expect(res.body[0].venue).toBe('Bengaluru Hall');
    });

    it('filters by category', async () => {
      const res = await search('?category=theatre');

      expect(res.body).toHaveLength(1);
      expect(res.body[0].category).toBe('theatre');
    });

    it('filters by price range', async () => {
      const res = await search('?minPrice=600&maxPrice=1000');

      expect(res.body).toHaveLength(1);
      expect(res.body[0].price).toBe(800);
    });

    it('filters by date range', async () => {
      const from = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
      const to = new Date(Date.now() + 96 * 60 * 60 * 1000).toISOString();

      const res = await search(`?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);

      expect(res.body).toHaveLength(1);
      expect(res.body[0].name).toBe('Cricket Finals');
    });

    it('excludes past events from search results', async () => {
      await createEvent({ code: 'OLD-1', name: 'Old Show', dateTime: pastDate(5) });

      const res = await search('?name=Old');

      expect(res.body).toHaveLength(0);
    });

    it('rejects an invalid category filter with 400', async () => {
      const res = await search('?category=party');

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates event details as an admin', async () => {
      const created = await createEvent({ name: 'Original', price: 1000 });

      const res = await request(ctx.app)
        .put(`/api/events/${created.body.id}`)
        .set('Authorization', bearer(adminToken))
        .send({ name: 'Updated', price: 1250 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Updated', price: 1250 });
    });

    it('rejects updating to a code owned by another event', async () => {
      await createEvent({ code: 'FIRST' });
      const second = await createEvent({ code: 'SECOND' });

      const res = await request(ctx.app)
        .put(`/api/events/${second.body.id}`)
        .set('Authorization', bearer(adminToken))
        .send({ code: 'FIRST' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
    });

    it('allows keeping the current event code', async () => {
      const created = await createEvent({ code: 'KEEP-ME' });

      const res = await request(ctx.app)
        .put(`/api/events/${created.body.id}`)
        .set('Authorization', bearer(adminToken))
        .send({ code: 'KEEP-ME', name: 'Renamed' });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Renamed');
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app)
        .put('/api/events/does-not-exist')
        .set('Authorization', bearer(adminToken))
        .send({ name: 'Ghost' });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
    });

    it('rejects updates from non-admin users', async () => {
      const created = await createEvent();

      const res = await request(ctx.app)
        .put(`/api/events/${created.body.id}`)
        .set('Authorization', bearer(userToken))
        .send({ name: 'Hacked' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event as an admin', async () => {
      const created = await createEvent();

      const res = await request(ctx.app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', bearer(adminToken));

      expect(res.status).toBe(204);

      const list = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', bearer(adminToken));

      expect(list.body.map((event: { id: string }) => event.id)).not.toContain(created.body.id);
    });

    it('returns 404 when deleting an unknown event', async () => {
      const res = await request(ctx.app)
        .delete('/api/events/unknown')
        .set('Authorization', bearer(adminToken));

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('increases available seats as an admin', async () => {
      const created = await createEvent({ seatsAvailable: 10 });

      const res = await request(ctx.app)
        .post(`/api/events/${created.body.id}/add-seats`)
        .set('Authorization', bearer(adminToken))
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it('rejects invalid seat counts without changing availability', async () => {
      const created = await createEvent({ seatsAvailable: 10 });

      const res = await request(ctx.app)
        .post(`/api/events/${created.body.id}/add-seats`)
        .set('Authorization', bearer(adminToken))
        .send({ seats: 2.5 });

      expect(res.status).toBe(400);

      const list = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', bearer(adminToken));

      const event = list.body.find((item: { id: string }) => item.id === created.body.id);
      expect(event.seatsAvailable).toBe(10);
    });

    it('rejects non-admin seat additions', async () => {
      const created = await createEvent();

      const res = await request(ctx.app)
        .post(`/api/events/${created.body.id}/add-seats`)
        .set('Authorization', bearer(userToken))
        .send({ seats: 5 });

      expect(res.status).toBe(403);
    });
  });
});
