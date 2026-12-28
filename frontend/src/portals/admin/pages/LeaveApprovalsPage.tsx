import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { LeaveImpact, LeaveRequest } from '../../../types/api';
import { formatDate, formatDateTime } from '../../../utils/format';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const AdminLeaveApprovalsPage: React.FC = () => {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data: leaves, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-leaves'],
    queryFn: async () => (await api.get<LeaveRequest[]>('/admin/leaves')).data,
  });

  const impactQuery = useQuery({
    queryKey: ['leave-impact', selectedId],
    queryFn: async () => (await api.get<LeaveImpact>(`/admin/leaves/${selectedId}/impact`)).data,
    enabled: Boolean(selectedId),
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/leaves/${id}/approve`, { reviewNote: note || undefined })).data,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Leave approved atomically. Affected visits flagged for rescheduling.' });
      setSelectedId(null);
      setNote('');
      qc.invalidateQueries({ queryKey: ['admin-leaves'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
      qc.invalidateQueries({ queryKey: ['admin-appointments'] });
    },
    onError: (e) => setFeedback({ type: 'error', text: extractApiError(e).message }),
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/leaves/${id}/reject`, { reviewNote: note })).data,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Leave request rejected.' });
      setSelectedId(null);
      setNote('');
      qc.invalidateQueries({ queryKey: ['admin-leaves'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (e) => setFeedback({ type: 'error', text: extractApiError(e).message }),
  });

  return (
    <div className="stack">
      <div>
        <h1>Leave Approvals</h1>
        <p className="subtitle">Review doctor balances and affected appointments before approving</p>
      </div>
      {feedback && <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>{feedback.text}</div>}

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {leaves && leaves.length === 0 && <EmptyState title="No leave requests" />}
      {leaves && leaves.length > 0 && (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Doctor</th><th>Department</th><th>Dates</th><th>Workdays</th><th>Reason</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {leaves.map((lv) => (
                <tr key={lv.id}>
                  <td><strong>{lv.doctorName}</strong></td>
                  <td>{lv.departmentName}</td>
                  <td>{formatDate(lv.startDate)} – {formatDate(lv.endDate)}</td>
                  <td>{lv.approvedWorkdays ?? lv.requestedWorkdays}</td>
                  <td>{lv.reason}</td>
                  <td><StatusBadge status={lv.status} /></td>
                  <td>
                    {lv.status === 'PENDING' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => { setSelectedId(lv.id); setNote(''); }}>
                        Review
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedId && (
        <div className="modal-backdrop" onClick={() => setSelectedId(null)}>
          <div className="modal-panel stack" onClick={(e) => e.stopPropagation()}>
            <h2>Leave Impact Review</h2>
            {impactQuery.isLoading && <LoadingState />}
            {impactQuery.data && (
              <>
                <div className="card card-lime" style={{ padding: 14 }}>
                  <p><strong>{impactQuery.data.leave.doctorName}</strong> ({impactQuery.data.leave.departmentName})</p>
                  <p className="small">{formatDate(impactQuery.data.leave.startDate)} – {formatDate(impactQuery.data.leave.endDate)} · {impactQuery.data.recalculatedWorkdays} workday(s)</p>
                  <p className="small">Balance: {impactQuery.data.balance.approvedWorkdays}/{impactQuery.data.balance.annualLimit} used · {impactQuery.data.balance.remainingWorkdays} remaining</p>
                </div>
                {impactQuery.data.exceedsLimit && (
                  <div className="alert alert-error">Approving would exceed the annual allowance.</div>
                )}
                <div>
                  <h3>Affected Appointments ({impactQuery.data.affectedAppointments.length})</h3>
                  {impactQuery.data.affectedAppointments.length === 0 ? (
                    <p className="small muted">No booked appointments overlap these dates.</p>
                  ) : (
                    <ul>
                      {impactQuery.data.affectedAppointments.map((a) => (
                        <li key={a.id} className="small">{a.patientName} — {a.treatmentName} ({formatDateTime(a.startAt)})</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="field">
                  <label>Review note (required to reject)</label>
                  <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} />
                </div>
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={approveMutation.isPending}
                    onClick={() => approveMutation.mutate(selectedId)}
                  >
                    Approve leave
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={!note.trim() || rejectMutation.isPending}
                    onClick={() => rejectMutation.mutate(selectedId)}
                  >
                    Reject
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setSelectedId(null)}>Cancel</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
