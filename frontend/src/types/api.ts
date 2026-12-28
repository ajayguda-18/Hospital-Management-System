export type UserRole = 'PATIENT' | 'DOCTOR' | 'SUPER_ADMIN';

export type AppointmentStatus =
  | 'BOOKED'
  | 'COMPLETED'
  | 'NO_SHOW'
  | 'CANCELLED'
  | 'RESCHEDULE_REQUIRED';

export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';
export type PrescriptionStatus = 'DRAFT' | 'FINALIZED';

export interface ApiErrorBody {
  code: string;
  message: string;
  fieldErrors: { field: string; message: string }[];
  traceId: string;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface MeResponse {
  userId: string;
  profileId: string | null;
  email: string;
  fullName: string;
  role: UserRole;
  mustChangePassword: boolean;
}

export interface ProfileResponse {
  userId: string;
  profileId: string | null;
  email: string;
  role: UserRole;
  fullName: string;
  dateOfBirth: string | null;
  phone: string | null;
  departmentId: string | null;
  departmentName: string | null;
  specialization: string | null;
  registrationNumber: string | null;
  yearsExperience: number | null;
  bio: string | null;
}

export interface Department {
  id: string;
  name: string;
  description: string;
  active: boolean;
}

export interface Treatment {
  id: string;
  departmentId: string;
  departmentName: string;
  name: string;
  description: string;
  fee: number;
  currency: string;
  active: boolean;
}

export interface Doctor {
  id: string;
  departmentId: string;
  departmentName: string;
  fullName: string;
  specialization: string;
  registrationNumber: string;
  yearsExperience: number;
  bio: string;
  active: boolean;
  treatments: Treatment[];
}

export interface AdminDoctor extends Doctor {
  userId: string;
  email: string;
  phone: string | null;
  mustChangePassword: boolean;
}

export interface DoctorOnboardingResponse {
  doctor: AdminDoctor;
  temporaryPassword: string;
}

export interface WorkingHoursRange {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface Slot {
  startAt: string;
  endAt: string;
  label: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  departmentId: string;
  departmentName: string;
  treatmentId: string;
  treatmentName: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  reasonForVisit: string | null;
  paymentId: string | null;
  paymentStatus: PaymentStatus | null;
  amount: number;
  currency: string;
  prescriptionStatus: PrescriptionStatus | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentChange {
  id: string;
  actorUserId: string | null;
  previousDoctorId: string;
  previousDoctorName: string;
  previousStartAt: string;
  previousEndAt: string;
  newDoctorId: string;
  newDoctorName: string;
  newStartAt: string;
  newEndAt: string;
  oldStatus: AppointmentStatus;
  newStatus: AppointmentStatus;
  reason: string;
  createdAt: string;
}

export interface LeaveBalance {
  year: number;
  annualLimit: number;
  approvedWorkdays: number;
  pendingWorkdays: number;
  remainingWorkdays: number;
}

export interface LeaveRequest {
  id: string;
  doctorId: string;
  doctorName: string;
  departmentId: string;
  departmentName: string;
  startDate: string;
  endDate: string;
  requestedWorkdays: number;
  approvedWorkdays: number | null;
  reason: string;
  status: LeaveStatus;
  reviewedBy: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  version: number;
  createdAt: string;
}

export interface LeaveImpact {
  leave: LeaveRequest;
  balance: LeaveBalance;
  recalculatedWorkdays: number;
  exceedsLimit: boolean;
  affectedAppointments: {
    id: string;
    patientName: string;
    treatmentName: string;
    startAt: string;
    endAt: string;
  }[];
}

export interface LeavePolicy {
  departmentId: string;
  departmentName: string;
  annualWorkdayLimit: number;
  updatedAt: string;
}

export interface PrescriptionItem {
  medicationName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface Prescription {
  id: string;
  appointmentId: string;
  appointmentStartAt: string;
  patientId: string;
  patientName: string;
  authorDoctorId: string;
  authorDoctorName: string;
  treatmentName: string;
  diagnosis: string;
  instructions: string;
  noMedication: boolean;
  status: PrescriptionStatus;
  finalizedAt: string | null;
  items: PrescriptionItem[];
  updatedAt: string;
}

export interface Payment {
  id: string;
  appointmentId: string;
  appointmentStatus: AppointmentStatus;
  appointmentStartAt: string;
  doctorName: string;
  treatmentName: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  receiptReference: string | null;
  paidAt: string | null;
  refundedAt: string | null;
  payable: boolean;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  type: string;
  relatedResourceId: string | null;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage extends PageResponse<NotificationItem> {
  unreadCount: number;
}

export interface PatientDashboard {
  upcomingAppointment: Appointment | null;
  latestCompletedVisit: Appointment | null;
  outstandingPaymentCount: number;
  outstandingPaymentTotal: number;
  currency: string;
  prescriptionCount: number;
  unreadNotifications: number;
}

export interface DoctorDashboard {
  date: string;
  todayBookedCount: number;
  todayCompletedCount: number;
  pendingLeaveCount: number;
  leaveBalance: LeaveBalance;
  todayAppointments: Appointment[];
  unreadNotifications: number;
}

export interface AdminDashboard {
  from: string;
  to: string;
  activeDoctors: number;
  pendingLeaves: number;
  rescheduleQueue: number;
  completedVisits: number;
  statusBreakdown: Record<string, number>;
  departmentVisits: { departmentId: string; departmentName: string; visits: number }[];
  doctorVisits: { doctorId: string; doctorName: string; departmentName: string; visits: number }[];
}

export interface VisitReport {
  from: string;
  to: string;
  totalCompletedVisits: number;
  statusBreakdown: Record<string, number>;
  departmentVisits: { departmentId: string; departmentName: string; visits: number }[];
  doctorVisits: { doctorId: string; doctorName: string; departmentName: string; visits: number }[];
}
