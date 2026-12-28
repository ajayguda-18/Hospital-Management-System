import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from '../components/StatusBadge';
import { formatMoney, homePathForRole, statusLabel } from '../utils/format';

describe('SHMS UI helpers', () => {
  it('renders readable status badge text', () => {
    render(<StatusBadge status="RESCHEDULE_REQUIRED" />);
    expect(screen.getByText('RESCHEDULE REQUIRED')).toBeInTheDocument();
  });

  it('maps each role to its portal home path', () => {
    expect(homePathForRole('PATIENT')).toBe('/patient/dashboard');
    expect(homePathForRole('DOCTOR')).toBe('/doctor/dashboard');
    expect(homePathForRole('SUPER_ADMIN')).toBe('/admin/dashboard');
  });

  it('formats money and status labels', () => {
    expect(formatMoney(500, 'INR')).toContain('500.00');
    expect(statusLabel('NO_SHOW')).toBe('NO SHOW');
  });
});
