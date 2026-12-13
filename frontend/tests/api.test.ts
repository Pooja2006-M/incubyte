import { vi } from 'vitest';
import {
  api,
  ApiError,
  clearSession,
  loadSession,
  saveSession,
} from '../src/lib/api';
import { demoUser } from './fixtures';

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api client', () => {
  it('attaches the stored bearer token', async () => {
    saveSession({ token: 'jwt-123', user: demoUser });
    fetchMock.mockResolvedValue(jsonResponse([]));

    await api.listEvents();

    const [, options] = fetchMock.mock.calls[0];
    expect(fetchMock).toHaveBeenCalledWith('/api/events', expect.anything());
    expect((options.headers as Headers).get('Authorization')).toBe('Bearer jwt-123');
  });

  it('maps backend errors to ApiError with status and code', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { message: 'Not enough seats available', code: 'NOT_ENOUGH_SEATS' } }, 400)
    );

    await expect(api.book('event-1', 5)).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      code: 'NOT_ENOUGH_SEATS',
      message: 'Not enough seats available',
    });
  });

  it('returns undefined for 204 responses', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204, json: async () => null } as Response);

    await expect(api.deleteEvent('event-1')).resolves.toBeUndefined();
  });

  it('builds a search query and omits empty filters', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));

    await api.searchEvents({ name: 'jazz', venue: '', category: '', minPrice: '100' });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?name=jazz&minPrice=100');
  });

  it('announces expired sessions when a request returns 401', async () => {
    saveSession({ token: 'stale-token', user: demoUser });
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { message: 'Invalid token', code: 'INVALID_TOKEN' } }, 401)
    );
    const listener = vi.fn();
    window.addEventListener('eventticket:unauthorized', listener);

    await expect(api.myBookings()).rejects.toBeInstanceOf(ApiError);

    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener('eventticket:unauthorized', listener);
  });
});

describe('session storage', () => {
  it('round-trips and clears the session', () => {
    saveSession({ token: 'jwt-123', user: demoUser });
    expect(loadSession()).toEqual({ token: 'jwt-123', user: demoUser });

    clearSession();
    expect(loadSession()).toBeNull();
  });

  it('drops a corrupted stored user', () => {
    localStorage.setItem('eventticket.token', 'jwt-123');
    localStorage.setItem('eventticket.user', '{not-json');

    expect(loadSession()).toBeNull();
    expect(localStorage.getItem('eventticket.token')).toBeNull();
  });
});
