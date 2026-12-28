import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { LeaveBalance, LeaveRequest } from '../../../types/api';
import { addDays, formatDate, todayLocalDate } from '../../../utils/format';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const DoctorLeaveRequestsPage: React.FC = () => {
  const qc = useQueryClient();
  const [startDate, setStartDate] = useState(addDays(todayLocalDate(), 2));
  const [endDate, setEndDate] = useState(addDays(todayLocalDate(), 2));
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const balanceQuery = useQuery({
    queryKey: ['doctor-leave-balance'],
    queryFn: async () => (await api.get<LeaveBalance>('/doctor/leave/balance')).data,
  });

  const leavesQuery = useQuery({
    queryKey: ['doctor-leaves'],
    queryFn: async () => (await api.get<LeaveRequest[]>('/doctor/leaves')).data,
  });

  const submitMutation = useMutation({
    mutationFn: async () => (await api.post<LeaveRequest>('/doctor/leaves', { startDate, endDate, reason })).data,
    onSuccess: () => {
      setReason('');
      setNotice({ type: 'success', text: 'Leave request submitted for administrator review.' });
      qc.invalidateQueries({ queryKey: ['doctor-leaves'] });
      qc.invalidateQueries({ queryKey: ['doctor-leave-balance'] });
      qc.invalidateQueries({ queryKey: ['doctor-dashboard'] });
    },
    onError: (e) => setNotice({ type: 'error', text: extractApiError(e).message }),
  });

  const withdrawMutation = useMutation({
    mutationFn: async (id: string) => (await api.post(`/doctor/leaves/${id}/withdraw`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['doctor-leaves'] });
      qc.invalidateQueries({ queryKey: ['doctor-leave-balance'] });
    },
    onError: (e) => setNotice({ type: 'error', text: extractApiError(e).message }),
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Leave Requests</h1>
          <p className="subtitle">Submit full-day leave requests within a single calendar year</p>
        </div>
      </div>

      {notice && <div className={`alert ${notice.type === 'success' ? 'alert-success' : 'alert-error'}`}>{notice.text}</div>}

      {balanceQuery.data && (
        <div className="grid-4">
          <div className="card card-lime">
            <div className="stat-label">Annual Allowance ({balanceQuery.data.year})</div>
            <div className="stat-value">{balanceQuery.data.annualLimit}</div>
          </div>
          <div className="card card-sage">
            <div className="stat-label">Approved Workdays</div>
            <div className="stat-value">{balanceQuery.data.approvedWorkdays}</div>
          </div>
          <div className="card card-lavender">
            <div className="stat-label">Pending Workdays</div>
            <div className="stat-value">{balanceQuery.data.pendingWorkdays}</div>
          </div>
          <div className="card card-ice">
            <div className="stat-label">Remaining</div>
            <div className="stat-value">{balanceQuery.data.remainingWorkdays}</div>
          </div>
        </div>
      )}

      <div className="card stack">
        <h2>Request Leave</h2>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            submitMutation.mutate();
          }}
        >
          <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="field">
              <label htmlFor="lv-start">Start date</label>
              <input id="lv-start" type="date" className="input" min={addDays(todayLocalDate(), 1)} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="lv-end">End date</label>
              <input id="lv-end" type="date" className="input" min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="lv-reason">Reason</label>
            <textarea id="lv-reason" className="textarea" required value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <div>
            <button type="submit" className="btn btn-primary" disabled={submitMutation.isPending}>
              Submit request
            </button>
          </div>
        </form>
      </div>

      <div className="card stack">
        <h2>History</h2>
        {leavesQuery.isLoading && <LoadingState />}
        {leavesQuery.error && <ErrorState message={extractApiError(leavesQuery.error).message} onRetry={leavesQuery.refetch} />}
        {leavesQuery.data && leavesQuery.data.length === 0 && <EmptyState title="No leave requests submitted" />}
        {leavesQuery.data && leavesQuery.data.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Dates</th><th>Workdays</th><th>Reason</th><th>Status</th><th>Note</th><th></th></tr>
              </thead>
              <tbody>
                {leavesQuery.data.map((lv) => (
                  <tr key={lv.id}>
                    <td>{formatDate(lv.startDate)} – {formatDate(lv.endDate)}</td>
                    <td>{lv.approvedWorkdays ?? lv.requestedWorkdays}</td>
                    <td>{lv.reason}</td>
                    <td><StatusBadge status={lv.status} /></td>
                    <td className="small muted">{lv.reviewNote || '—'}</td>
                    <td>
                      {lv.status === 'PENDING' && (
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => withdrawMutation.mutate(lv.id)}>
                          Withdraw
                        </button>
                      )}
                    </td>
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
