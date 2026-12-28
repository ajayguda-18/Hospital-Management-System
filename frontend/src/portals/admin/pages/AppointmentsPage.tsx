import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Appointment, PageResponse } from '../../../types/api';
import { formatDateTime } from '../../../utils/format';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const AdminAppointmentsPage: React.FC = () => {
  const [params] = useSearchParams();
  const [status, setStatus] = useState(params.get('status') || '');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-appointments', status],
    queryFn: async () => {
      const qs = status ? `&status=${status}` : '';
      return (await api.get<PageResponse<Appointment>>(`/appointments?page=0&size=100${qs}`)).data;
    },
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Appointments</h1>
          <p className="subtitle">Operational view of visits (clinical reasons and notes are excluded for admin)</p>
        </div>
        <select className="select" style={{ width: 220 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="RESCHEDULE_REQUIRED">Reschedule Required</option>
          <option value="BOOKED">Booked</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="NO_SHOW">No Show</option>
        </select>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {data && data.items.length === 0 && <EmptyState title="No matching appointments" />}
      {data && data.items.length > 0 && (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Date & Time</th><th>Patient</th><th>Doctor</th><th>Department / Treatment</th><th>Payment</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a.id}>
                  <td>{formatDateTime(a.startAt)}</td>
                  <td>{a.patientName}</td>
                  <td>{a.doctorName}</td>
                  <td>{a.departmentName}<div className="small muted">{a.treatmentName}</div></td>
                  <td><StatusBadge status={a.paymentStatus} /></td>
                  <td><StatusBadge status={a.status} /></td>
                  <td>
                    {(a.status === 'BOOKED' || a.status === 'RESCHEDULE_REQUIRED') && (
                      <Link to={`/admin/appointments/${a.id}/reschedule`} className="btn btn-primary btn-sm">
                        Reschedule
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
