import React from 'react';
import {
  Bell,
  CalendarDays,
  CreditCard,
  FileText,
  LayoutDashboard,
  Stethoscope,
  UserCircle,
  ClipboardList,
} from 'lucide-react';
import { PortalShell } from './PortalShell';

export const PatientLayout: React.FC = () => (
  <PortalShell
    portalTitle="Patient Portal"
    notificationsPath="/patient/notifications"
    navItems={[
      { to: '/patient/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
      { to: '/patient/doctors', label: 'Find Doctors', icon: <Stethoscope size={18} /> },
      { to: '/patient/treatments', label: 'Treatments', icon: <ClipboardList size={18} /> },
      { to: '/patient/appointments', label: 'My Appointments', icon: <CalendarDays size={18} /> },
      { to: '/patient/prescriptions', label: 'Prescriptions', icon: <FileText size={18} /> },
      { to: '/patient/payments', label: 'Payments', icon: <CreditCard size={18} /> },
      { to: '/patient/notifications', label: 'Notifications', icon: <Bell size={18} /> },
      { to: '/patient/profile', label: 'Profile', icon: <UserCircle size={18} /> },
    ]}
  />
);

export const DoctorLayout: React.FC = () => (
  <PortalShell
    portalTitle="Doctor Portal"
    notificationsPath="/doctor/notifications"
    navItems={[
      { to: '/doctor/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
      { to: '/doctor/appointments', label: 'Appointments', icon: <CalendarDays size={18} /> },
      { to: '/doctor/schedule', label: 'Working Hours', icon: <ClipboardList size={18} /> },
      { to: '/doctor/leaves', label: 'Leave Requests', icon: <FileText size={18} /> },
      { to: '/doctor/notifications', label: 'Notifications', icon: <Bell size={18} /> },
      { to: '/doctor/profile', label: 'Profile', icon: <UserCircle size={18} /> },
    ]}
  />
);

export const AdminLayout: React.FC = () => (
  <PortalShell
    portalTitle="Super Admin"
    notificationsPath="/admin/notifications"
    navItems={[
      { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
      { to: '/admin/doctors', label: 'Doctors', icon: <Stethoscope size={18} /> },
      { to: '/admin/departments', label: 'Departments', icon: <ClipboardList size={18} /> },
      { to: '/admin/treatments', label: 'Treatments', icon: <FileText size={18} /> },
      { to: '/admin/appointments', label: 'Appointments', icon: <CalendarDays size={18} /> },
      { to: '/admin/leaves', label: 'Leave Approvals', icon: <ClipboardList size={18} /> },
      { to: '/admin/leave-policy', label: 'Leave Policy', icon: <FileText size={18} /> },
      { to: '/admin/reports', label: 'Reports', icon: <LayoutDashboard size={18} /> },
      { to: '/admin/notifications', label: 'Notifications', icon: <Bell size={18} /> },
      { to: '/admin/profile', label: 'Profile', icon: <UserCircle size={18} /> },
    ]}
  />
);
