import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { LeavePolicy } from '../../../types/api';
import { ErrorState, LoadingState } from '../../../components/StatusBadge';

export const AdminLeavePolicyPage: React.FC = () => {
  const qc = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['leave-policies'],
    queryFn: async () => (await api.get<LeavePolicy[]>('/admin/leave-policies')).data,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ departmentId, limit }: { departmentId: string; limit: number }) =>
      (await api.put(`/admin/leave-policies/${departmentId}`, { annualWorkdayLimit: limit })).data,
    onSuccess: () => {
      setNotice({ type: 'success', text: 'Leave policy updated.' });
      qc.invalidateQueries({ queryKey: ['leave-policies'] });
    },
    onError: (e) => setNotice({ type: 'error', text: extractApiError(e).message }),
  });

  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  return (
    <div className="stack">
      <div>
        <h1>Leave Policy Settings</h1>
        <p className="subtitle">Configure annual scheduled workday allowances per department</p>
      </div>
      {notice && <div className={`alert ${notice.type === 'success' ? 'alert-success' : 'alert-error'}`}>{notice.text}</div>}
      <div className="card table-wrap">
        <table className="data-table">
          <thead><tr><th>Department</th><th>Annual Workday Limit</th><th>Action</th></tr></thead>
          <tbody>
            {data.map((p) => {
              const val = drafts[p.departmentId] ?? p.annualWorkdayLimit;
              return (
                <tr key={p.departmentId}>
                  <td><strong>{p.departmentName}</strong></td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      max={365}
                      className="input"
                      style={{ maxWidth: 120 }}
                      value={val}
                      onChange={(e) => setDrafts({ ...drafts, [p.departmentId]: Number(e.target.value) })}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={updateMutation.isPending}
                      onClick={() => updateMutation.mutate({ departmentId: p.departmentId, limit: val })}
                    >
                      Save
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
