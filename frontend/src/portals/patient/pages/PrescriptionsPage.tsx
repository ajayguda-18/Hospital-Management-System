import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Prescription } from '../../../types/api';
import { formatDateTime } from '../../../utils/format';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const PatientPrescriptionsPage: React.FC = () => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['patient-prescriptions'],
    queryFn: async () => (await api.get<Prescription[]>('/patient/prescriptions')).data,
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>My Prescriptions</h1>
          <p className="subtitle">Finalized read-only prescriptions from your completed visits</p>
        </div>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {data && data.length === 0 && (
        <EmptyState title="No finalized prescriptions" description="Prescriptions become visible here once finalized by your doctor." />
      )}
      {data && data.length > 0 && (
        <div className="grid-2">
          {data.map((rx) => (
            <div key={rx.id} className="card card-ice stack">
              <div className="row-between">
                <strong>{rx.authorDoctorName}</strong>
                <StatusBadge status={rx.status} />
              </div>
              <p className="small muted">{rx.treatmentName} · {formatDateTime(rx.finalizedAt)}</p>
              <p>{rx.diagnosis}</p>
              <Link to={`/patient/prescriptions/${rx.id}`} className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}>
                View details
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
