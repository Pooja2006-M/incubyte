import request from 'supertest';
import { seedUser, TestContext, createTestContext } from './helpers/testApp';

describe('Auth API', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a token with a safe user payload', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Asha Rao',
        email: 'asha@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'user',
      });
      expect(res.body.user.id).toEqual(expect.any(String));
      expect(res.body.user).not.toHaveProperty('password');
      expect(res.body.user).not.toHaveProperty('passwordHash');
    });

    it('persists the user with a hashed password', async () => {
      await request(ctx.app).post('/api/auth/register').send({
        name: 'Asha Rao',
        email: 'asha@example.com',
        password: 'Password123!',
      });

      const row = ctx.db
        .prepare('SELECT password_hash FROM users WHERE email = ?')
        .get('asha@example.com') as { password_hash: string };

      expect(row.password_hash).toBeDefined();
      expect(row.password_hash).not.toBe('Password123!');
    });

    it('rejects a duplicate email with 409', async () => {
      seedUser(ctx.db, { email: 'taken@example.com' });

      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Someone Else',
        email: 'taken@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_TAKEN');
    });

    it('rejects an invalid payload with 400 and a validation error', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: 'short',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('never allows self-registration as an admin', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns a token for valid credentials', async () => {
      seedUser(ctx.db, { email: 'login@example.com', password: 'Password123!' });

      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'login@example.com', password: 'Password123!' });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe('login@example.com');
    });

    it('rejects a wrong password with 401', async () => {
      seedUser(ctx.db, { email: 'login@example.com', password: 'Password123!' });

      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'login@example.com', password: 'WrongPassword!' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects an unknown email with 401', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'missing@example.com', password: 'Password123!' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });
});
