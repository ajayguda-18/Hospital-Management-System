import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, Clock3, Stethoscope } from 'lucide-react';
import { api, extractApiError } from '../../../api/client';
import type { DoctorDashboard } from '../../../types/api';
import { formatDate, formatDateTime } from '../../../utils/format';
import { DashboardStatCard } from '../../../components/DashboardStatCard';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';

export const DoctorDashboardPage: React.FC = () => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['doctor-dashboard'],
    queryFn: async () => (await api.get<DoctorDashboard>('/doctor/dashboard')).data,
  });

  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  return (
    <div className="dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <span className="eyebrow dashboard-eyebrow">Doctor workspace · {formatDate(data.date)}</span>
          <h1>Good day, Doctor</h1>
          <p>Your schedule, patient visits, and leave balance for today.</p>
        </div>
        <Link to="/doctor/schedule" className="btn btn-teal">
          <CalendarDays size={17} /> Manage availability
        </Link>
      </div>

      <div className="dashboard-stat-grid">
        <DashboardStatCard
          label="Scheduled today"
          value={data.todayBookedCount}
          icon={<CalendarDays size={18} />}
          detail="Booked patient visits"
          tone="teal"
        />
        <DashboardStatCard
          label="Completed today"
          value={data.todayCompletedCount}
          icon={<CheckCircle2 size={18} />}
          detail="Visits completed"
          tone="green"
        />
        <DashboardStatCard
          label="Pending leave requests"
          value={data.pendingLeaveCount}
          icon={<Clock3 size={18} />}
          detail="Awaiting review"
          tone="amber"
        />
        <DashboardStatCard
          label="Leave balance"
          value={`${data.leaveBalance.remainingWorkdays} days`}
          icon={<Stethoscope size={18} />}
          detail={`${data.leaveBalance.approvedWorkdays} of ${data.leaveBalance.annualLimit} used`}
          tone="blue"
        />
      </div>

      <div className="dashboard-content-grid doctor-dashboard-content">
        <section className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-kicker">Your clinic queue</span>
              <h2>Today's appointments</h2>
            </div>
            <Link to="/doctor/appointments" className="text-link">View all <span aria-hidden="true">→</span></Link>
          </div>
          {data.todayAppointments.length === 0 ? (
            <EmptyState title="No visits scheduled today" description="New appointments will appear here when patients book." />
          ) : (
            <div className="table-wrap dashboard-table-wrap">
              <table className="data-table dashboard-table">
                <thead>
                  <tr><th>Patient</th><th>Time</th><th>Treatment</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {data.todayAppointments.map((appointment) => (
                    <tr key={appointment.id}>
                      <td><strong>{appointment.patientName}</strong></td>
                      <td>{formatDateTime(appointment.startAt)}</td>
                      <td>{appointment.treatmentName}</td>
                      <td><StatusBadge status={appointment.status} /></td>
                      <td>
                        <Link to={`/doctor/appointments/${appointment.id}`} className="table-action-link">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="dashboard-panel doctor-availability-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-kicker">Schedule & leave</span>
              <h2>Availability</h2>
            </div>
            <Clock3 size={19} className="panel-heading-icon" />
          </div>
          <div className="availability-balance">
            <span className="availability-number">{data.leaveBalance.remainingWorkdays}</span>
            <span><strong>leave days remaining</strong><small>for {data.leaveBalance.year}</small></span>
          </div>
          <div className="availability-progress" aria-label={`${data.leaveBalance.remainingWorkdays} leave days remaining`}>
            <span
              style={{
                width: `${data.leaveBalance.annualLimit > 0
                  ? Math.min(100, Math.max(0, (data.leaveBalance.remainingWorkdays / data.leaveBalance.annualLimit) * 100))
                  : 0}%`,
              }}
            />
          </div>
          <p className="small muted">
            {data.leaveBalance.pendingWorkdays} workdays are currently pending approval.
          </p>
          <div className="doctor-dashboard-actions">
            <Link to="/doctor/schedule" className="btn btn-secondary btn-sm">Edit working hours</Link>
            <Link to="/doctor/leaves" className="btn btn-teal btn-sm">Request leave</Link>
          </div>
        </aside>
      </div>
    </div>
  );
};
