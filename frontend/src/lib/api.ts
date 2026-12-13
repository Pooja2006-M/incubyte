import {
  AuthResponse,
  Booking,
  EventCategory,
  EventItem,
  User,
} from '../types';

const TOKEN_KEY = 'eventticket.token';
const USER_KEY = 'eventticket.user';

export interface StoredSession {
  token: string;
  user: User;
}

export function loadSession(): StoredSession | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  if (!token || !rawUser) {
    return null;
  }

  try {
    return { token, user: JSON.parse(rawUser) as User };
  } catch {
    clearSession();
    return null;
  }
}

export function saveSession(session: StoredSession): void {
  localStorage.setItem(TOKEN_KEY, session.token);
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

/** Error thrown for non-2xx API responses, carrying the backend error code. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ErrorBody {
  error?: { message?: string; code?: string };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`/api${path}`, { ...options, headers });

  if (response.status === 401 && token) {
    // Let the auth provider clear the stale session and route to login.
    window.dispatchEvent(new Event('eventticket:unauthorized'));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const body = (await response.json().catch(() => null)) as (T & ErrorBody) | null;

  if (!response.ok) {
    throw new ApiError(
      body?.error?.message ?? 'Something went wrong. Please try again.',
      response.status,
      body?.error?.code ?? 'UNKNOWN_ERROR'
    );
  }

  return body as T;
}

export interface SearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

function toQueryString(filters: SearchFilters): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }

  const query = params.toString();
  return query ? `?${query}` : '';
}

export interface EventPayload {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export const api = {
  register(input: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request('/auth/register', { method: 'POST', body: JSON.stringify(input) });
  },

  login(input: { email: string; password: string }): Promise<AuthResponse> {
    return request('/auth/login', { method: 'POST', body: JSON.stringify(input) });
  },

  listEvents(): Promise<EventItem[]> {
    return request('/events');
  },

  searchEvents(filters: SearchFilters): Promise<EventItem[]> {
    return request(`/events/search${toQueryString(filters)}`);
  },

  createEvent(input: EventPayload): Promise<EventItem> {
    return request('/events', { method: 'POST', body: JSON.stringify(input) });
  },

  updateEvent(id: string, input: Partial<EventPayload>): Promise<EventItem> {
    return request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(input) });
  },

  deleteEvent(id: string): Promise<void> {
    return request(`/events/${id}`, { method: 'DELETE' });
  },

  addSeats(id: string, seats: number): Promise<EventItem> {
    return request(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
  },

  book(eventId: string, tickets: number): Promise<Booking> {
    return request(`/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
  },

  myBookings(): Promise<Booking[]> {
    return request('/bookings/me');
  },

  cancelBooking(bookingId: string): Promise<Booking> {
    return request(`/bookings/${bookingId}/cancel`, { method: 'POST' });
  },
};
