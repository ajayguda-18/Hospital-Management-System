import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Prescription } from '../../../types/api';
import { formatDateTime } from '../../../utils/format';
import { ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const PatientPrescriptionDetailsPage: React.FC = () => {
  const { prescriptionId } = useParams();
  const { data: rx, isLoading, error, refetch } = useQuery({
    queryKey: ['patient-prescription', prescriptionId],
    queryFn: async () => (await api.get<Prescription>(`/patient/prescriptions/${prescriptionId}`)).data,
  });

  if (isLoading) return <LoadingState />;
  if (error || !rx) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Prescription Record</h1>
          <p className="subtitle">{rx.authorDoctorName} · {formatDateTime(rx.finalizedAt)}</p>
        </div>
        <StatusBadge status={rx.status} />
      </div>

      <div className="card stack">
        <div>
          <span className="stat-label">Diagnosis</span>
          <p style={{ marginTop: 4 }}>{rx.diagnosis}</p>
        </div>
        <div>
          <span className="stat-label">Instructions</span>
          <p style={{ marginTop: 4 }}>{rx.instructions || 'No additional instructions.'}</p>
        </div>
      </div>

      <div className="card stack">
        <h2>Medications</h2>
        {rx.noMedication || rx.items.length === 0 ? (
          <p className="muted">No medication prescribed for this encounter.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Medication</th>
                  <th>Dosage</th>
                  <th>Frequency</th>
                  <th>Duration</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {rx.items.map((item, idx) => (
                  <tr key={idx}>
                    <td><strong>{item.medicationName}</strong></td>
                    <td>{item.dosage}</td>
                    <td>{item.frequency}</td>
                    <td>{item.duration}</td>
                    <td className="muted">{item.instructions || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
