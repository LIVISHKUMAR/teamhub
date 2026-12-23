import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../app/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { renderWithProviders } from './testUtils';

describe('LoginPage', () => {
  it('shows validation errors for invalid email and empty password', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>,
      '/login'
    );

    const submitBtn = screen.getByRole('button', { name: /login/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/valid email/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  it('validates email format before submitting', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    renderWithProviders(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>,
      '/login'
    );

    await user.type(screen.getByLabelText(/email/i), 'not-an-email');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
