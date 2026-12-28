import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Prescription } from '../../../types/api';
import { formatDateTime } from '../../../utils/format';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const DoctorPatientHistoryPage: React.FC = () => {
  const { patientId } = useParams();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['patient-history', patientId],
    queryFn: async () => (await api.get<Prescription[]>(`/doctor/patients/${patientId}/history`)).data,
  });

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  return (
    <div className="stack">
      <div>
        <h1>Patient History</h1>
        <p className="subtitle">Authorized finalized records scoped to your care relationship</p>
      </div>

      {data && data.length === 0 && (
        <EmptyState title="No finalized history records" description="No finalized prescriptions are visible under your current access scope." />
      )}
      {data && data.map((rx) => (
        <div key={rx.id} className="card stack">
          <div className="row-between">
            <div>
              <h3>{rx.treatmentName} — {rx.authorDoctorName}</h3>
              <p className="small muted">{formatDateTime(rx.finalizedAt)}</p>
            </div>
            <StatusBadge status={rx.status} />
          </div>
          <p><strong>Diagnosis:</strong> {rx.diagnosis}</p>
          {rx.instructions && <p><strong>Instructions:</strong> {rx.instructions}</p>}
          {!rx.noMedication && rx.items.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Medication</th><th>Dosage</th><th>Frequency</th><th>Duration</th></tr>
                </thead>
                <tbody>
                  {rx.items.map((i, idx) => (
                    <tr key={idx}>
                      <td>{i.medicationName}</td>
                      <td>{i.dosage}</td>
                      <td>{i.frequency}</td>
                      <td>{i.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
