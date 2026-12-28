import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, Bell, CalendarDays, ClipboardList, CreditCard, FileText } from 'lucide-react';
import { api, extractApiError } from '../../../api/client';
import type { Appointment, PageResponse, PatientDashboard } from '../../../types/api';
import { formatDateTime, formatMoney } from '../../../utils/format';
import { DashboardStatCard } from '../../../components/DashboardStatCard';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../../components/StatusBadge';
import { PatientBookingForm } from './BookAppointmentPage';

export const PatientDashboardPage: React.FC = () => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['patient-dashboard'],
    queryFn: async () => (await api.get<PatientDashboard>('/patient/dashboard')).data,
  });
  const recentAppointments = useQuery({
    queryKey: ['appointments', 'patient', 'recent'],
    queryFn: async () => (await api.get<PageResponse<Appointment>>('/appointments?page=0&size=5')).data,
  });

  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState message={extractApiError(error).message} onRetry={refetch} />;

  return (
    <div className="dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <span className="eyebrow dashboard-eyebrow">Patient portal</span>
          <h1>Your care, at a glance</h1>
          <p>Track appointments, manage records, and book your next visit.</p>
        </div>
        <Link to="#book-appointment" className="btn btn-teal">
          <CalendarDays size={17} /> Book appointment
        </Link>
      </div>

      <div className="dashboard-stat-grid">
        <DashboardStatCard
          label="Upcoming appointments"
          value={data.upcomingAppointment ? 1 : 0}
          icon={<CalendarDays size={18} />}
          detail={data.upcomingAppointment ? 'Next visit scheduled' : 'No visits scheduled'}
          tone="teal"
        />
        <DashboardStatCard
          label="Pending payments"
          value={data.outstandingPaymentCount}
          icon={<CreditCard size={18} />}
          detail={formatMoney(data.outstandingPaymentTotal, data.currency)}
          tone="amber"
        />
        <DashboardStatCard
          label="Medical records"
          value={data.prescriptionCount}
          icon={<FileText size={18} />}
          detail="Finalized prescriptions"
          tone="blue"
        />
        <DashboardStatCard
          label="Notifications"
          value={data.unreadNotifications}
          icon={<Bell size={18} />}
          detail="Unread messages"
          tone="green"
        />
      </div>

      <div className="dashboard-content-grid patient-dashboard-content">
        <section className="dashboard-panel next-appointment-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-kicker">Coming up</span>
              <h2>Next appointment</h2>
            </div>
            <CalendarDays size={19} className="panel-heading-icon" />
          </div>
          {data.upcomingAppointment ? (
            <>
              <div className="next-appointment-date">
                <strong>{formatDateTime(data.upcomingAppointment.startAt)}</strong>
                <StatusBadge status={data.upcomingAppointment.status} />
              </div>
              <div className="appointment-doctor-line">
                <span className="appointment-avatar">{data.upcomingAppointment.doctorName.slice(0, 1)}</span>
                <div>
                  <strong>{data.upcomingAppointment.doctorName}</strong>
                  <span>{data.upcomingAppointment.doctorSpecialization}</span>
                </div>
              </div>
              <div className="appointment-detail-line">
                <span>{data.upcomingAppointment.treatmentName}</span>
                <span>{data.upcomingAppointment.departmentName}</span>
              </div>
              <div className="appointment-panel-actions">
                <Link to={`/patient/appointments/${data.upcomingAppointment.id}`} className="btn btn-secondary btn-sm">
                  View appointment
                </Link>
                {data.upcomingAppointment.paymentStatus === 'UNPAID' && (
                  <Link to="/patient/payments" className="btn btn-teal btn-sm">Complete payment</Link>
                )}
              </div>
            </>
          ) : (
            <div className="panel-empty">
              <span className="panel-empty-icon"><CalendarDays size={20} /></span>
              <p>No upcoming appointment</p>
              <span>Choose a doctor and a time that works for you.</span>
              <a href="#book-appointment" className="text-link">Book a visit <span aria-hidden="true">→</span></a>
            </div>
          )}
        </section>

        <section className="dashboard-panel recent-appointments-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="panel-kicker">Your care history</span>
              <h2>Recent appointments</h2>
            </div>
            <Link to="/patient/appointments" className="text-link">View all <span aria-hidden="true">→</span></Link>
          </div>
          {recentAppointments.isLoading && <LoadingState />}
          {recentAppointments.error && (
            <ErrorState
              message={extractApiError(recentAppointments.error).message}
              onRetry={recentAppointments.refetch}
            />
          )}
          {recentAppointments.data?.items.length === 0 && (
            <EmptyState title="No appointments yet" description="Your upcoming and completed visits will appear here." />
          )}
          {Boolean(recentAppointments.data?.items.length) && (
            <div className="table-wrap dashboard-table-wrap">
              <table className="data-table dashboard-table">
                <thead>
                  <tr><th>Doctor</th><th>Date</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {recentAppointments.data?.items.map((appointment) => (
                    <tr key={appointment.id}>
                      <td>
                        <strong>{appointment.doctorName}</strong>
                        <span className="table-subtext">{appointment.treatmentName}</span>
                      </td>
                      <td>{formatDateTime(appointment.startAt)}</td>
                      <td><StatusBadge status={appointment.status} /></td>
                      <td>
                        <Link to={`/patient/appointments/${appointment.id}`} className="table-action-link" aria-label={`View appointment with ${appointment.doctorName}`}>
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section id="book-appointment" className="dashboard-panel booking-dashboard-panel">
        <div className="dashboard-panel-heading">
          <div>
            <span className="panel-kicker">Get the care you need</span>
            <h2>Book an appointment</h2>
          </div>
          <Activity size={19} className="panel-heading-icon" />
        </div>
        <PatientBookingForm embedded />
      </section>

      {data.latestCompletedVisit && (
        <section className="latest-visit-strip">
          <span className="latest-visit-icon"><ClipboardList size={18} /></span>
          <div>
            <strong>Latest completed visit</strong>
            <span>{data.latestCompletedVisit.doctorName} · {formatDateTime(data.latestCompletedVisit.startAt)}</span>
          </div>
          <Link to={`/patient/appointments/${data.latestCompletedVisit.id}`} className="text-link">View summary <span aria-hidden="true">→</span></Link>
        </section>
      )}
    </div>
  );
};
