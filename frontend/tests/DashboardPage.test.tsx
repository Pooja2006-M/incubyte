import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { api } from '../src/lib/api';
import { DashboardPage } from '../src/pages/DashboardPage';
import { makeEvent } from './fixtures';

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      listEvents: vi.fn(),
      searchEvents: vi.fn(),
    },
  };
});

describe('DashboardPage', () => {
  it('lists upcoming events', async () => {
    vi.mocked(api.listEvents).mockResolvedValue([makeEvent({ name: 'Indie Night' })]);

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Indie Night')).toBeInTheDocument();
  });

  it('sends the typed search filters to the search endpoint', async () => {
    vi.mocked(api.listEvents).mockResolvedValue([makeEvent()]);
    vi.mocked(api.searchEvents).mockResolvedValue([makeEvent({ name: 'Jazz Evening' })]);

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await screen.findByText('Indie Night');

    await userEvent.type(screen.getByLabelText('Name'), 'jazz');
    await userEvent.click(screen.getByRole('button', { name: /^search$/i }));

    await waitFor(() =>
      expect(api.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'jazz' })
      )
    );
    expect(await screen.findByText('Jazz Evening')).toBeInTheDocument();
  });

  it('shows an empty state when no events match', async () => {
    vi.mocked(api.listEvents).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });
});
