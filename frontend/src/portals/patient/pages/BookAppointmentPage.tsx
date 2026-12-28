import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock3 } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { Appointment, Doctor, Slot } from '../../../types/api';
import { addDays, formatMoney, todayLocalDate } from '../../../utils/format';
import { ErrorState, LoadingState } from '../../../components/StatusBadge';

interface PatientBookingFormProps {
  embedded?: boolean;
  onBooked?: () => void;
}

export const PatientBookingForm: React.FC<PatientBookingFormProps> = ({
  embedded = false,
  onBooked,
}) => {
  const { doctorId: routeDoctorId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [selectedDoctorId, setSelectedDoctorId] = useState(routeDoctorId || '');
  const doctorId = routeDoctorId || selectedDoctorId;
  const [treatmentId, setTreatmentId] = useState(searchParams.get('treatmentId') || '');
  const [date, setDate] = useState(addDays(todayLocalDate(), 1));
  const [selectedSlot, setSelectedSlot] = useState('');
  const [reason, setReason] = useState('');
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);
  const [bookingNotice, setBookingNotice] = useState<string | null>(null);

  const doctorsQuery = useQuery({
    queryKey: ['doctors', 'booking-options'],
    queryFn: async () => (await api.get<Doctor[]>('/doctors')).data,
    enabled: embedded && !routeDoctorId,
  });

  const doctorQuery = useQuery({
    queryKey: ['doctor', doctorId],
    queryFn: async () => (await api.get<Doctor>(`/doctors/${doctorId}`)).data,
    enabled: Boolean(doctorId),
  });
  const doctor = doctorQuery.data;

  useEffect(() => {
    if (doctor) {
      const selectedTreatmentIsAvailable = doctor.treatments.some((treatment) => treatment.id === treatmentId);
      if (!selectedTreatmentIsAvailable) {
        setTreatmentId(doctor.treatments[0]?.id || '');
      }
    } else if (doctorId) {
      setTreatmentId('');
    }
  }, [doctor, doctorId, treatmentId]);

  const slotsQuery = useQuery({
    queryKey: ['slots', doctorId, date, treatmentId],
    queryFn: async () => {
      const qs = new URLSearchParams({ date });
      if (treatmentId) qs.set('treatmentId', treatmentId);
      return (await api.get<Slot[]>(`/doctors/${doctorId}/availability?${qs.toString()}`)).data;
    },
    enabled: Boolean(doctorId && date && treatmentId),
  });

  const bookMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<Appointment>('/patient/appointments', {
          doctorId,
          treatmentId,
          startAt: selectedSlot,
          reasonForVisit: reason.trim() || undefined,
        })
      ).data,
    onSuccess: (appointment) => {
      qc.invalidateQueries({ queryKey: ['appointments'] });
      qc.invalidateQueries({ queryKey: ['patient-dashboard'] });
      qc.invalidateQueries({ queryKey: ['slots', doctorId, date, treatmentId] });
      if (embedded) {
        setBookingNotice(`Your appointment with ${appointment.doctorName} has been booked.`);
        setSelectedSlot('');
        setReason('');
        onBooked?.();
      } else {
        navigate(`/patient/appointments/${appointment.id}`);
      }
    },
    onError: (err) => {
      const parsed = extractApiError(err);
      setConflictMsg(parsed.message);
      if (parsed.status === 409) {
        setSelectedSlot('');
        slotsQuery.refetch();
      }
    },
  });

  if (!embedded && doctorQuery.isLoading) return <LoadingState />;
  if (!embedded && (doctorQuery.error || !doctor)) {
    return <ErrorState message={extractApiError(doctorQuery.error).message} onRetry={doctorQuery.refetch} />;
  }

  const selectedTreatment = doctor?.treatments.find((treatment) => treatment.id === treatmentId);

  return (
    <div className={`booking-card ${embedded ? 'booking-card-embedded' : ''}`}>
      {conflictMsg && <div className="alert alert-error" role="alert">{conflictMsg}</div>}
      {bookingNotice && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} />
          <span>{bookingNotice}</span>
          <button type="button" className="alert-dismiss" onClick={() => setBookingNotice(null)} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}
      {embedded && doctorsQuery.error && (
        <ErrorState message={extractApiError(doctorsQuery.error).message} onRetry={doctorsQuery.refetch} />
      )}
      {doctorQuery.error && embedded && (
        <ErrorState message={extractApiError(doctorQuery.error).message} onRetry={doctorQuery.refetch} />
      )}

      <div className="booking-layout">
        <div className="booking-fields">
          {embedded && !routeDoctorId && (
            <div className="field">
              <label htmlFor="bk-doctor">Doctor</label>
              <select
                id="bk-doctor"
                className="select"
                value={selectedDoctorId}
                disabled={doctorsQuery.isLoading || Boolean(doctorsQuery.error)}
                onChange={(event) => {
                  setSelectedDoctorId(event.target.value);
                  setTreatmentId('');
                  setSelectedSlot('');
                  setConflictMsg(null);
                }}
              >
                <option value="">{doctorsQuery.isLoading ? 'Loading doctors…' : 'Select a doctor'}</option>
                {doctorsQuery.data?.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.fullName} · {option.specialization}
                  </option>
                ))}
              </select>
            </div>
          )}

          {routeDoctorId && doctor && (
            <div className="booking-doctor-summary">
              <span className="booking-doctor-avatar">{doctor.fullName.slice(0, 1)}</span>
              <span><strong>{doctor.fullName}</strong><small>{doctor.specialization} · {doctor.departmentName}</small></span>
            </div>
          )}

          <div className="booking-field-row">
            <div className="field">
              <label htmlFor="bk-treatment">Treatment</label>
              <select
                id="bk-treatment"
                className="select"
                value={treatmentId}
                disabled={!doctor || doctor.treatments.length === 0}
                onChange={(event) => {
                  setTreatmentId(event.target.value);
                  setSelectedSlot('');
                  setConflictMsg(null);
                }}
              >
                <option value="">Select treatment</option>
                {doctor?.treatments.map((treatment) => (
                  <option key={treatment.id} value={treatment.id}>
                    {treatment.name} ({formatMoney(treatment.fee, treatment.currency)})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="bk-date">Appointment date</label>
              <input
                id="bk-date"
                type="date"
                className="input"
                min={todayLocalDate()}
                max={addDays(todayLocalDate(), 30)}
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  setSelectedSlot('');
                  setConflictMsg(null);
                }}
              />
            </div>
          </div>

          <div className="field">
            <label><Clock3 size={15} /> Available times</label>
            {!doctorId && <p className="booking-hint">Select a doctor to see available appointment times.</p>}
            {doctorId && !treatmentId && <p className="booking-hint">Select a treatment to see available appointment times.</p>}
            {slotsQuery.isLoading && <p className="booking-hint">Loading available times…</p>}
            {slotsQuery.error && (
              <ErrorState message={extractApiError(slotsQuery.error).message} onRetry={slotsQuery.refetch} />
            )}
            {slotsQuery.data?.length === 0 && (
              <div className="alert alert-warning">
                No available times on this date. Try another weekday within the next 30 days.
              </div>
            )}
            {Boolean(slotsQuery.data?.length) && (
              <div className="slot-grid" role="radiogroup" aria-label="Available appointment times">
                {slotsQuery.data?.map((slot) => (
                  <button
                    key={slot.startAt}
                    type="button"
                    role="radio"
                    aria-checked={selectedSlot === slot.startAt}
                    className={`slot-btn ${selectedSlot === slot.startAt ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedSlot(slot.startAt);
                      setConflictMsg(null);
                      setBookingNotice(null);
                    }}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="field">
            <label htmlFor="bk-reason">Reason for visit <span className="muted">(optional)</span></label>
            <textarea
              id="bk-reason"
              className="textarea"
              maxLength={500}
              placeholder="Tell the doctor what you would like help with"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>

          <div className="booking-submit-row">
            <div>
              <span className="small muted">Consultation fee</span>
              <strong className="booking-fee">
                {selectedTreatment ? formatMoney(selectedTreatment.fee, selectedTreatment.currency) : 'Select a treatment'}
              </strong>
            </div>
            <button
              type="button"
              className="btn btn-teal"
              disabled={!doctorId || !selectedSlot || !treatmentId || bookMutation.isPending}
              onClick={() => {
                setConflictMsg(null);
                setBookingNotice(null);
                bookMutation.mutate();
              }}
            >
              {bookMutation.isPending ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </div>

        <aside className="booking-guide">
          <h3>Before you book</h3>
          <ul>
            <li><span className="guide-step">1</span><span><strong>Choose your care</strong><small>Select a doctor and treatment.</small></span></li>
            <li><span className="guide-step">2</span><span><strong>Pick a time</strong><small>Available visits are shown in hospital time.</small></span></li>
            <li><span className="guide-step">3</span><span><strong>Confirm your visit</strong><small>You can review it in My Appointments.</small></span></li>
          </ul>
          <div className="booking-guide-note">Appointments are 30 minutes. Payment is recorded separately after booking.</div>
        </aside>
      </div>
    </div>
  );
};

export const BookAppointmentPage: React.FC = () => {
  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Book appointment</h1>
          <p className="subtitle">Choose an available appointment time with one of our doctors.</p>
        </div>
      </div>
      <PatientBookingForm />
    </div>
  );
};
