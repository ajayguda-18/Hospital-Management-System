import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Department, Treatment } from '../../../types/api';
import { formatMoney } from '../../../utils/format';
import { ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const AdminTreatmentsPage: React.FC = () => {
  const qc = useQueryClient();
  const [form, setForm] = useState({ departmentId: '', name: '', description: '', fee: '500.00' });
  const [notice, setNotice] = useState<string | null>(null);

  const { data: departments } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: async () => (await api.get<Department[]>('/departments?includeInactive=true')).data,
  });

  const { data: treatments, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-treatments'],
    queryFn: async () => (await api.get<Treatment[]>('/treatments?includeInactive=true')).data,
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      (await api.post('/admin/treatments', { ...form, fee: Number(form.fee) })).data,
    onSuccess: () => {
      setForm({ departmentId: '', name: '', description: '', fee: '500.00' });
      setNotice(null);
      qc.invalidateQueries({ queryKey: ['admin-treatments'] });
      qc.invalidateQueries({ queryKey: ['treatments'] });
    },
    onError: (e) => setNotice(extractApiError(e).message),
  });

  const toggleActive = useMutation({
    mutationFn: async (t: Treatment) => (await api.patch(`/admin/treatments/${t.id}`, { active: !t.active })).data,
    onSuccess: () => {
      setNotice(null);
      qc.invalidateQueries({ queryKey: ['admin-treatments'] });
    },
    onError: (e) => setNotice(extractApiError(e).message),
  });

  return (
    <div className="stack">
      <div>
        <h1>Treatments</h1>
        <p className="subtitle">Configure outpatient treatments and consultation prices</p>
      </div>
      {notice && <div className="alert alert-error">{notice}</div>}
      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate();
        }}
      >
        <div className="grid-4">
          <select className="select" required value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
            <option value="">Department</option>
            {departments?.filter((d) => d.active).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <input className="input" required placeholder="Treatment name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" type="number" step="0.01" min="0" required placeholder="Fee (INR)" value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} />
          <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>Add treatment</button>
        </div>
        <input className="input" placeholder="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </form>

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {treatments && (
        <div className="card table-wrap">
          <table className="data-table">
            <thead><tr><th>Treatment</th><th>Department</th><th>Fee</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {treatments.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.name}</strong><div className="small muted">{t.description || '—'}</div></td>
                  <td>{t.departmentName}</td>
                  <td>{formatMoney(t.fee, t.currency)}</td>
                  <td><StatusBadge status={t.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                  <td>
                    <button type="button" className={`btn btn-sm ${t.active ? 'btn-danger' : 'btn-secondary'}`} onClick={() => toggleActive.mutate(t)}>
                      {t.active ? 'Deactivate' : 'Activate'}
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
