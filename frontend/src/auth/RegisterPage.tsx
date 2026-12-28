import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from './AuthContext';
import { extractApiError } from '../api/client';

const schema = z.object({
  fullName: z.string().min(2, 'Enter your full name').max(120),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
  phone: z.string().max(30).optional(),
  dateOfBirth: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export const RegisterPage: React.FC = () => {
  const { register: registerPatient } = useAuth();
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
      await registerPatient(values);
      navigate('/patient/dashboard', { replace: true });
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
            <h1>Patient Registration</h1>
            <p className="small muted">Create your SHMS patient portal account</p>
          </div>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="field">
            <label htmlFor="fullName">Full name</label>
            <input id="fullName" className="input" autoComplete="name" {...register('fullName')} />
            {errors.fullName && <span className="field-error">{errors.fullName.message}</span>}
          </div>

          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" className="input" autoComplete="email" {...register('email')} />
            {errors.email && <span className="field-error">{errors.email.message}</span>}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" className="input" autoComplete="new-password" {...register('password')} />
            {errors.password && <span className="field-error">{errors.password.message}</span>}
          </div>

          <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="field">
              <label htmlFor="phone">Phone (optional)</label>
              <input id="phone" className="input" {...register('phone')} />
            </div>
            <div className="field">
              <label htmlFor="dob">Date of birth</label>
              <input id="dob" type="date" className="input" {...register('dateOfBirth')} />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="small muted" style={{ textAlign: 'center' }}>
          Already registered? <Link to="/login" style={{ color: 'var(--text-primary)', fontWeight: 650 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};
