import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Doctor } from '../../../types/api';
import { formatMoney } from '../../../utils/format';
import { ErrorState, LoadingState } from '../../../components/StatusBadge';

export const PatientDoctorDetailsPage: React.FC = () => {
  const { doctorId } = useParams();
  const { data: doctor, isLoading, error, refetch } = useQuery({
    queryKey: ['doctor', doctorId],
    queryFn: async () => (await api.get<Doctor>(`/doctors/${doctorId}`)).data,
  });

  if (isLoading) return <LoadingState />;
  if (error || !doctor) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <span className="badge badge-sage">{doctor.departmentName}</span>
          <h1 style={{ marginTop: 8 }}>{doctor.fullName}</h1>
          <p className="subtitle">{doctor.specialization} · Reg #{doctor.registrationNumber} · {doctor.yearsExperience} years experience</p>
        </div>
        <Link to={`/patient/book/${doctor.id}`} className="btn btn-primary">Book appointment</Link>
      </div>

      <div className="card stack">
        <h2>About</h2>
        <p>{doctor.bio || 'No biography provided.'}</p>
      </div>

      <div className="card stack">
        <h2>Offered Treatments</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Treatment</th>
                <th>Description</th>
                <th>Fee</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {doctor.treatments.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.name}</strong></td>
                  <td className="muted">{t.description || '—'}</td>
                  <td>{formatMoney(t.fee, t.currency)}</td>
                  <td>
                    <Link to={`/patient/book/${doctor.id}?treatmentId=${t.id}`} className="btn btn-secondary btn-sm">
                      Select & book
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
