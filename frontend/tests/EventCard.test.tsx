import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { EventCard } from '../src/components/EventCard';
import { makeEvent, pastIso } from './fixtures';

describe('EventCard', () => {
  it('lets a user book an event with availability', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book tickets/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables booking when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
    expect(screen.getByText(/no seats left/i)).toBeInTheDocument();
  });

  it('disables booking when the event has already started', () => {
    render(<EventCard event={makeEvent({ dateTime: pastIso() })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: /already started/i })).toBeDisabled();
  });

  it('shows the remaining seat count', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 12 })} onBook={vi.fn()} />);

    expect(screen.getByText(/12 seats available/i)).toBeInTheDocument();
  });
});
