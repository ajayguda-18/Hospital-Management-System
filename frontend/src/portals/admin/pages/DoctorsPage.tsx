import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../../../api/client';
import type { AdminDoctor, Department, DoctorOnboardingResponse, Treatment } from '../../../types/api';
import { ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const AdminDoctorsPage: React.FC = () => {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [onboardResult, setOnboardResult] = useState<DoctorOnboardingResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    email: '',
    departmentId: '',
    fullName: '',
    specialization: '',
    registrationNumber: '',
    yearsExperience: 5,
    phone: '',
    bio: '',
    treatmentIds: [] as string[],
  });

  const { data: doctors, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-doctors'],
    queryFn: async () => (await api.get<AdminDoctor[]>('/admin/doctors')).data,
  });

  const { data: departments } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: async () => (await api.get<Department[]>('/departments?includeInactive=true')).data,
  });

  const { data: treatments } = useQuery({
    queryKey: ['treatments-for-dept', form.departmentId],
    queryFn: async () => (await api.get<Treatment[]>(`/treatments?departmentId=${form.departmentId}`)).data,
    enabled: Boolean(form.departmentId),
  });

  const createMutation = useMutation({
    mutationFn: async () => (await api.post<DoctorOnboardingResponse>('/admin/doctors', form)).data,
    onSuccess: (res) => {
      setOnboardResult(res);
      setShowForm(false);
      setNotice(null);
      setForm({ email: '', departmentId: '', fullName: '', specialization: '', registrationNumber: '', yearsExperience: 5, phone: '', bio: '', treatmentIds: [] });
      qc.invalidateQueries({ queryKey: ['admin-doctors'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (e) => setNotice(extractApiError(e).message),
  });

  const toggleActive = useMutation({
    mutationFn: async (d: AdminDoctor) => (await api.patch(`/admin/doctors/${d.id}`, { active: !d.active })).data,
    onSuccess: () => {
      setNotice(null);
      qc.invalidateQueries({ queryKey: ['admin-doctors'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (e) => setNotice(extractApiError(e).message),
  });

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Doctors</h1>
          <p className="subtitle">Onboard, inspect, and activate/deactivate hospital doctors</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Close form' : '+ Onboard doctor'}
        </button>
      </div>

      {notice && <div className="alert alert-error">{notice}</div>}
      {onboardResult && (
        <div className="alert alert-success" role="status">
          <div>
            <strong>{onboardResult.doctor.fullName}</strong> created! Temporary password (shown once):{' '}
            <code style={{ fontWeight: 700 }}>{onboardResult.temporaryPassword}</code>
            <div className="small">The doctor will be forced to change this password on first login.</div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOnboardResult(null)}>Dismiss</button>
        </div>
      )}

      {showForm && (
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
        >
          <h2>Onboard New Doctor</h2>
          <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="field"><label>Full name</label><input className="input" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
            <div className="field"><label>Email</label><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="field">
              <label>Department</label>
              <select className="select" required value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value, treatmentIds: [] })}>
                <option value="">Select department</option>
                {departments?.filter((d) => d.active).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="field"><label>Specialization</label><input className="input" required value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
            <div className="field"><label>Registration Number</label><input className="input" required value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} /></div>
            <div className="field"><label>Years Experience</label><input className="input" type="number" min={0} max={70} value={form.yearsExperience} onChange={(e) => setForm({ ...form, yearsExperience: Number(e.target.value) })} /></div>
          </div>
          {treatments && treatments.length > 0 && (
            <div className="field">
              <label>Eligible treatments</label>
              <div className="row">
                {treatments.map((t) => (
                  <label key={t.id} className="badge badge-sage" style={{ cursor: 'pointer', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={form.treatmentIds.includes(t.id)}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          treatmentIds: e.target.checked
                            ? [...form.treatmentIds, t.id]
                            : form.treatmentIds.filter((id) => id !== t.id),
                        })
                      }
                    />
                    {t.name}
                  </label>
                ))}
              </div>
            </div>
          )}
          <div>
            <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating…' : 'Create doctor account'}
            </button>
          </div>
        </form>
      )}

      {isLoading && <LoadingState />}
      {error && <ErrorState message={extractApiError(error).message} onRetry={refetch} />}
      {doctors && (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Doctor</th><th>Department</th><th>Email</th><th>Reg #</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d.id}>
                  <td><strong>{d.fullName}</strong><div className="small muted">{d.specialization}</div></td>
                  <td>{d.departmentName}</td>
                  <td>{d.email}</td>
                  <td>{d.registrationNumber}</td>
                  <td><StatusBadge status={d.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${d.active ? 'btn-danger' : 'btn-secondary'}`}
                      onClick={() => toggleActive.mutate(d)}
                      disabled={toggleActive.isPending}
                    >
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
