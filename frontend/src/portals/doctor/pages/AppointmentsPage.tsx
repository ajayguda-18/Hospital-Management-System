import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Appointment, PageResponse } from '../../../types/api';
import { formatDateTime } from '../../../utils/format';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const DoctorAppointmentsPage: React.FC = () => {
  const [status, setStatus] = useState('');
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['appointments', 'doctor', status],
    queryFn: async () => {
      const qs = status ? `&status=${status}` : '';
      return (await api.get<PageResponse<Appointment>>(`/appointments?page=0&size=50${qs}`)).data;
    },
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Appointments</h1>
          <p className="subtitle">Review your upcoming and past patient visits</p>
        </div>
        <select className="select" style={{ width: 210 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="BOOKED">Booked</option>
          <option value="COMPLETED">Completed</option>
          <option value="NO_SHOW">No Show</option>
          <option value="RESCHEDULE_REQUIRED">Reschedule Required</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {data && data.items.length === 0 && <EmptyState title="No appointments found" />}
      {data && data.items.length > 0 && (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Patient</th>
                <th>Treatment</th>
                <th>Status</th>
                <th>Prescription</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a.id}>
                  <td>{formatDateTime(a.startAt)}</td>
                  <td><strong>{a.patientName}</strong></td>
                  <td>{a.treatmentName}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td><StatusBadge status={a.prescriptionStatus} /></td>
                  <td><Link to={`/doctor/appointments/${a.id}`} className="btn btn-secondary btn-sm">Open visit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
