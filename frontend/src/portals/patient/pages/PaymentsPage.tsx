import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Payment } from '../../../types/api';
import { formatDateTime, formatMoney } from '../../../utils/format';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const PatientPaymentsPage: React.FC = () => {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['patient-payments'],
    queryFn: async () => (await api.get<Payment[]>('/patient/payments')).data,
  });

  const payMutation = useMutation({
    mutationFn: async ({ paymentId, outcome }: { paymentId: string; outcome: 'SUCCEED' | 'FAIL' }) => {
      const idempotencyKey = crypto.randomUUID();
      return (
        await api.post(
          `/patient/payments/${paymentId}/simulate`,
          { outcome },
          { headers: { 'Idempotency-Key': idempotencyKey } },
        )
      ).data;
    },
    onSuccess: (res) => {
      if (res.result === 'SUCCEEDED') {
        setNotice({ type: 'success', text: `Simulated payment succeeded. Receipt: ${res.payment.receiptReference}` });
      } else {
        setNotice({ type: 'error', text: 'Simulated payment failed. Booking remains unpaid; you may retry.' });
      }
      qc.invalidateQueries({ queryKey: ['patient-payments'] });
      qc.invalidateQueries({ queryKey: ['patient-dashboard'] });
      qc.invalidateQueries({ queryKey: ['appointments'] });
    },
    onError: (err) => setNotice({ type: 'error', text: extractApiError(err).message }),
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Payments & Receipts</h1>
          <p className="subtitle">Simulated payment demo — no real money or card details are collected</p>
        </div>
      </div>

      {notice && <div className={`alert ${notice.type === 'success' ? 'alert-success' : 'alert-error'}`}>{notice.text}</div>}

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {data && data.length === 0 && <EmptyState title="No payment records" description="Payments appear here after you book an appointment." />}
      {data && data.length > 0 && (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Visit Date</th>
                <th>Doctor / Treatment</th>
                <th>Amount</th>
                <th>Appointment</th>
                <th>Payment</th>
                <th>Receipt</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id}>
                  <td>{formatDateTime(p.appointmentStartAt)}</td>
                  <td>
                    <strong>{p.doctorName}</strong>
                    <div className="small muted">{p.treatmentName}</div>
                  </td>
                  <td>{formatMoney(p.amount, p.currency)}</td>
                  <td><StatusBadge status={p.appointmentStatus} /></td>
                  <td><StatusBadge status={p.status} /></td>
                  <td className="small">{p.receiptReference || '—'}</td>
                  <td>
                    {p.payable ? (
                      <div className="row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={payMutation.isPending}
                          onClick={() => payMutation.mutate({ paymentId: p.id, outcome: 'SUCCEED' })}
                        >
                          Simulate Pay
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={payMutation.isPending}
                          onClick={() => payMutation.mutate({ paymentId: p.id, outcome: 'FAIL' })}
                        >
                          Simulate Fail
                        </button>
                      </div>
                    ) : (
                      <span className="small muted">Not payable</span>
                    )}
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
