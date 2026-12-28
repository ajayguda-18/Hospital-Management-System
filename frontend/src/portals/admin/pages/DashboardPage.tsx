import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, CalendarDays, CheckCircle2, Clock3, Stethoscope, Users } from 'lucide-react';
import { api, extractApiError } from '../../../api/client';
import type { AdminDashboard, Appointment, PageResponse } from '../../../types/api';
import { addDays, formatDateTime, todayLocalDate } from '../../../utils/format';
import { DashboardStatCard } from '../../../components/DashboardStatCard';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const AdminDashboardPage: React.FC = () => {
  const [from, setFrom] = useState(addDays(todayLocalDate(), -29));
  const [to, setTo] = useState(todayLocalDate());

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-dashboard', from, to],
    queryFn: async () => (await api.get<AdminDashboard>(`/admin/dashboard?from=${from}&to=${to}`)).data,
  });
  const recentAppointments = useQuery({
    queryKey: ['admin-dashboard-recent-appointments'],
    queryFn: async () => (await api.get<PageResponse<Appointment>>('/appointments?page=0&size=5')).data,
  });

  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  const statusData = Object.entries(data.statusBreakdown).map(([status, count]) => ({
    status: status.replace(/_/g, ' '),
    count,
  }));

  return (
    <div className="dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <span className="eyebrow dashboard-eyebrow">Operations overview</span>
          <h1>Admin dashboard</h1>
          <p>Monitor appointments, hospital teams, and operational signals.</p>
        </div>
        <div className="dashboard-header-actions">
          <Link to="/admin/appointments" className="btn btn-secondary">
            <CalendarDays size={16} /> Manage appointments
          </Link>
          <Link to="/admin/doctors" className="btn btn-teal">
            <Users size={16} /> Onboard doctor
          </Link>
        </div>
      </div>

      <div className="dashboard-stat-grid">
        <DashboardStatCard
          label="Completed appointments"
          value={data.completedVisits}
          icon={<CheckCircle2 size={18} />}
          detail={`${data.from} – ${data.to}`}
          tone="teal"
        />
        <DashboardStatCard
          label="Active doctors"
          value={data.activeDoctors}
          icon={<Stethoscope size={18} />}
          detail="Current roster"
          tone="blue"
        />
        <DashboardStatCard
          label="Pending leave requests"
          value={data.pendingLeaves}
          icon={<Clock3 size={18} />}
          detail="Need review"
          tone="amber"
        />
        <DashboardStatCard
          label="Reschedule queue"
          value={data.rescheduleQueue}
          icon={<Activity size={18} />}
          detail="Appointments needing action"
          tone="green"
        />
      </div>

      <div className="dashboard-content-grid admin-dashboard-content">
        <section className="dashboard-panel admin-chart-panel">
          <div className="dashboard-panel-heading admin-chart-heading">
            <div>
              <span className="panel-kicker">Appointment analytics</span>
              <h2>Completed visits by department</h2>
            </div>
            <div className="date-range-controls">
              <label>
                <span>From</span>
                <input type="date" className="input" aria-label="From date" value={from} onChange={(event) => setFrom(event.target.value)} />
              </label>
              <label>
                <span>To</span>
                <input type="date" className="input" aria-label="To date" value={to} onChange={(event) => setTo(event.target.value)} />
              </label>
            </div>
          </div>
          {data.departmentVisits.length === 0 ? (
            <EmptyState title="No completed visits in this date range" />
          ) : (
            <div className="dashboard-chart">
              <ResponsiveContainer>
                <BarChart data={data.departmentVisits} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EEF2" vertical={false} />
                  <XAxis dataKey="departmentName" tickLine={false} axisLine={false} tick={{ fill: '#66798A', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#66798A', fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="visits" name="Completed visits" fill="#F3A21B" radius={[5, 5, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <aside className="dashboard-panel admin-signals-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-kicker">Needs attention</span>
              <h2>Signals</h2>
            </div>
            <span className="signal-indicator" />
          </div>
          <Link to="/admin/leaves" className="signal-row">
            <span className="signal-icon signal-icon-amber"><Clock3 size={17} /></span>
            <span><strong>Pending leave requests</strong><small>Review doctor requests</small></span>
            <b>{data.pendingLeaves}</b>
          </Link>
          <Link to="/admin/appointments?status=RESCHEDULE_REQUIRED" className="signal-row">
            <span className="signal-icon signal-icon-teal"><CalendarDays size={17} /></span>
            <span><strong>Rescheduling required</strong><small>Resolve appointment conflicts</small></span>
            <b>{data.rescheduleQueue}</b>
          </Link>
          <Link to="/admin/doctors" className="signal-row">
            <span className="signal-icon signal-icon-blue"><Users size={17} /></span>
            <span><strong>Doctor roster</strong><small>Manage hospital doctors</small></span>
            <b>{data.activeDoctors}</b>
          </Link>
          <div className="status-breakdown">
            <h3>Appointment status</h3>
            {statusData.map(({ status, count }) => (
              <div className="status-breakdown-row" key={status}>
                <span>{status}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
          <Link to="/admin/reports" className="signals-footer-link">Open reports <span aria-hidden="true">→</span></Link>
        </aside>
      </div>

      <section className="dashboard-panel recent-admin-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="panel-kicker">Latest activity</span>
            <h2>Recent appointments</h2>
          </div>
          <Link to="/admin/appointments" className="text-link">View all <span aria-hidden="true">→</span></Link>
        </div>
        {recentAppointments.isLoading && <LoadingState />}
        {recentAppointments.error && (
          <ErrorState
            message={extractApiError(recentAppointments.error).message}
            onRetry={recentAppointments.refetch}
          />
        )}
        {recentAppointments.data?.items.length === 0 && <EmptyState title="No appointments to show" />}
        {Boolean(recentAppointments.data?.items.length) && (
          <div className="table-wrap dashboard-table-wrap">
            <table className="data-table dashboard-table">
              <thead><tr><th>Patient</th><th>Doctor</th><th>Date & time</th><th>Status</th><th>Payment</th><th></th></tr></thead>
              <tbody>
                {recentAppointments.data?.items.map((appointment) => (
                  <tr key={appointment.id}>
                    <td><strong>{appointment.patientName}</strong></td>
                    <td>{appointment.doctorName}</td>
                    <td>{formatDateTime(appointment.startAt)}</td>
                    <td><StatusBadge status={appointment.status} /></td>
                    <td><StatusBadge status={appointment.paymentStatus} /></td>
                    <td>
                      {appointment.status === 'BOOKED' || appointment.status === 'RESCHEDULE_REQUIRED' ? (
                        <Link to={`/admin/appointments/${appointment.id}/reschedule`} className="table-action-link">Review</Link>
                      ) : <span className="muted">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
