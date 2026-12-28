import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, extractApiError } from '../api/client';
import type { ProfileResponse } from '../types/api';
import { ErrorState, LoadingState } from './StatusBadge';

export const ProfilePage: React.FC = () => {
  const qc = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['me-profile'],
    queryFn: async () => (await api.get<ProfileResponse>('/me/profile')).data,
  });

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    if (data) {
      setFullName(data.fullName || '');
      setPhone(data.phone || '');
      setDateOfBirth(data.dateOfBirth || '');
      setBio(data.bio || '');
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload =
        data?.role === 'PATIENT'
          ? { fullName, phone, dateOfBirth: dateOfBirth || undefined }
          : data?.role === 'DOCTOR'
          ? { phone, bio }
          : {};
      return (await api.patch<ProfileResponse>('/me/profile', payload)).data;
    },
    onSuccess: () => {
      setMessage('Profile updated.');
      setErrMsg(null);
      qc.invalidateQueries({ queryKey: ['me-profile'] });
    },
    onError: (e) => {
      setMessage(null);
      setErrMsg(extractApiError(e).message);
    },
  });

  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Profile</h1>
          <p className="subtitle">Manage your personal and contact information</p>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {errMsg && <div className="alert alert-error">{errMsg}</div>}

      <div className="card stack" style={{ maxWidth: 640 }}>
        <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="field">
            <label>Email</label>
            <input className="input" value={data.email} disabled />
          </div>
          <div className="field">
            <label>Role</label>
            <input className="input" value={data.role.replace('_', ' ')} disabled />
          </div>
        </div>

        {data.role === 'DOCTOR' && (
          <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="field">
              <label>Department</label>
              <input className="input" value={data.departmentName || ''} disabled />
            </div>
            <div className="field">
              <label>Registration No.</label>
              <input className="input" value={data.registrationNumber || ''} disabled />
            </div>
            <div className="field">
              <label>Specialization</label>
              <input className="input" value={data.specialization || ''} disabled />
            </div>
            <div className="field">
              <label>Experience (years)</label>
              <input className="input" value={data.yearsExperience ?? 0} disabled />
            </div>
          </div>
        )}

        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          {data.role === 'PATIENT' && (
            <>
              <div className="field">
                <label htmlFor="pf-name">Full name</label>
                <input id="pf-name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="pf-dob">Date of birth</label>
                <input id="pf-dob" type="date" className="input" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
              </div>
            </>
          )}

          {data.role !== 'SUPER_ADMIN' && (
            <div className="field">
              <label htmlFor="pf-phone">Phone</label>
              <input id="pf-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          )}

          {data.role === 'DOCTOR' && (
            <div className="field">
              <label htmlFor="pf-bio">Bio</label>
              <textarea id="pf-bio" className="textarea" value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>
          )}

          {data.role !== 'SUPER_ADMIN' && (
            <div>
              <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
                {mutation.isPending ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
