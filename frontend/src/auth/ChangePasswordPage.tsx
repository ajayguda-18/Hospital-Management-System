import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { api, extractApiError, refreshCsrfToken } from '../api/client';
import { useAuth } from './AuthContext';
import { homePathForRole } from '../utils/format';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters').max(72),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof schema>;

export const ChangePasswordPage: React.FC = () => {
  const { refreshMe, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      await api.post('/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      await refreshCsrfToken();
      const me = await refreshMe();
      if (me) navigate(homePathForRole(me.role), { replace: true });
      else navigate('/login', { replace: true });
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card stack">
        <div>
          <h1>Set a new password</h1>
          <p className="subtitle">For security, please replace your temporary password before continuing.</p>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="field">
            <label htmlFor="currentPassword">Current (temporary) password</label>
            <input id="currentPassword" type="password" className="input" {...register('currentPassword')} />
            {errors.currentPassword && <span className="field-error">{errors.currentPassword.message}</span>}
          </div>

          <div className="field">
            <label htmlFor="newPassword">New password</label>
            <input id="newPassword" type="password" className="input" {...register('newPassword')} />
            {errors.newPassword && <span className="field-error">{errors.newPassword.message}</span>}
          </div>

          <div className="field">
            <label htmlFor="confirmPassword">Confirm new password</label>
            <input id="confirmPassword" type="password" className="input" {...register('confirmPassword')} />
            {errors.confirmPassword && <span className="field-error">{errors.confirmPassword.message}</span>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Updating…' : 'Update password'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={logout}>
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
};
