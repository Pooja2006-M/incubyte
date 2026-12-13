import { Booking, EventItem, User } from '../src/types';

export function futureIso(hoursFromNow = 48): string {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
}

export function pastIso(hoursAgo = 48): string {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

export function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 'event-1',
    code: 'CONC-001',
    name: 'Indie Night',
    venue: 'Hyderabad Arena',
    category: 'concert',
    dateTime: futureIso(),
    price: 1500,
    seatsAvailable: 25,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  const event = overrides.event ?? makeEvent();
  return {
    id: 'booking-1',
    userId: 'user-1',
    eventId: event.id,
    tickets: 2,
    totalPrice: 3000,
    bookedAt: new Date().toISOString(),
    status: 'confirmed',
    event,
    ...overrides,
  };
}

export const demoUser: User = {
  id: 'user-1',
  name: 'Asha Rao',
  email: 'asha@example.com',
  role: 'user',
  createdAt: new Date().toISOString(),
};

export const demoAdmin: User = {
  ...demoUser,
  id: 'admin-1',
  name: 'System Admin',
  email: 'admin@events.local',
  role: 'admin',
};

/** Seeds the same localStorage session shape the app writes on login. */
export function seedSession(user: User = demoUser): void {
  localStorage.setItem('eventticket.token', 'test-token');
  localStorage.setItem('eventticket.user', JSON.stringify(user));
}
