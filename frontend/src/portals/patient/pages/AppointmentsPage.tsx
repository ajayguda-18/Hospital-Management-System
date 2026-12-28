import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Appointment, PageResponse } from '../../../types/api';
import { formatDateTime, formatMoney } from '../../../utils/format';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const PatientAppointmentsPage: React.FC = () => {
  const [status, setStatus] = useState('');
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['appointments', 'patient', status],
    queryFn: async () => {
      const qs = status ? `&status=${status}` : '';
      return (await api.get<PageResponse<Appointment>>(`/appointments?page=0&size=50${qs}`)).data;
    },
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>My Appointments</h1>
          <p className="subtitle">Track upcoming, completed, cancelled, and rescheduling-required visits</p>
        </div>
        <div className="row">
          <select className="select" style={{ width: 200 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="BOOKED">Booked</option>
            <option value="RESCHEDULE_REQUIRED">Reschedule Required</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="NO_SHOW">No Show</option>
          </select>
          <Link to="/patient/doctors" className="btn btn-primary">Book new</Link>
        </div>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {data && data.items.length === 0 && (
        <EmptyState
          title="No appointments found"
          description="Book your first consultation with one of our doctors."
          action={<Link to="/patient/doctors" className="btn btn-primary">Browse doctors</Link>}
        />
      )}
      {data && data.items.length > 0 && (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Doctor</th>
                <th>Treatment</th>
                <th>Fee</th>
                <th>Payment</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a.id}>
                  <td>{formatDateTime(a.startAt)}</td>
                  <td>
                    <strong>{a.doctorName}</strong>
                    <div className="small muted">{a.departmentName}</div>
                  </td>
                  <td>{a.treatmentName}</td>
                  <td>{formatMoney(a.amount, a.currency)}</td>
                  <td><StatusBadge status={a.paymentStatus} /></td>
                  <td><StatusBadge status={a.status} /></td>
                  <td><Link to={`/patient/appointments/${a.id}`} className="btn btn-secondary btn-sm">Details</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
