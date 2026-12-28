import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { WorkingHoursRange } from '../../../types/api';
import { WEEKDAYS } from '../../../utils/format';
import { ErrorState, LoadingState } from '../../../components/StatusBadge';

export const WorkingHoursPage: React.FC = () => {
  const qc = useQueryClient();
  const [ranges, setRanges] = useState<WorkingHoursRange[]>([]);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['working-hours'],
    queryFn: async () => (await api.get<WorkingHoursRange[]>('/doctor/working-hours')).data,
  });

  useEffect(() => {
    if (data) setRanges(data.map((r) => ({ ...r, startTime: r.startTime.slice(0, 5), endTime: r.endTime.slice(0, 5) })));
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: async () => (await api.put<WorkingHoursRange[]>('/doctor/working-hours', { ranges })).data,
    onSuccess: () => {
      setNotice({ type: 'success', text: 'Weekly working hours saved.' });
      qc.invalidateQueries({ queryKey: ['working-hours'] });
    },
    onError: (e) => setNotice({ type: 'error', text: extractApiError(e).message }),
  });

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Weekly Working Hours</h1>
          <p className="subtitle">Define non-overlapping 30-minute aligned ranges (Asia/Kolkata)</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setRanges([...ranges, { dayOfWeek: 1, startTime: '09:00', endTime: '12:00' }])}
        >
          + Add range
        </button>
      </div>

      {notice && <div className={`alert ${notice.type === 'success' ? 'alert-success' : 'alert-error'}`}>{notice.text}</div>}

      <div className="card stack">
        {ranges.length === 0 && <p className="muted">No working hours configured yet. Add a day range to publish availability.</p>}
        {ranges.map((r, idx) => (
          <div key={idx} className="row" style={{ alignItems: 'flex-end' }}>
            <div className="field" style={{ minWidth: 160 }}>
              <label>Day</label>
              <select
                className="select"
                value={r.dayOfWeek}
                onChange={(e) => {
                  const next = [...ranges];
                  next[idx] = { ...r, dayOfWeek: Number(e.target.value) };
                  setRanges(next);
                }}
              >
                {WEEKDAYS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Start (HH:MM)</label>
              <input
                type="time"
                step={1800}
                className="input"
                value={r.startTime}
                onChange={(e) => {
                  const next = [...ranges];
                  next[idx] = { ...r, startTime: e.target.value };
                  setRanges(next);
                }}
              />
            </div>
            <div className="field">
              <label>End (HH:MM)</label>
              <input
                type="time"
                step={1800}
                className="input"
                value={r.endTime}
                onChange={(e) => {
                  const next = [...ranges];
                  next[idx] = { ...r, endTime: e.target.value };
                  setRanges(next);
                }}
              />
            </div>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => setRanges(ranges.filter((_, i) => i !== idx))}>
              Remove
            </button>
          </div>
        ))}
        <div style={{ paddingTop: 8 }}>
          <button type="button" className="btn btn-primary" disabled={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
            {saveMutation.isPending ? 'Saving…' : 'Save weekly schedule'}
          </button>
        </div>
      </div>
    </div>
  );
};
