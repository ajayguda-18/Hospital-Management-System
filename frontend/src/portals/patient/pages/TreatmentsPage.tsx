import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Department, Treatment } from '../../../types/api';
import { formatMoney } from '../../../utils/format';
import { EmptyState, ErrorState, LoadingState } from '../../../components/StatusBadge';

export const PatientTreatmentsPage: React.FC = () => {
  const [deptId, setDeptId] = useState('');
  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => (await api.get<Department[]>('/departments')).data,
  });
  const { data: treatments, isLoading, error, refetch } = useQuery({
    queryKey: ['treatments', deptId],
    queryFn: async () => (await api.get<Treatment[]>(`/treatments${deptId ? `?departmentId=${deptId}` : ''}`)).data,
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Treatments</h1>
          <p className="subtitle">Browse outpatient services and find eligible doctors (30-minute slots)</p>
        </div>
        <select className="select" style={{ maxWidth: 240 }} value={deptId} onChange={(e) => setDeptId(e.target.value)}>
          <option value="">All departments</option>
          {departments?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {treatments && treatments.length === 0 && <EmptyState title="No treatments found" />}
      {treatments && treatments.length > 0 && (
        <div className="grid-3">
          {treatments.map((t) => (
            <div key={t.id} className="card card-ice stack">
              <div className="row-between">
                <span className="badge badge-sage">{t.departmentName}</span>
                <strong>{formatMoney(t.fee, t.currency)}</strong>
              </div>
              <h3>{t.name}</h3>
              <p className="small muted">{t.description || 'Standard 30-minute appointment slot.'}</p>
              <Link to={`/patient/doctors?departmentId=${t.departmentId}&treatmentId=${t.id}`} className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>
                Find eligible doctors
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
