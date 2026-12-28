import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, RoleRoute } from './RouteGuards';
import { AdminLayout, DoctorLayout, PatientLayout } from '../layouts/RoleLayouts';
import { LoginPage } from '../auth/LoginPage';
import { RegisterPage } from '../auth/RegisterPage';
import { ChangePasswordPage } from '../auth/ChangePasswordPage';
import { ForbiddenPage, NotFoundPage, WelcomePage } from '../components/SystemPages';
import { NotificationsPage } from '../components/NotificationsPage';
import { ProfilePage } from '../components/ProfilePage';

import { PatientDashboardPage } from '../portals/patient/pages/DashboardPage';
import { PatientDoctorsPage } from '../portals/patient/pages/DoctorsPage';
import { PatientDoctorDetailsPage } from '../portals/patient/pages/DoctorDetailsPage';
import { PatientTreatmentsPage } from '../portals/patient/pages/TreatmentsPage';
import { BookAppointmentPage } from '../portals/patient/pages/BookAppointmentPage';
import { PatientAppointmentsPage } from '../portals/patient/pages/AppointmentsPage';
import { PatientAppointmentDetailsPage } from '../portals/patient/pages/AppointmentDetailsPage';
import { PatientPrescriptionsPage } from '../portals/patient/pages/PrescriptionsPage';
import { PatientPrescriptionDetailsPage } from '../portals/patient/pages/PrescriptionDetailsPage';
import { PatientPaymentsPage } from '../portals/patient/pages/PaymentsPage';

import { DoctorDashboardPage } from '../portals/doctor/pages/DashboardPage';
import { DoctorAppointmentsPage } from '../portals/doctor/pages/AppointmentsPage';
import { DoctorAppointmentDetailsPage } from '../portals/doctor/pages/AppointmentDetailsPage';
import { DoctorPatientHistoryPage } from '../portals/doctor/pages/PatientHistoryPage';
import { PrescriptionEditorPage } from '../portals/doctor/pages/PrescriptionEditorPage';
import { WorkingHoursPage } from '../portals/doctor/pages/WorkingHoursPage';
import { DoctorLeaveRequestsPage } from '../portals/doctor/pages/LeaveRequestsPage';

import { AdminDashboardPage } from '../portals/admin/pages/DashboardPage';
import { AdminDoctorsPage } from '../portals/admin/pages/DoctorsPage';
import { AdminDepartmentsPage } from '../portals/admin/pages/DepartmentsPage';
import { AdminTreatmentsPage } from '../portals/admin/pages/TreatmentsPage';
import { AdminAppointmentsPage } from '../portals/admin/pages/AppointmentsPage';
import { AdminReschedulePage } from '../portals/admin/pages/ReschedulePage';
import { AdminLeaveApprovalsPage } from '../portals/admin/pages/LeaveApprovalsPage';
import { AdminLeavePolicyPage } from '../portals/admin/pages/LeavePolicyPage';
import { AdminReportsPage } from '../portals/admin/pages/ReportsPage';

export const AppRouter: React.FC = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/403" element={<ForbiddenPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/change-password" element={<ChangePasswordPage />} />

        <Route element={<RoleRoute role="PATIENT" />}>
          <Route path="/patient" element={<PatientLayout />}>
            <Route path="dashboard" element={<PatientDashboardPage />} />
            <Route path="doctors" element={<PatientDoctorsPage />} />
            <Route path="doctors/:doctorId" element={<PatientDoctorDetailsPage />} />
            <Route path="treatments" element={<PatientTreatmentsPage />} />
            <Route path="book/:doctorId" element={<BookAppointmentPage />} />
            <Route path="appointments" element={<PatientAppointmentsPage />} />
            <Route path="appointments/:appointmentId" element={<PatientAppointmentDetailsPage />} />
            <Route path="prescriptions" element={<PatientPrescriptionsPage />} />
            <Route path="prescriptions/:prescriptionId" element={<PatientPrescriptionDetailsPage />} />
            <Route path="payments" element={<PatientPaymentsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route element={<RoleRoute role="DOCTOR" />}>
          <Route path="/doctor" element={<DoctorLayout />}>
            <Route path="dashboard" element={<DoctorDashboardPage />} />
            <Route path="appointments" element={<DoctorAppointmentsPage />} />
            <Route path="appointments/:appointmentId" element={<DoctorAppointmentDetailsPage />} />
            <Route path="patients/:patientId/history" element={<DoctorPatientHistoryPage />} />
            <Route path="appointments/:appointmentId/prescription" element={<PrescriptionEditorPage />} />
            <Route path="schedule" element={<WorkingHoursPage />} />
            <Route path="leaves" element={<DoctorLeaveRequestsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route element={<RoleRoute role="SUPER_ADMIN" />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="doctors" element={<AdminDoctorsPage />} />
            <Route path="departments" element={<AdminDepartmentsPage />} />
            <Route path="treatments" element={<AdminTreatmentsPage />} />
            <Route path="appointments" element={<AdminAppointmentsPage />} />
            <Route path="appointments/:appointmentId/reschedule" element={<AdminReschedulePage />} />
            <Route path="leaves" element={<AdminLeaveApprovalsPage />} />
            <Route path="leave-policy" element={<AdminLeavePolicyPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </BrowserRouter>
);
