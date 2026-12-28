import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Appointment } from '../../../types/api';
import { formatDateTime } from '../../../utils/format';
import { ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const DoctorAppointmentDetailsPage: React.FC = () => {
  const { appointmentId } = useParams();
  const qc = useQueryClient();
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data: appt, isLoading, error, refetch } = useQuery({
    queryKey: ['appointment', appointmentId],
    queryFn: async () => (await api.get<Appointment>(`/appointments/${appointmentId}`)).data,
  });

  const completeMutation = useMutation({
    mutationFn: async () => (await api.post(`/doctor/appointments/${appointmentId}/complete`)).data,
    onSuccess: () => {
      setNotice({ type: 'success', text: 'Visit marked as completed.' });
      qc.invalidateQueries({ queryKey: ['appointment', appointmentId] });
      qc.invalidateQueries({ queryKey: ['appointments'] });
      qc.invalidateQueries({ queryKey: ['doctor-dashboard'] });
    },
    onError: (e) => setNotice({ type: 'error', text: extractApiError(e).message }),
  });

  const noShowMutation = useMutation({
    mutationFn: async () => (await api.post(`/doctor/appointments/${appointmentId}/no-show`)).data,
    onSuccess: () => {
      setNotice({ type: 'success', text: 'Visit marked as no-show.' });
      qc.invalidateQueries({ queryKey: ['appointment', appointmentId] });
      qc.invalidateQueries({ queryKey: ['appointments'] });
    },
    onError: (e) => setNotice({ type: 'error', text: extractApiError(e).message }),
  });

  if (isLoading) return <LoadingState />;
  if (error || !appt) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Visit: {appt.patientName}</h1>
          <p className="subtitle">{appt.treatmentName} · {formatDateTime(appt.startAt)}</p>
        </div>
        <StatusBadge status={appt.status} />
      </div>

      {notice && <div className={`alert ${notice.type === 'success' ? 'alert-success' : 'alert-error'}`}>{notice.text}</div>}

      <div className="card stack" style={{ maxWidth: 720 }}>
        <p><strong>Scheduled:</strong> {formatDateTime(appt.startAt)} – {formatDateTime(appt.endAt)}</p>
        <p><strong>Reason for visit:</strong> {appt.reasonForVisit || 'Not provided'}</p>
        <p><strong>Prescription:</strong> <StatusBadge status={appt.prescriptionStatus} /></p>

        <div className="row" style={{ marginTop: 8 }}>
          <Link to={`/doctor/patients/${appt.patientId}/history`} className="btn btn-secondary">
            View patient history
          </Link>
          <Link to={`/doctor/appointments/${appt.id}/prescription`} className="btn btn-primary">
            Prescription editor
          </Link>
          {appt.status === 'BOOKED' && (
            <>
              <button type="button" className="btn btn-secondary" onClick={() => completeMutation.mutate()} disabled={completeMutation.isPending}>
                Complete visit
              </button>
              <button type="button" className="btn btn-danger" onClick={() => noShowMutation.mutate()} disabled={noShowMutation.isPending}>
                Mark no-show
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
