import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { api } from '../src/lib/api';
import { AdminEventsPage } from '../src/pages/AdminEventsPage';
import { makeEvent } from './fixtures';

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      listEvents: vi.fn(),
      createEvent: vi.fn(),
    },
  };
});

describe('AdminEventsPage', () => {
  it('creates an event from the admin form', async () => {
    vi.mocked(api.listEvents).mockResolvedValue([]);
    vi.mocked(api.createEvent).mockResolvedValue(makeEvent({ name: 'New Show' }));

    render(
      <MemoryRouter>
        <AdminEventsPage />
      </MemoryRouter>
    );

    await userEvent.click(await screen.findByRole('button', { name: /add event/i }));

    await userEvent.type(screen.getByLabelText('Event code'), 'NEW-1');
    await userEvent.type(screen.getByLabelText('Event name'), 'New Show');
    await userEvent.type(screen.getByLabelText('Venue'), 'Delhi Arena');
    fireEvent.change(screen.getByLabelText('Date and time'), {
      target: { value: '2030-01-15T18:30' },
    });
    await userEvent.type(screen.getByLabelText(/ticket price/i), '1200');
    await userEvent.type(screen.getByLabelText(/seats available/i), '80');

    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() =>
      expect(api.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'NEW-1',
          name: 'New Show',
          venue: 'Delhi Arena',
          price: 1200,
          seatsAvailable: 80,
        })
      )
    );
  });

  it('lists events with management actions', async () => {
    vi.mocked(api.listEvents).mockResolvedValue([makeEvent({ name: 'Indie Night' })]);

    render(
      <MemoryRouter>
        <AdminEventsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Indie Night')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit indie night/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete indie night/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add seats to indie night/i })).toBeInTheDocument();
  });
});
