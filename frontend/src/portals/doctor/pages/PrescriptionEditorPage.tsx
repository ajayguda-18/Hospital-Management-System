import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Prescription, PrescriptionItem } from '../../../types/api';
import { ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

const emptyItem = (): PrescriptionItem => ({
  medicationName: '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: '',
});

export const PrescriptionEditorPage: React.FC = () => {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [diagnosis, setDiagnosis] = useState('');
  const [instructions, setInstructions] = useState('');
  const [noMedication, setNoMedication] = useState(false);
  const [items, setItems] = useState<PrescriptionItem[]>([emptyItem()]);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const rxQuery = useQuery({
    queryKey: ['doctor-rx', appointmentId],
    queryFn: async () => {
      try {
        return (await api.get<Prescription>(`/doctor/appointments/${appointmentId}/prescription`)).data;
      } catch (err) {
        if (extractApiError(err).status === 404) return null;
        throw err;
      }
    },
  });

  useEffect(() => {
    if (rxQuery.data) {
      setDiagnosis(rxQuery.data.diagnosis);
      setInstructions(rxQuery.data.instructions);
      setNoMedication(rxQuery.data.noMedication);
      setItems(rxQuery.data.items.length > 0 ? rxQuery.data.items : [emptyItem()]);
    }
  }, [rxQuery.data]);

  const isFinalized = rxQuery.data?.status === 'FINALIZED';

  const saveDraft = useMutation({
    mutationFn: async () =>
      (
        await api.put<Prescription>(`/doctor/appointments/${appointmentId}/prescription`, {
          diagnosis,
          instructions,
          noMedication,
          items: noMedication ? [] : items.filter((i) => i.medicationName.trim()),
        })
      ).data,
    onSuccess: () => {
      setNotice({ type: 'success', text: 'Draft saved.' });
      qc.invalidateQueries({ queryKey: ['doctor-rx', appointmentId] });
      qc.invalidateQueries({ queryKey: ['appointment', appointmentId] });
    },
    onError: (e) => setNotice({ type: 'error', text: extractApiError(e).message }),
  });

  const finalize = useMutation({
    mutationFn: async () => {
      await api.put(`/doctor/appointments/${appointmentId}/prescription`, {
        diagnosis,
        instructions,
        noMedication,
        items: noMedication ? [] : items.filter((i) => i.medicationName.trim()),
      });
      return (await api.post<Prescription>(`/doctor/appointments/${appointmentId}/prescription/finalize`)).data;
    },
    onSuccess: () => {
      setNotice({ type: 'success', text: 'Prescription finalized and visit marked COMPLETED.' });
      qc.invalidateQueries({ queryKey: ['doctor-rx', appointmentId] });
      qc.invalidateQueries({ queryKey: ['appointment', appointmentId] });
      qc.invalidateQueries({ queryKey: ['appointments'] });
      qc.invalidateQueries({ queryKey: ['doctor-dashboard'] });
    },
    onError: (e) => setNotice({ type: 'error', text: extractApiError(e).message }),
  });

  const discard = useMutation({
    mutationFn: async () => api.delete(`/doctor/appointments/${appointmentId}/prescription/draft`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['doctor-rx', appointmentId] });
      qc.invalidateQueries({ queryKey: ['appointment', appointmentId] });
      navigate(`/doctor/appointments/${appointmentId}`);
    },
    onError: (e) => setNotice({ type: 'error', text: extractApiError(e).message }),
  });

  if (rxQuery.isLoading) return <LoadingState />;
  if (rxQuery.error) return <ErrorState message={extractApiError(rxQuery.error).message} onRetry={rxQuery.refetch} />;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Prescription Editor</h1>
          <p className="subtitle">Draft and finalize prescription for this visit (read-only after finalization)</p>
        </div>
        <StatusBadge status={rxQuery.data?.status || 'DRAFT'} />
      </div>

      {notice && <div className={`alert ${notice.type === 'success' ? 'alert-success' : 'alert-error'}`}>{notice.text}</div>}

      <div className="card stack">
        <div className="field">
          <label htmlFor="rx-diag">Diagnosis</label>
          <textarea id="rx-diag" className="textarea" disabled={isFinalized} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="rx-inst">Instructions & Care Notes</label>
          <textarea id="rx-inst" className="textarea" disabled={isFinalized} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
        </div>

        <label className="row" style={{ cursor: isFinalized ? 'default' : 'pointer' }}>
          <input type="checkbox" checked={noMedication} disabled={isFinalized} onChange={(e) => setNoMedication(e.target.checked)} />
          <span>No medication required for this encounter</span>
        </label>

        {!noMedication && (
          <div className="stack">
            <div className="row-between">
              <h3>Medications</h3>
              {!isFinalized && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setItems([...items, emptyItem()])}>
                  + Add medication
                </button>
              )}
            </div>
            {items.map((item, idx) => (
              <div key={idx} className="card card-sage stack" style={{ padding: 14 }}>
                <div className="grid-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
                  <input className="input" placeholder="Medication name" disabled={isFinalized} value={item.medicationName}
                    onChange={(e) => { const next = [...items]; next[idx] = { ...item, medicationName: e.target.value }; setItems(next); }} />
                  <input className="input" placeholder="Dosage (e.g. 1 tab)" disabled={isFinalized} value={item.dosage}
                    onChange={(e) => { const next = [...items]; next[idx] = { ...item, dosage: e.target.value }; setItems(next); }} />
                  <input className="input" placeholder="Frequency" disabled={isFinalized} value={item.frequency}
                    onChange={(e) => { const next = [...items]; next[idx] = { ...item, frequency: e.target.value }; setItems(next); }} />
                  <input className="input" placeholder="Duration" disabled={isFinalized} value={item.duration}
                    onChange={(e) => { const next = [...items]; next[idx] = { ...item, duration: e.target.value }; setItems(next); }} />
                </div>
                <div className="row">
                  <input className="input" placeholder="Notes (optional)" disabled={isFinalized} value={item.instructions}
                    onChange={(e) => { const next = [...items]; next[idx] = { ...item, instructions: e.target.value }; setItems(next); }} />
                  {!isFinalized && items.length > 1 && (
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setItems(items.filter((_, i) => i !== idx))}>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {!isFinalized && (
          <div className="row" style={{ marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => saveDraft.mutate()} disabled={saveDraft.isPending}>
              Save draft
            </button>
            <button type="button" className="btn btn-primary" onClick={() => finalize.mutate()} disabled={finalize.isPending}>
              Finalize & complete visit
            </button>
            {rxQuery.data && (
              <button type="button" className="btn btn-danger" onClick={() => discard.mutate()} disabled={discard.isPending}>
                Discard draft
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
