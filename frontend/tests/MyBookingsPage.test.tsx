import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { api } from '../src/lib/api';
import { MyBookingsPage } from '../src/pages/MyBookingsPage';
import { makeBooking } from './fixtures';

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      myBookings: vi.fn(),
      cancelBooking: vi.fn(),
    },
  };
});

describe('MyBookingsPage', () => {
  it('shows the user bookings and cancels one', async () => {
    const booking = makeBooking();
    vi.mocked(api.myBookings).mockResolvedValue([booking]);
    vi.mocked(api.cancelBooking).mockResolvedValue({ ...booking, status: 'cancelled' });
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Indie Night')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^cancel$/i }));

    await waitFor(() => expect(api.cancelBooking).toHaveBeenCalledWith(booking.id));
  });

  it('does not offer cancellation for already cancelled bookings', async () => {
    vi.mocked(api.myBookings).mockResolvedValue([
      makeBooking({ status: 'cancelled' }),
    ]);

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Indie Night')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^cancel$/i })).not.toBeInTheDocument();
  });

  it('shows an empty state without bookings', async () => {
    vi.mocked(api.myBookings).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });
});
