import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { WelcomePage } from '../components/SystemPages';

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

describe('public landing page', () => {
  it('presents the hospital home page and entry points for all portal roles', () => {
    render(
      <MemoryRouter>
        <WelcomePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /hospital management system/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Portal Logins' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Patient' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Doctor' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Admin' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Key Services' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'About Us' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Hospital Gallery' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Contact Details' })).toBeInTheDocument();
    expect(screen.getAllByRole('img')).toHaveLength(10);
    expect(screen.getByRole('img', { name: 'Doctor caring for a patient in hospital' }))
      .toHaveAttribute('src', '/images/patient-portal.png');
    expect(
      screen.getAllByRole('link', { name: /book appointment/i })
        .some((link) => link.getAttribute('href') === '/register'),
    ).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument();
    expect(screen.getByText(/demo only: this form is not connected/i)).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Test Patient' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), { target: { value: 'Test message' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    expect(screen.getByRole('status')).toHaveTextContent(/no message was sent/i);
  });
});
