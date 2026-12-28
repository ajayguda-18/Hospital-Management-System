import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Appointment, Doctor, Slot } from '../../../types/api';
import { addDays, formatDateTime, todayLocalDate } from '../../../utils/format';
import { ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const AdminReschedulePage: React.FC = () => {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(addDays(todayLocalDate(), 1));
  const [startAt, setStartAt] = useState('');
  const [reason, setReason] = useState('Doctor schedule adjustment');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const apptQuery = useQuery({
    queryKey: ['appointment', appointmentId],
    queryFn: async () => (await api.get<Appointment>(`/appointments/${appointmentId}`)).data,
  });

  const doctorsQuery = useQuery({
    queryKey: ['eligible-doctors', apptQuery.data?.departmentId, apptQuery.data?.treatmentId],
    queryFn: async () => {
      const a = apptQuery.data!;
      return (await api.get<Doctor[]>(`/doctors?departmentId=${a.departmentId}&treatmentId=${a.treatmentId}`)).data;
    },
    enabled: Boolean(apptQuery.data),
  });

  useEffect(() => {
    if (apptQuery.data && !doctorId) {
      setDoctorId(apptQuery.data.doctorId);
    }
  }, [apptQuery.data, doctorId]);

  const slotsQuery = useQuery({
    queryKey: ['reschedule-slots', doctorId, date, apptQuery.data?.treatmentId],
    queryFn: async () =>
      (await api.get<Slot[]>(`/doctors/${doctorId}/availability?date=${date}&treatmentId=${apptQuery.data!.treatmentId}`)).data,
    enabled: Boolean(doctorId && date && apptQuery.data),
  });

  const rescheduleMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post(`/admin/appointments/${appointmentId}/reschedule`, {
          doctorId,
          startAt,
          reason,
          version: apptQuery.data!.version,
        })
      ).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-appointments'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
      navigate('/admin/appointments');
    },
    onError: (err) => {
      setErrorMsg(extractApiError(err).message);
      slotsQuery.refetch();
      apptQuery.refetch();
    },
  });

  if (apptQuery.isLoading) return <LoadingState />;
  if (apptQuery.error || !apptQuery.data) return <ErrorState message={extractApiError(apptQuery.error).message} onRetry={apptQuery.refetch} />;

  const appt = apptQuery.data;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Reschedule Appointment</h1>
          <p className="subtitle">{appt.patientName} · {appt.treatmentName} · original fee & receipt preserved</p>
        </div>
        <StatusBadge status={appt.status} />
      </div>

      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

      <div className="card stack" style={{ maxWidth: 740 }}>
        <p className="small muted">
          Current booking: <strong>{appt.doctorName}</strong> on {formatDateTime(appt.startAt)} (version {appt.version})
        </p>

        <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="field">
            <label>Replacement doctor (same department & treatment)</label>
            <select className="select" value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setStartAt(''); }}>
              {doctorsQuery.data?.map((d) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Replacement date</label>
            <input type="date" className="input" min={todayLocalDate()} max={addDays(todayLocalDate(), 30)} value={date} onChange={(e) => { setDate(e.target.value); setStartAt(''); }} />
          </div>
        </div>

        <div className="field">
          <label>Available slots</label>
          {slotsQuery.isLoading && <p className="small muted">Loading slots…</p>}
          {slotsQuery.data && slotsQuery.data.length === 0 && (
            <div className="alert alert-warning">No open slots on this date for the selected doctor.</div>
          )}
          {slotsQuery.data && slotsQuery.data.length > 0 && (
            <div className="slot-grid">
              {slotsQuery.data.map((s) => (
                <button key={s.startAt} type="button" className={`slot-btn ${startAt === s.startAt ? 'selected' : ''}`} onClick={() => setStartAt(s.startAt)}>
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <label>Reason</label>
          <input className="input" required value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>

        <button type="button" className="btn btn-primary" disabled={!startAt || !reason.trim() || rescheduleMutation.isPending} onClick={() => rescheduleMutation.mutate()}>
          Confirm reschedule
        </button>
      </div>
    </div>
  );
};
