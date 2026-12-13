import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { BookingModal } from '../src/components/BookingModal';
import { api } from '../src/lib/api';
import { makeBooking, makeEvent } from './fixtures';

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      book: vi.fn(),
    },
  };
});

describe('BookingModal', () => {
  it('books the selected number of tickets', async () => {
    const event = makeEvent({ price: 1500, seatsAvailable: 10 });
    const booking = makeBooking({ event, tickets: 2, totalPrice: 3000 });
    vi.mocked(api.book).mockResolvedValue(booking);

    const onBooked = vi.fn();
    render(<BookingModal event={event} onClose={vi.fn()} onBooked={onBooked} />);

    await userEvent.click(screen.getByRole('button', { name: /increase tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => expect(api.book).toHaveBeenCalledWith(event.id, 2));
    expect(onBooked).toHaveBeenCalledWith(booking);
  });

  it('shows an API error and keeps the modal open', async () => {
    vi.mocked(api.book).mockRejectedValue(new Error('Not enough seats available'));

    render(<BookingModal event={makeEvent()} onClose={vi.fn()} onBooked={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to book tickets/i);
  });

  it('never allows more tickets than the available seats', async () => {
    render(
      <BookingModal event={makeEvent({ seatsAvailable: 1 })} onClose={vi.fn()} onBooked={vi.fn()} />
    );

    expect(screen.getByRole('button', { name: /increase tickets/i })).toBeDisabled();
  });
});
