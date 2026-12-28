import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Department } from '../../../types/api';
import { ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const AdminDepartmentsPage: React.FC = () => {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: async () => (await api.get<Department[]>('/departments?includeInactive=true')).data,
  });

  const createMutation = useMutation({
    mutationFn: async () => (await api.post('/admin/departments', { name, description })).data,
    onSuccess: () => {
      setName('');
      setDescription('');
      setNotice(null);
      qc.invalidateQueries({ queryKey: ['admin-departments'] });
      qc.invalidateQueries({ queryKey: ['departments'] });
    },
    onError: (e) => setNotice(extractApiError(e).message),
  });

  const toggleActive = useMutation({
    mutationFn: async (d: Department) => (await api.patch(`/admin/departments/${d.id}`, { active: !d.active })).data,
    onSuccess: () => {
      setNotice(null);
      qc.invalidateQueries({ queryKey: ['admin-departments'] });
      qc.invalidateQueries({ queryKey: ['departments'] });
    },
    onError: (e) => setNotice(extractApiError(e).message),
  });

  return (
    <div className="stack">
      <div>
        <h1>Departments</h1>
        <p className="subtitle">Manage hospital departments without removing historical records</p>
      </div>
      {notice && <div className="alert alert-error">{notice}</div>}
      <form
        className="card row"
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate();
        }}
      >
        <input className="input" style={{ flex: 1, minWidth: 180 }} required placeholder="Department name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input" style={{ flex: 2, minWidth: 220 }} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>Add department</button>
      </form>

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {data && (
        <div className="card table-wrap">
          <table className="data-table">
            <thead><tr><th>Name</th><th>Description</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id}>
                  <td><strong>{d.name}</strong></td>
                  <td className="muted">{d.description || '—'}</td>
                  <td><StatusBadge status={d.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                  <td>
                    <button type="button" className={`btn btn-sm ${d.active ? 'btn-danger' : 'btn-secondary'}`} onClick={() => toggleActive.mutate(d)}>
                      {d.active ? 'Deactivate' : 'Activate'}
                    </button>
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
