import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext';
import { HomePage } from '../src/pages/HomePage';
import { demoUser, seedSession } from './fixtures';

function renderHome() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <HomePage />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('HomePage', () => {
  it('introduces the product and links to sign in and registration', () => {
    renderHome();

    expect(
      screen.getByRole('heading', { name: /book unforgettable events in seconds/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create account/i })).toHaveAttribute(
      'href',
      '/register'
    );
    expect(screen.getAllByRole('link', { name: /sign in/i })[0]).toHaveAttribute('href', '/login');
  });

  it('points signed-in visitors at the dashboard instead of registration', () => {
    seedSession(demoUser);

    renderHome();

    expect(screen.getAllByRole('link', { name: /go to dashboard/i })[0]).toHaveAttribute(
      'href',
      '/dashboard'
    );
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard');
    expect(screen.queryByRole('link', { name: /create account/i })).not.toBeInTheDocument();
  });
});
