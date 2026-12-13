import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { api } from '../src/lib/api';
import { RegisterPage } from '../src/pages/RegisterPage';

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      register: vi.fn(),
    },
  };
});

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <AuthProvider>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard" element={<h1>Dashboard</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('RegisterPage', () => {
  it('creates an account and redirects to the dashboard', async () => {
    vi.mocked(api.register).mockResolvedValue({
      token: 'new-token',
      user: {
        id: 'user-2',
        name: 'New User',
        email: 'new@example.com',
        role: 'user',
        createdAt: new Date().toISOString(),
      },
    });

    renderRegister();

    await userEvent.type(screen.getByLabelText('Full name'), 'New User');
    await userEvent.type(screen.getByLabelText('Email'), 'new@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(api.register).toHaveBeenCalledWith({
      name: 'New User',
      email: 'new@example.com',
      password: 'Password123!',
    });
  });

  it('blocks short passwords before calling the API', async () => {
    renderRegister();

    await userEvent.type(screen.getByLabelText('Full name'), 'New User');
    await userEvent.type(screen.getByLabelText('Email'), 'new@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 8 characters/i);
    expect(api.register).not.toHaveBeenCalled();
  });
});
