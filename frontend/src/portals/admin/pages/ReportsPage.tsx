import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, extractApiError } from '../../../api/client';
import type { AdminDoctor, Department, VisitReport } from '../../../types/api';
import { addDays, todayLocalDate } from '../../../utils/format';
import { ErrorState, LoadingState } from '../../../components/StatusBadge';

export const AdminReportsPage: React.FC = () => {
  const [from, setFrom] = useState(addDays(todayLocalDate(), -29));
  const [to, setTo] = useState(todayLocalDate());
  const [departmentId, setDepartmentId] = useState('');
  const [doctorId, setDoctorId] = useState('');

  const { data: departments } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: async () => (await api.get<Department[]>('/departments?includeInactive=true')).data,
  });
  const { data: doctors } = useQuery({
    queryKey: ['admin-doctors'],
    queryFn: async () => (await api.get<AdminDoctor[]>('/admin/doctors')).data,
  });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['visit-report', from, to, departmentId, doctorId],
    queryFn: async () => {
      const sp = new URLSearchParams({ from, to });
      if (departmentId) sp.set('departmentId', departmentId);
      if (doctorId) sp.set('doctorId', doctorId);
      return (await api.get<VisitReport>(`/admin/reports/visits?${sp.toString()}`)).data;
    },
  });

  return (
    <div className="stack">
      <div>
        <h1>Visit Reports</h1>
        <p className="subtitle">Completed visits grouped by department at booking and responsible doctor</p>
      </div>

      <div className="card">
        <div className="grid-4">
          <div className="field"><label>From</label><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div className="field"><label>To</label><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          <div className="field">
            <label>Department</label>
            <select className="select" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">All departments</option>
              {departments?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Doctor</label>
            <select className="select" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">All doctors</option>
              {doctors?.map((d) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
            </select>
          </div>
        </div>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {data && (
        <>
          <div className="card card-ice">
            <div className="stat-label">Total Completed Visits</div>
            <div className="stat-value">{data.totalCompletedVisits}</div>
          </div>

          <div className="grid-2">
            <div className="card stack">
              <h2>Department-wise Visits</h2>
              {data.departmentVisits.length === 0 ? (
                <p className="muted">No completed visits in range.</p>
              ) : (
                <>
                  <div style={{ width: '100%', height: 220 }}>
                    <ResponsiveContainer>
                      <BarChart data={data.departmentVisits}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#DDE4E8" />
                        <XAxis dataKey="departmentName" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="visits" name="Completed visits" fill="#5145A6" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <table className="data-table">
                    <thead><tr><th>Department</th><th>Completed Visits</th></tr></thead>
                    <tbody>
                      {data.departmentVisits.map((r) => (
                        <tr key={r.departmentId}><td>{r.departmentName}</td><td><strong>{r.visits}</strong></td></tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </div>

            <div className="card stack">
              <h2>Doctor-wise Visits</h2>
              {data.doctorVisits.length === 0 ? (
                <p className="muted">No completed visits in range.</p>
              ) : (
                <table className="data-table">
                  <thead><tr><th>Doctor</th><th>Department</th><th>Completed Visits</th></tr></thead>
                  <tbody>
                    {data.doctorVisits.map((r) => (
                      <tr key={r.doctorId}>
                        <td><strong>{r.doctorName}</strong></td>
                        <td>{r.departmentName}</td>
                        <td><strong>{r.visits}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
