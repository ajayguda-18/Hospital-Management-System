import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Appointment } from '../../../types/api';
import { formatDateTime, formatMoney } from '../../../utils/format';
import { ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const PatientAppointmentDetailsPage: React.FC = () => {
  const { appointmentId } = useParams();
  const qc = useQueryClient();
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: appt, isLoading, error, refetch } = useQuery({
    queryKey: ['appointment', appointmentId],
    queryFn: async () => (await api.get<Appointment>(`/appointments/${appointmentId}`)).data,
  });

  const cancelMutation = useMutation({
    mutationFn: async () =>
      (await api.post<Appointment>(`/appointments/${appointmentId}/cancel`, { reason: reason.trim() || undefined })).data,
    onSuccess: () => {
      setFeedback('Appointment cancelled.');
      qc.invalidateQueries({ queryKey: ['appointment', appointmentId] });
      qc.invalidateQueries({ queryKey: ['appointments'] });
      qc.invalidateQueries({ queryKey: ['patient-dashboard'] });
      qc.invalidateQueries({ queryKey: ['patient-payments'] });
    },
    onError: (err) => setFeedback(extractApiError(err).message),
  });

  if (isLoading) return <LoadingState />;
  if (error || !appt) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  const canCancel = appt.status === 'BOOKED' || appt.status === 'RESCHEDULE_REQUIRED';

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Appointment Details</h1>
          <p className="subtitle">{appt.treatmentName} with {appt.doctorName}</p>
        </div>
        <StatusBadge status={appt.status} />
      </div>

      {appt.status === 'RESCHEDULE_REQUIRED' && (
        <div className="alert alert-warning">
          Your doctor has approved leave on this date. Our administrator will assign a replacement slot, or you may cancel this visit.
        </div>
      )}
      {feedback && <div className="alert alert-info">{feedback}</div>}

      <div className="grid-2">
        <div className="card stack">
          <h2>Visit Information</h2>
          <p><strong>Doctor:</strong> {appt.doctorName} ({appt.doctorSpecialization})</p>
          <p><strong>Department:</strong> {appt.departmentName}</p>
          <p><strong>Treatment:</strong> {appt.treatmentName}</p>
          <p><strong>Scheduled Time:</strong> {formatDateTime(appt.startAt)} – {formatDateTime(appt.endAt)}</p>
          {appt.reasonForVisit && <p><strong>Reason:</strong> {appt.reasonForVisit}</p>}
          {appt.prescriptionStatus === 'FINALIZED' && (
            <Link to="/patient/prescriptions" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}>
              View finalized prescription
            </Link>
          )}
        </div>

        <div className="card stack">
          <h2>Payment</h2>
          <p><strong>Amount:</strong> {formatMoney(appt.amount, appt.currency)}</p>
          <p><strong>Status:</strong> <StatusBadge status={appt.paymentStatus} /></p>
          {appt.paymentStatus === 'UNPAID' && (appt.status === 'BOOKED' || appt.status === 'COMPLETED') && (
            <Link to="/patient/payments" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
              Go to simulated checkout
            </Link>
          )}
          {canCancel && (
            <div className="stack" style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
              <h3>Cancel Appointment</h3>
              <p className="small muted">If already paid, a simulated refund is issued automatically.</p>
              <input className="input" placeholder="Optional reason" value={reason} onChange={(e) => setReason(e.target.value)} />
              <button
                type="button"
                className="btn btn-danger btn-sm"
                style={{ alignSelf: 'flex-start' }}
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
              >
                {cancelMutation.isPending ? 'Cancelling…' : 'Cancel visit'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
