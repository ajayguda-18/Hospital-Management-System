import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Department, Doctor, Treatment } from '../../../types/api';
import { EmptyState, ErrorState, LoadingState } from '../../../components/StatusBadge';

export const PatientDoctorsPage: React.FC = () => {
  const [params] = useSearchParams();
  const [departmentId, setDepartmentId] = useState(params.get('departmentId') || '');
  const [treatmentId, setTreatmentId] = useState(params.get('treatmentId') || '');
  const [q, setQ] = useState('');

  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => (await api.get<Department[]>('/departments')).data,
  });

  const { data: treatments } = useQuery({
    queryKey: ['treatments', departmentId],
    queryFn: async () => {
      const qs = departmentId ? `?departmentId=${departmentId}` : '';
      return (await api.get<Treatment[]>(`/treatments${qs}`)).data;
    },
  });

  const { data: doctors, isLoading, error, refetch } = useQuery({
    queryKey: ['doctors', departmentId, treatmentId, q],
    queryFn: async () => {
      const sp = new URLSearchParams();
      if (departmentId) sp.set('departmentId', departmentId);
      if (treatmentId) sp.set('treatmentId', treatmentId);
      if (q.trim()) sp.set('q', q.trim());
      return (await api.get<Doctor[]>(`/doctors?${sp.toString()}`)).data;
    },
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Browse Doctors</h1>
          <p className="subtitle">Search active specialists by name, department, or treatment</p>
        </div>
      </div>

      <div className="card">
        <div className="grid-3">
          <div className="field">
            <label htmlFor="doc-search">Search</label>
            <input id="doc-search" className="input" placeholder="Doctor name or specialty" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="doc-dept">Department</label>
            <select
              id="doc-dept"
              className="select"
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setTreatmentId('');
              }}
            >
              <option value="">All departments</option>
              {departments?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="doc-tr">Treatment</label>
            <select id="doc-tr" className="select" value={treatmentId} onChange={(e) => setTreatmentId(e.target.value)}>
              <option value="">All treatments</option>
              {treatments?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {doctors && doctors.length === 0 && (
        <EmptyState title="No matching doctors" description="Try clearing one of your search filters." />
      )}
      {doctors && doctors.length > 0 && (
        <div className="grid-3">
          {doctors.map((d) => (
            <div key={d.id} className="card stack">
              <div>
                <span className="badge badge-sage">{d.departmentName}</span>
                <h2 style={{ marginTop: 10 }}>{d.fullName}</h2>
                <p className="small muted">{d.specialization} · {d.yearsExperience} yrs exp</p>
              </div>
              <p className="small">{d.bio || 'Experienced hospital specialist.'}</p>
              <div className="row" style={{ gap: 6 }}>
                {d.treatments.slice(0, 3).map((t) => (
                  <span key={t.id} className="badge badge-neutral">{t.name}</span>
                ))}
              </div>
              <div className="row" style={{ marginTop: 'auto' }}>
                <Link to={`/patient/doctors/${d.id}`} className="btn btn-secondary btn-sm">Profile</Link>
                <Link to={`/patient/book/${d.id}`} className="btn btn-primary btn-sm">Book slot</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
