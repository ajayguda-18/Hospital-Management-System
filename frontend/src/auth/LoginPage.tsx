import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from './AuthContext';
import { extractApiError } from '../api/client';
import { homePathForRole } from '../utils/format';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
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
      const me = await login(values.email, values.password);
      if (me.mustChangePassword) {
        navigate('/change-password', { replace: true });
      } else {
        navigate(homePathForRole(me.role), { replace: true });
      }
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card stack">
        <div className="brand" style={{ padding: 0 }}>
          <div className="brand-mark">SH</div>
          <div>
            <h1>Sign in</h1>
            <p className="small muted">Smart Hospital Management System</p>
          </div>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" className="input" {...register('email')} />
            {errors.email && <span className="field-error">{errors.email.message}</span>}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" className="input" {...register('password')} />
            {errors.password && <span className="field-error">{errors.password.message}</span>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="small muted" style={{ textAlign: 'center' }}>
          New patient? <Link to="/register" style={{ color: 'var(--text-primary)', fontWeight: 650 }}>Create an account</Link>
        </p>
      </div>
    </div>
  );
};
