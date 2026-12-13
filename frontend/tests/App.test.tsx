import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../src/App';
import { api } from '../src/lib/api';
import { demoUser, makeEvent, seedSession } from './fixtures';

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      listEvents: vi.fn(),
      myBookings: vi.fn(),
    },
  };
});

describe('App routing', () => {
  it('redirects anonymous visitors to the login screen', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('renders the dashboard with upcoming events for a signed-in user', async () => {
    seedSession(demoUser);
    vi.mocked(api.listEvents).mockResolvedValue([makeEvent({ name: 'Indie Night' })]);

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Indie Night')).toBeInTheDocument();
    expect(screen.getByText(/sign out/i)).toBeInTheDocument();
  });

  it('redirects non-admin users away from the admin screen', async () => {
    seedSession(demoUser);
    vi.mocked(api.listEvents).mockResolvedValue([]);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /find your next unforgettable experience/i })
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /manage events/i })).not.toBeInTheDocument();
  });
});
