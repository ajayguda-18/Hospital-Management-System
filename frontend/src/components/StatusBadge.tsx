import React from 'react';
import { statusLabel } from '../utils/format';

export const StatusBadge: React.FC<{ status: string | null | undefined }> = ({ status }) => {
  if (!status) return <span className="badge badge-neutral">—</span>;
  const s = status.toUpperCase();
  let cls = 'badge-neutral';
  if (['COMPLETED', 'PAID', 'APPROVED', 'FINALIZED', 'ACTIVE'].includes(s)) cls = 'badge-success';
  else if (['PENDING', 'UNPAID', 'RESCHEDULE_REQUIRED', 'DRAFT'].includes(s)) cls = 'badge-warning';
  else if (['CANCELLED', 'REJECTED', 'NO_SHOW', 'INACTIVE', 'FAILED'].includes(s)) cls = 'badge-error';
  else if (['BOOKED'].includes(s)) cls = 'badge-lavender';
  else if (['REFUNDED', 'WITHDRAWN'].includes(s)) cls = 'badge-sage';
  return <span className={`badge ${cls}`}>{statusLabel(s)}</span>;
};

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading…' }) => (
  <div className="card empty-state" role="status" aria-live="polite">
    {label}
  </div>
);

export const EmptyState: React.FC<{ title: string; description?: string; action?: React.ReactNode }> = ({
  title,
  description,
  action,
}) => (
  <div className="card empty-state stack" style={{ alignItems: 'center' }}>
    <h3>{title}</h3>
    {description && <p className="small">{description}</p>}
    {action}
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="alert alert-error" role="alert">
    <span>{message}</span>
    {onRetry && (
      <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
        Retry
      </button>
    )}
  </div>
);
