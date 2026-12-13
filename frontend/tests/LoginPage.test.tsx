import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { api } from '../src/lib/api';
import { LoginPage } from '../src/pages/LoginPage';

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      login: vi.fn(),
    },
  };
});

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<h1>Dashboard</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  it('signs in and redirects to the dashboard', async () => {
    vi.mocked(api.login).mockResolvedValue({
      token: 'jwt-token',
      user: {
        id: 'user-1',
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'user',
        createdAt: new Date().toISOString(),
      },
    });

    renderLogin();

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(api.login).toHaveBeenCalledWith({
      email: 'asha@example.com',
      password: 'Password123!',
    });
    expect(localStorage.getItem('eventticket.token')).toBe('jwt-token');
  });

  it('shows the API error for bad credentials', async () => {
    vi.mocked(api.login).mockRejectedValue(new Error('Invalid email or password'));

    renderLogin();

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to sign in/i);
  });
});
