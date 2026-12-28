# Smart Hospital Management System (SHMS)

**Architecture & Implementation Blueprint**

> Status: Proposed architecture — implementation has not started. This document defines the MVP, project structure, contracts and acceptance criteria for development.

## 1. Problem statement and objective

Hospitals frequently manage appointments, doctor schedules, leave requests, payments and prescriptions through disconnected workflows. This creates duplicate bookings, missed visits, slow leave approvals, inconsistent availability and fragmented medical histories.

SHMS is a single web application with three secure, role-based portals connected to the same backend and database. A patient can book a visit, the doctor can manage the visit and issue a prescription, and a super admin can coordinate doctor availability and resolve scheduling conflicts.

### MVP success criteria

- Patients can register, sign in, browse departments, doctors and treatments, book available slots, view visit history and prescriptions, and complete a **simulated** payment.
- Doctors can view their daily and past appointments, manage weekly working hours, submit leave requests, and create prescriptions for their own visits.
- Super admins can onboard and deactivate doctors, manage department and treatment information, review leave requests against configurable limits, reschedule affected appointments and view visit reports.
- All three portals reflect the same underlying appointment, leave and payment state.
- Overlapping or duplicate bookings are rejected, including requests that arrive concurrently.
- Authorized access is enforced by the backend, not merely by hidden frontend navigation.
- The frontend and backend run in separate Docker containers, with a persistent PostgreSQL database.

## 2. Architectural decisions

| Decision | Selected approach | Reason |
|---|---|---|
| Frontend | React + TypeScript, Vite | Familiar component architecture, type safety, simple local setup |
| Portal architecture | One SPA, three role-specific layouts and route groups | Shared authentication, design system and reusable components without duplicating apps |
| Backend | Java 21, Spring Boot, Maven | Clear service layer and support for validation, security and transactions |
| Application topology | Modular monolith, packaged as one backend | Simpler to implement, test and deploy than microservices for an MVP |
| API style | JSON REST API, versioned under /api/v1 | Predictable contracts between UI and backend |
| Database | PostgreSQL, Spring Data JPA, Flyway migrations | Relational integrity and transactional scheduling |
| Authentication | Spring Security, server-side sessions persisted with Spring Session JDBC | No bearer tokens stored in browser storage; shared session state across page reloads |
| Frontend state | Auth Context; TanStack Query for API state; local component state | Keeps login state separate from fetched server data |
| Validation | React Hook Form + Zod; Jakarta Bean Validation on backend | Immediate form feedback and authoritative server validation |
| Styling | CSS variables + CSS modules, responsive layouts | Exact palette reuse with a distinct, original interface |
| Charts | Recharts | Department and doctor visit dashboards |
| Testing | JUnit 5, Mockito, MockMvc, Testcontainers; Vitest and React Testing Library | Unit, API, database and UI test coverage |
| Deployment | Docker Compose, Nginx, backend, PostgreSQL | One reproducible local environment |

All versions and dependency coordinates should be selected and pinned during implementation. Use compatible Spring Boot and Java releases; this document does not assume a specific latest version.

### Explicit assumptions (configurable unless noted)

- One hospital, one configured time zone (default: Asia/Kolkata), multiple departments.
- A doctor belongs to one department; each doctor can offer multiple treatments in that department. Department membership is immutable after onboarding in the MVP to preserve leave and reporting semantics.
- MVP appointment slots are fixed 30-minute periods; all treatments occupy one slot. Actual hospital-specific durations can be introduced later.
- Booking confirms a slot immediately; payment is tracked separately. Unpaid bookings are permitted in the prototype.
- Leave is full-day, inclusive, requested within a single calendar year. Approval limits are configured by administration; example allowance: 12 scheduled workdays per doctor per year, not a hospital policy.
- Patients self-register; doctors are created by super admins; the initial super admin is provisioned securely at deployment.
- A payment simulator is sufficient for the demonstration. No real money, payment-card details, insurance, electronic medical record integrations or clinical decision support are included.

## 3. High-level system architecture

```mermaid
flowchart TB
    P[Patient portal]
    D[Doctor portal]
    A[Super admin portal]
    UI[React SPA: shared UI and role-based routing]
    PROXY[Nginx: static frontend and API reverse proxy]
    API[Spring Boot REST API]
    SEC[Authentication and authorization]
    MOD[Domain service modules]
    DB[(PostgreSQL)]
    P --> UI
    D --> UI
    A --> UI
    UI --> PROXY
    PROXY --> API
    API --> SEC
    SEC --> MOD
    MOD --> DB
```

The browser downloads the SPA from Nginx and sends same-origin API requests through Nginx to Spring Boot. Spring Boot enforces authorization, validates requests, executes business logic within transactions and accesses PostgreSQL via repositories.

### Backend domain modules

| Module | Responsibility |
|---|---|
| auth | Patient registration, login, logout, session identity |
| user | User accounts, roles, active status |
| patient | Patient profiles and authorized patient history |
| catalog | Departments, treatments and doctor-treatment associations |
| doctor | Doctor profile, availability and weekly working hours |
| appointment | Slot generation, booking, cancellation, visit status and rescheduling |
| leave | Leave balance, policies, requests, decisions and affected visits |
| prescription | Prescription creation, item details, finalization and history |
| payment | Simulated payment, refund, receipt and idempotency |
| notification | In-app events for bookings, cancellations, rescheduling and leave decisions |
| dashboard | Aggregated visit and operational reports |
| audit | Security-relevant and administrative change records |
| common | Exceptions, response errors, pagination, time and configuration utilities |

These are packages within one deployable backend, not separate network services. Controllers call application services, which own authorization and transactions; repositories handle persistence. Cross-module operations call services or dedicated queries rather than reaching into another module's internals from controllers.

## 4. Role-based portal design

### Patient portal — /patient

| Page | Route | Main functionality |
|---|---|---|
| Dashboard | /patient/dashboard | Upcoming appointment, outstanding payment, latest visit |
| Browse doctors | /patient/doctors | Search by name, department, treatment; view available doctors |
| Doctor details | /patient/doctors/:doctorId | Profile, fee, treatments and availability |
| Treatments | /patient/treatments | Browse treatment catalog and eligible doctors |
| Book appointment | /patient/book/:doctorId | Select treatment, date, slot, confirm booking |
| My appointments | /patient/appointments | Upcoming, completed, canceled and rescheduling-required visits |
| Appointment details | /patient/appointments/:appointmentId | Booking details, allowed actions, payment and visit status |
| Prescriptions | /patient/prescriptions | Own finalized prescriptions |
| Prescription detail | /patient/prescriptions/:prescriptionId | Read-only visit and medication details |
| Payments | /patient/payments | Outstanding payments, simulated checkout, receipts |
| Profile | /patient/profile | Personal information |
| Notifications | /patient/notifications | Booking and schedule updates |

### Doctor portal — /doctor

| Page | Route | Main functionality |
|---|---|---|
| Dashboard | /doctor/dashboard | Today's visits, pending leave and schedule |
| Appointments | /doctor/appointments | Daily list, upcoming and past visits; mark completion or no-show |
| Appointment detail | /doctor/appointments/:appointmentId | Own visit, patient context and prescription action |
| Patient history | /doctor/patients/:patientId/history | Authorized history needed for an assigned or past visit (see scope below) |
| Prescription editor | /doctor/appointments/:appointmentId/prescription | Draft and finalize prescription |
| Working hours | /doctor/schedule | Define weekly available time ranges |
| Leave requests | /doctor/leaves | Balance, submit, view decisions or withdraw pending request |
| Profile | /doctor/profile | View own professional profile; edit permitted contact fields |
| Notifications | /doctor/notifications | Admin decisions and schedule changes |

### Super admin portal — /admin

| Page | Route | Main functionality |
|---|---|---|
| Dashboard | /admin/dashboard | Visit totals, appointment status, leave and doctor metrics |
| Doctors | /admin/doctors | List, create, update, activate/deactivate doctors |
| Departments | /admin/departments | Manage department catalog |
| Treatments | /admin/treatments | Manage treatments and prices |
| Appointments | /admin/appointments | Search visits and review affected bookings |
| Reschedule | /admin/appointments/:appointmentId/reschedule | Select a valid replacement slot and record reason |
| Leave approvals | /admin/leaves | Review balance and conflicts; approve or reject |
| Leave settings | /admin/leave-policy | Configure annual leave allowance per department |
| Reports | /admin/reports | Filter visits by date, department and doctor |
| Notifications | /admin/notifications | Pending leave and reschedule alerts |
| Profile | /admin/profile | Account settings |

### Public and system routes

- /login — shared sign-in; route according to verified server-returned role.
- /register — patient registration only.
- / — welcome screen or redirect to the user's portal.
- /403 — authenticated but unauthorized.
- /404 — invalid route.

### Permission matrix

| Feature | Patient | Doctor | Super admin |
|---|---|---|---|
| Register account | Self only | No | Creates doctor accounts |
| Browse active doctors/treatments | Yes | Yes | Yes |
| Book/cancel appointment | Own | No | Cancel or reschedule operationally |
| View appointment metadata | Own | Assigned | All operational records |
| Complete visit / mark no-show | No | Assigned only | No |
| Edit doctor working hours | No | Own | View; coordinate changes |
| Submit / withdraw leave | No | Own pending requests | No |
| Approve / reject leave | No | No | Yes |
| Access patient medical history | Own finalized records | Scoped to treatment relationship | No clinical contents by default |
| Write prescription | No | Own assigned active visit | No |
| View finalized prescription | Own | Authorized scope | No |
| Simulate payment / view receipt | Own | No | Operational payment status only |
| Manage departments/treatments | No | No | Yes |
| View aggregated reports | No | Own summary | Hospital-wide |
| Manage users / doctor activation | No | No | Doctor accounts only |

Backend permissions also check object ownership. An ID supplied by a browser is never proof of access.

## 5. Repository structure

The following is the proposed source tree, not a generated executable project. An ellipsis or repeated module pattern represents files to create in the implementation phase.

```text
smart-hospital-management/
├── README.md
├── .gitignore
├── .env.example
├── docker-compose.yml
├── docs/
│   ├── architecture.md
│   ├── api-contracts.md
│   ├── database-schema.md
│   └── test-plan.md
├── frontend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── nginx.conf
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── index.html
│   ├── public/
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── app/
│       │   ├── router.tsx
│       │   ├── providers.tsx
│       │   ├── ProtectedRoute.tsx
│       │   └── RoleRoute.tsx
│       ├── api/
│       │   ├── client.ts
│       │   ├── queryClient.ts
│       │   └── errors.ts
│       ├── auth/
│       │   ├── AuthContext.tsx
│       │   ├── authApi.ts
│       │   ├── LoginPage.tsx
│       │   └── RegisterPage.tsx
│       ├── layouts/
│       │   ├── PatientLayout.tsx
│       │   ├── DoctorLayout.tsx
│       │   ├── AdminLayout.tsx
│       │   └── PortalShell.tsx
│       ├── portals/
│       │   ├── patient/
│       │   │   ├── routes.tsx
│       │   │   └── pages/
│       │   │       ├── DashboardPage.tsx
│       │   │       ├── DoctorsPage.tsx
│       │   │       ├── DoctorDetailsPage.tsx
│       │   │       ├── TreatmentsPage.tsx
│       │   │       ├── BookAppointmentPage.tsx
│       │   │       ├── AppointmentsPage.tsx
│       │   │       ├── AppointmentDetailsPage.tsx
│       │   │       ├── PrescriptionsPage.tsx
│       │   │       ├── PrescriptionDetailsPage.tsx
│       │   │       ├── PaymentsPage.tsx
│       │   │       └── ProfilePage.tsx
│       │   ├── doctor/
│       │   │   ├── routes.tsx
│       │   │   └── pages/
│       │   │       ├── DashboardPage.tsx
│       │   │       ├── AppointmentsPage.tsx
│       │   │       ├── AppointmentDetailsPage.tsx
│       │   │       ├── PatientHistoryPage.tsx
│       │   │       ├── PrescriptionEditorPage.tsx
│       │   │       ├── WorkingHoursPage.tsx
│       │   │       ├── LeaveRequestsPage.tsx
│       │   │       └── ProfilePage.tsx
│       │   └── admin/
│       │       ├── routes.tsx
│       │       └── pages/
│       │           ├── DashboardPage.tsx
│       │           ├── DoctorsPage.tsx
│       │           ├── DepartmentsPage.tsx
│       │           ├── TreatmentsPage.tsx
│       │           ├── AppointmentsPage.tsx
│       │           ├── ReschedulePage.tsx
│       │           ├── LeaveApprovalsPage.tsx
│       │           ├── LeavePolicyPage.tsx
│       │           ├── ReportsPage.tsx
│       │           └── ProfilePage.tsx
│       ├── features/
│       │   ├── appointments/
│       │   │   ├── appointmentApi.ts
│       │   │   ├── appointmentTypes.ts
│       │   │   ├── appointmentSchemas.ts
│       │   │   ├── useAppointments.ts
│       │   │   └── components/
│       │   ├── doctors/
│       │   ├── catalog/
│       │   ├── patients/
│       │   ├── leave/
│       │   ├── prescriptions/
│       │   ├── payments/
│       │   ├── notifications/
│       │   └── reports/
│       ├── components/
│       │   ├── ui/
│       │   ├── navigation/
│       │   ├── charts/
│       │   ├── DataTable.tsx
│       │   ├── StatusBadge.tsx
│       │   ├── EmptyState.tsx
│       │   ├── ErrorState.tsx
│       │   └── NotificationsPage.tsx
│       ├── styles/
│       │   ├── tokens.css
│       │   ├── global.css
│       │   └── utilities.css
│       ├── types/
│       ├── utils/
│       └── tests/
├── backend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── pom.xml
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── .mvn/wrapper/
│   └── src/
│       ├── main/
│       │   ├── java/com/hospital/shms/
│       │   │   ├── ShmsApplication.java
│       │   │   ├── config/
│       │   │   ├── security/
│       │   │   │   ├── SecurityConfig.java
│       │   │   │   ├── CustomUserDetailsService.java
│       │   │   │   └── CurrentUser.java
│       │   │   ├── auth/
│       │   │   ├── user/
│       │   │   ├── patient/
│       │   │   ├── catalog/
│       │   │   ├── doctor/
│       │   │   ├── appointment/
│       │   │   │   ├── controller/
│       │   │   │   │   └── AppointmentController.java
│       │   │   │   ├── service/
│       │   │   │   │   ├── AppointmentService.java
│       │   │   │   │   └── AvailabilityService.java
│       │   │   │   ├── repository/
│       │   │   │   ├── entity/
│       │   │   │   ├── dto/
│       │   │   │   └── mapper/
│       │   │   ├── leave/
│       │   │   ├── prescription/
│       │   │   ├── payment/
│       │   │   ├── notification/
│       │   │   ├── dashboard/
│       │   │   ├── audit/
│       │   │   └── common/
│       │   │       ├── exception/
│       │   │       ├── validation/
│       │   │       └── util/
│       │   └── resources/
│       │       ├── application.yml
│       │       ├── application-dev.yml
│       │       ├── application-prod.yml
│       │       └── db/migration/
│       │           ├── V1__users_and_profiles.sql
│       │           ├── V2__catalog_and_doctors.sql
│       │           ├── V3__availability_and_appointments.sql
│       │           ├── V4__leave_and_policies.sql
│       │           ├── V5__prescriptions_and_payments.sql
│       │           ├── V6__audit_notifications_and_indexes.sql
│       │           └── V7__spring_session.sql
│       └── test/
│           ├── java/com/hospital/shms/
│           │   ├── auth/
│           │   ├── appointment/
│           │   ├── doctor/
│           │   ├── leave/
│           │   ├── prescription/
│           │   ├── payment/
│           │   └── integration/
│           └── resources/application-test.yml
└── .github/workflows/ci.yml
```

Every backend domain module uses controller/service/repository/entity/dto packages as applicable. Do not force empty layers where they have no purpose. All new API contracts, design changes and migrations should be version-controlled.

## 6. Frontend implementation pattern

- Create one browser router; public routes outside protected layouts.
- On application load, call GET /api/v1/auth/me. Show loading while resolving identity; redirect unauthenticated users to /login.
- RoleRoute accepts PATIENT, DOCTOR or SUPER_ADMIN; route groups use nested layouts and Outlet.
- Use React Router navigation and direct deep-link support. Nginx falls back to index.html for SPA routes, but not /api paths.
- Axios client uses the relative base URL /api/v1, sends the session cookie on same-origin calls and includes the CSRF token on state-changing requests.
- Use Query keys scoped to resource and user; invalidate appointment, availability, leave and notification queries after a mutation. Clear cached protected data on logout or user change.
- A common error handler renders 401, 403, 409 and validation errors appropriately; do not retry non-idempotent requests automatically.
- Shared components: sidebar, top navigation, responsive mobile menu, doctor card, availability grid, calendar, filtered data table, form fields, confirmation dialog, status badge, summary card and chart.
- Every async screen has a loading, empty, error and success state. Prevent duplicate submission while a request is pending; refresh availability on conflict.
- Use accessible labels, keyboard navigation, focus indicators, responsive tables and textual status labels, rather than relying on color alone.

## 7. Design system — pastel hospital UI

Use the sampled screenshot palette as a visual direction, not as a reproduction of its proprietary layout. Build an original portal with compact navigation, a clear page title, actionable status panels, responsive lists and consistent spacing. Each role shares the palette but prioritizes different content.

### Color tokens

| CSS token | HEX | Usage |
|---|---|---|
| --lavender | #D8D8F3 | Primary soft cards, selected navigation |
| --sage-blue | #D6E3E6 | Appointment cards, schedules |
| --pastel-lime | #E9ECBB | Leave and pending task surfaces |
| --ice-blue | #DBEEF5 | Reports, patient information cards |
| --muted-grey | #B6C7CB | Background accents, decorative separators |
| --background | #F8FAFB | App background |
| --surface | #FFFFFF | Forms, tables, content panels |
| --text-primary | #151517 | Titles, labels and primary actions |
| --accent-yellow | #FAFE77 | Selected day, important non-destructive highlight |
| --success-green | #27C982 | Positive status accent (with dark text or suitable contrast) |
| --soft-purple | #C5C3ED | Icon background |
| --muted-teal | #C4D6D6 | Icon background |

Add semantic colors for readability and error states: muted text #52616B, border #DDE4E8, focus #5145A6, error text #9F1239, error background #FCE7EF, success text #166534, success background #DCFCE7, warning text #713F12 and warning background #FEF3C7. These are supplemental design decisions, not screenshot samples.

```css
:root {
  --lavender: #D8D8F3;
  --sage-blue: #D6E3E6;
  --pastel-lime: #E9ECBB;
  --ice-blue: #DBEEF5;
  --muted-grey: #B6C7CB;
  --background: #F8FAFB;
  --surface: #FFFFFF;
  --text-primary: #151517;
  --accent-yellow: #FAFE77;
  --success-green: #27C982;
  --soft-purple: #C5C3ED;
  --muted-teal: #C4D6D6;
  --text-muted: #52616B;
  --border: #DDE4E8;
  --focus: #5145A6;
  --error-text: #9F1239;
  --error-bg: #FCE7EF;
  --success-text: #166534;
  --success-bg: #DCFCE7;
  --warning-text: #713F12;
  --warning-bg: #FEF3C7;
  --radius-card: 16px;
  --radius-control: 10px;
  --space-unit: 4px;
  --shadow-card: 0 2px 14px rgb(21 21 23 / 6%);
  --gradient-soft: linear-gradient(135deg, #D8D8F3, #DBEEF5, #F0FEFB, #E9ECBB);
}
```

Typography: system sans-serif, 16px base, 28–32px page titles; use 12–14px for metadata only. Dark primary action buttons with white text; pastel backgrounds should carry dark labels. Verify actual foreground/background contrast during implementation. Use 4px spacing increments, 24px content gutters on desktop, 16px on mobile, and a collapsible navigation rail. Charts have legends, clear units and table equivalents.

### Role dashboard layout guidance

| Portal | Emphasized content | Palette application |
|---|---|---|
| Patient | Upcoming visit, search, prescriptions, outstanding payment | Lavender next appointment; ice blue history; sage blue catalog |
| Doctor | Today's visit queue, working hours, leave balance | Sage blue schedule; lavender visit count; lime leave request |
| Admin | Total visits, active doctors, pending leaves, affected appointments | Lavender visits; sage blue doctors; lime approval queue; ice blue analytics |

Use original icons, illustrations or consented stock imagery where genuinely helpful. Do not use real patient photos or records in demo data.

## 8. Database architecture

Use UUID primary keys (unless a join table naturally uses a composite key), foreign keys, NOT NULL constraints, explicit enums or checked values, and created_at/updated_at timestamps where needed. Store instants in PostgreSQL TIMESTAMPTZ and monetary amounts in NUMERIC(12,2) with ISO currency code (default INR). Weekly work schedules use local TIME and day-of-week under the hospital time zone.

### Entity relationship diagram

```mermaid
erDiagram
    USERS ||--o| PATIENT_PROFILES : has
    USERS ||--o| DOCTOR_PROFILES : has
    DEPARTMENTS ||--o{ DOCTOR_PROFILES : contains
    DEPARTMENTS ||--o{ TREATMENTS : offers
    DEPARTMENTS ||--o| LEAVE_POLICIES : configures
    DOCTOR_PROFILES ||--o{ DOCTOR_TREATMENTS : offers
    TREATMENTS ||--o{ DOCTOR_TREATMENTS : assigned
    DOCTOR_PROFILES ||--o{ WORKING_HOURS : defines
    DOCTOR_PROFILES ||--o{ LEAVE_REQUESTS : requests
    USERS ||--o{ LEAVE_REQUESTS : reviews
    PATIENT_PROFILES ||--o{ APPOINTMENTS : books
    DOCTOR_PROFILES ||--o{ APPOINTMENTS : attends
    TREATMENTS ||--o{ APPOINTMENTS : selected
    APPOINTMENTS ||--o{ APPOINTMENT_CHANGES : records
    APPOINTMENTS ||--o| PRESCRIPTIONS : has
    PRESCRIPTIONS ||--o{ PRESCRIPTION_ITEMS : contains
    APPOINTMENTS ||--o| PAYMENTS : has
    PAYMENTS ||--o{ PAYMENT_EVENTS : records
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : acts
```

### Tables and important fields

| Table | Main fields and constraints |
|---|---|
| users | id, normalized_email UNIQUE, password_hash, role, active, must_change_password, created_at |
| patient_profiles | id, user_id UNIQUE FK, full_name, date_of_birth optional, phone optional |
| departments | id, name UNIQUE, description, active |
| doctor_profiles | id, user_id UNIQUE FK, department_id FK, full_name, specialization, registration_number UNIQUE, years_experience |
| treatments | id, department_id FK, name, description, fee, currency, active; UNIQUE(department_id, name) |
| doctor_treatments | doctor_id, treatment_id composite PK; service validates same department |
| working_hours | id, doctor_id FK, day_of_week (1–7), start_time, end_time; non-overlapping aligned ranges |
| appointments | id, patient_id FK, doctor_id FK, treatment_id FK, start_at, end_at, status, reason_for_visit optional, fee_snapshot, currency, department_at_booking_id FK, version, created_at, updated_at |
| appointment_changes | id, appointment_id FK, actor_user_id FK, previous_doctor_id, previous_start_at, previous_end_at, new_doctor_id, new_start_at, new_end_at, old_status, new_status, reason, created_at |
| leave_policies | department_id PK/FK, annual_workday_limit, updated_at |
| leave_requests | id, doctor_id FK, start_date, end_date, requested_workdays, approved_workdays nullable, reason, status, reviewed_by nullable FK, review_note, reviewed_at, created_at |
| prescriptions | id, appointment_id UNIQUE FK, author_doctor_id FK, diagnosis, instructions, no_medication BOOLEAN, status, finalized_at, created_at, updated_at |
| prescription_items | id, prescription_id FK, medication_name, dosage, frequency, duration, instructions |
| payments | id, appointment_id UNIQUE FK, amount, currency, status, receipt_reference, updated_at |
| payment_events | id, payment_id FK, operation, idempotency_key, result, request_fingerprint, created_at; UNIQUE(payment_id, operation, idempotency_key) |
| notifications | id, user_id FK, type, related_resource_id, message, read_at, created_at |
| audit_logs | id, actor_user_id FK (nullable for system events), action, resource_type, resource_id, outcome, correlation_id, created_at |
| spring_session / spring_session_attributes | Spring Session JDBC-managed persistence, created through migration |

- Use users.active as the single source of truth for doctor activation. Users have exactly one role; patient and doctor profile creation is transactional with account creation. Super admins have no patient/doctor profile.
- Do not physically delete doctors, treatments or departments referenced by historical visits. Deactivate them and block new use. Historical records retain their identity, price and department at booking.
- Prevent overlapping appointments through fixed aligned slots, transaction locks and database uniqueness. Past COMPLETED and NO_SHOW visits retain their occupied slot records.
- Index appointments by (doctor_id, start_at), (patient_id, start_at), (status, start_at), and (department_at_booking_id, start_at); index leaves by (doctor_id, status, start_date), notifications by (user_id, read_at), and payment events by payment_id.
- Use optimistic version checks for interactive edits; use explicit transaction-level coordination for scheduling invariants as defined next.
- Use Flyway for schema changes; set Hibernate schema validation, not destructive automatic updates. Seed demo records only under an explicit development profile.

Illustrative database guard for the fixed-duration MVP:

```sql
CREATE UNIQUE INDEX uq_doctor_occupied_slot
ON appointments (doctor_id, start_at)
WHERE status IN ('BOOKED', 'COMPLETED', 'NO_SHOW');

CREATE UNIQUE INDEX uq_patient_occupied_slot
ON appointments (patient_id, start_at)
WHERE status IN ('BOOKED', 'COMPLETED', 'NO_SHOW');

ALTER TABLE appointments ADD CONSTRAINT ck_slot_duration
CHECK (end_at = start_at + INTERVAL '30 minutes');

ALTER TABLE appointments ADD CONSTRAINT ck_slot_alignment
CHECK (MOD(EXTRACT(EPOCH FROM start_at), 1800) = 0);
```

The 30-minute epoch alignment is suitable for the default Asia/Kolkata time zone. If variable durations or non-aligned time zones are added, replace this rule with interval-overlap enforcement. Application services also validate time zones, input boundaries, working hours, leave and status transitions.

## 9. Business rules and end-to-end workflows

### 9.1 Authentication

1. Patient submits registration details; email is normalized and validated.
2. Server creates PATIENT account and patient profile; no role is accepted from the client during registration.
3. All roles log in through the same endpoint. Spring Security creates/rotates the authenticated session.
4. Client fetches /auth/me and redirects to the appropriate portal based on role.
5. On logout invalidate the server session, expire the cookie and clear client state.
6. Doctor onboarding creates a temporary random password through a secure administrative flow; require change on first login and never log the password. The production invitation flow is a future enhancement. Initial admin credentials are injected securely and rotated after first use.

### 9.2 Appointment scheduling

Availability is calculated, not persisted as an indefinitely growing slots table.

- Generate candidates from the doctor's recurring weekly hours in the hospital time zone.
- Exclude past starts, approved leave dates, inactive doctors/treatments, missing doctor-treatment assignments and occupied slots.
- MVP supports up to 30 days in the future (configurable).
- Patient can select only a returned slot; the backend recalculates the validity inside the booking transaction.
- Initialize payment record as UNPAID and store the fee/currency snapshot from the selected treatment; never accept an authoritative price from the browser.
- Booking is successful once the transaction commits. In-app confirmation is persisted within that transaction.
- Appointment confirmation is independent of payment; no hidden slot holds or countdown are introduced.

```mermaid
sequenceDiagram
    actor Patient
    participant UI as Patient portal
    participant API as Appointment service
    participant DB as PostgreSQL
    Patient->>UI: Choose doctor, treatment and date
    UI->>API: Get available slots
    API->>DB: Read working hours, leaves, appointments
    API-->>UI: Available slots
    Patient->>UI: Confirm selected slot
    UI->>API: POST appointment
    API->>DB: Lock doctor and patient; revalidate
    alt Slot available
        API->>DB: Save appointment, payment and notice
        API-->>UI: 201 BOOKED
    else Conflict
        API-->>UI: 409 SLOT_UNAVAILABLE
    end
```

**Concurrency:** Booking, schedule changes, approving leave, rescheduling, canceling, completing visits and doctor deactivation must coordinate using pessimistic row locks on doctor profiles. For operations requiring catalog row locks (booking, rescheduling or catalog/association mutation), acquire relevant department/treatment rows first in stable table and UUID order, then lock involved doctors in sorted UUID order, then patient profile(s) in sorted order, then affected appointment rows; acquire payment or prescription rows afterward if needed. Read current states after acquiring the locks and repeat validity checks. Leave decisions and quota checks serialize on the doctor row; department policy updates serialize with approvals by locking the relevant policy row after doctor locks (the policy update itself locks only the policy, never doctors). Validate catalog activity again in the transaction; catalog deactivation and doctor-treatment changes also lock affected doctors in the same order before mutation. Catalog row locks serialize new associations with deactivation. Recheck both catalog and association activity inside all booking and rescheduling transactions. A financial mutation starts with the associated appointment's doctor/patient and appointment locks before payment rows, avoiding opposite acquisition order. Database uniqueness is a second guard. Translate uniqueness conflicts to a 409 response, not a generic 500. Use a real PostgreSQL concurrent test.

**Appointment states**

| Current state | Allowed next state | Authorized actor / condition |
|---|---|---|
| BOOKED | COMPLETED | Assigned doctor, at/after scheduled start |
| BOOKED | NO_SHOW | Assigned doctor, at/after scheduled end |
| BOOKED | CANCELLED | Owning patient before start, or super admin with reason before start |
| BOOKED | BOOKED (new slot) | Super admin, valid future replacement slot; original visit also future |
| BOOKED | RESCHEDULE_REQUIRED | System during an approved leave |
| RESCHEDULE_REQUIRED | BOOKED | Super admin, valid replacement slot |
| RESCHEDULE_REQUIRED | CANCELLED | Owning patient or super admin |
| COMPLETED / NO_SHOW / CANCELLED | None | Terminal states |

Use separate change history rather than inventing a RESCHEDULED terminal status. A RESCHEDULE_REQUIRED visit retains its previous start for audit/display but releases the original slot and cannot be completed or prescribed until rebooked. All rescheduling updates keep the same appointment ID and notify the patient and old/new doctor.

### 9.3 Doctor working hours

Doctors define zero or more non-overlapping time ranges per weekday (e.g., Monday 09:00–12:00 and 13:00–17:00). Enforce start before end, 30-minute alignment, no cross-midnight intervals, and no overlapping intervals. Replace the weekly schedule atomically. Reject an update that would invalidate an existing future BOOKED visit; coordinate through the admin's rescheduling workflow first. Existing approved leave remains valid; approved workday counts remain historical snapshots.

### 9.4 Leave request and approval

1. Doctor enters start/end dates and reason. The range is inclusive, must start on a future local date (tomorrow or later) and must be within one calendar year. At least one scheduled working day is required.
2. System counts scheduled workdays (days with any scheduled hours) and rejects overlaps with that doctor's PENDING or APPROVED date ranges.
3. Leave balance = annual policy allowance minus approved workdays for that doctor/year. Pending requests are shown separately, not deducted until approval.
4. Admin reviews request, current remaining allowance and future booked appointments affected.
5. Recalculate workdays using current schedule and quota in the approval transaction. If allowance would be exceeded, return 409 LEAVE_LIMIT_EXCEEDED and leave the request PENDING so admin can reject with reason or defer. Approval is not allowed on or after the requested start date.
6. Approve atomically: set APPROVED and reviewed details, record approved_workdays, convert all affected future BOOKED visits to RESCHEDULE_REQUIRED with a change record, and create notifications.
7. Admin dashboard lists those visits until rescheduled or canceled. Patients see an explicit action/status notice, not a silently changed time.
8. Rejection requires a review reason. A doctor can withdraw a PENDING request; approved leave cannot be revoked in this MVP.

Leave states: PENDING → APPROVED / REJECTED / WITHDRAWN. Decision states are terminal. Annual allowance changes cannot reduce a doctor/year's existing approved balance below zero: reject policy reductions that would do so for the current year, and preserve historical approved counts. Apply the same check to any future year with approved leave (the policy is a recurring annual allowance). Past-year allowances would require versioned policies if historical balances are later exposed.

```mermaid
flowchart TD
    S[Doctor submits leave] --> P[Pending request]
    P --> R[Admin reviews allowance and affected visits]
    R --> Q{Within limit and valid?}
    Q -->|No| E[Keep pending or reject with reason]
    Q -->|Yes| A[Approve in one transaction]
    A --> B[Block dates from availability]
    A --> C[Flag affected future visits for rescheduling]
    C --> D[Admin selects valid replacement]
    D --> N[Patient and doctor notified]
```

### 9.5 Admin rescheduling and doctor deactivation

- Admin selects a future slot for the same doctor or another active doctor who offers the same treatment in the original department.
- Recheck doctor and patient availability, treatment assignment, working hours and approved leave under locks. Confirm same treatment; preserve the patient's original fee and receipt.
- Record why, old/new doctor and time; notify all affected users. If no replacement exists, keep RESCHEDULE_REQUIRED or cancel with a simulated refund if previously paid.
- To deactivate a doctor, first resolve pending future BOOKED and RESCHEDULE_REQUIRED visits (reassign/cancel as appropriate). Reject deactivation if unresolved visits remain or if the doctor has an open draft prescription; revoke their active sessions on account deactivation. Retain history. Re-check active account status on protected requests.
- Catalog deactivation must not strand a future booking needing rescheduling: reject while future BOOKED or any RESCHEDULE_REQUIRED appointment depends on that item, and prevent new use afterward.

### 9.6 Prescription and patient history

- Assigned doctor opens the appointment and can view the patient's relevant finalized records for that valid care relationship.
- The doctor may create a draft for a BOOKED appointment at/after its scheduled start. A draft is private to its author; at most one prescription per appointment.
- Doctor finalizes a prescription with diagnosis, instructions and one or more medication items (or an explicitly selected no-medication encounter and notes, with zero items). Validate required fields and lengths; do not generate or recommend medication automatically.
- Finalization verifies the same assigned doctor, active account, valid appointment status and visit time. It atomically sets the prescription FINALIZED and the appointment COMPLETED. Doctor can also complete a visit without a prescription if no draft exists.
- Prevent no-show, canceling, rescheduling or reassigning a visit with a draft; the doctor must explicitly discard the draft before those actions. Future-visit leave workflow does not encounter drafts because drafts only open at/after the visit start.
- Finalized prescriptions are read-only in the MVP; a production extension would use audited addenda/corrections, not overwrite clinical history.
- Patients can read only their own finalized prescriptions; never drafts.
- A doctor can access broader finalized patient history only when assigned to a currently BOOKED visit with that patient. After completion, access is limited to records from the doctor's own completed visits. Rescheduled-away, canceled or no-show encounters do not create ongoing medical-history authority. Log patient-history and prescription access without logging clinical text.
- Super admins see clinical-record existence and operational metadata, not diagnoses, medications or private clinical notes. Reason for visit is excluded from admin response DTOs.

### 9.7 Payment simulation

Payment status is independent from appointment status: UNPAID → PAID; PAID → REFUNDED. A failed simulation remains UNPAID and records a failed event so the patient can retry. Cancel an unpaid visit without a charge; show it as not payable based on the canceled appointment status. A canceled paid visit is refunded automatically in the simulated system, in the cancellation transaction.

- Only the owning patient can initiate payment on a BOOKED or COMPLETED appointment, not on canceled, no-show or rescheduling-required appointments.
- The receipt stores amount, currency and opaque reference. Rescheduling preserves the original charge; no duplicate payment.
- Use an Idempotency-Key header for each new simulated attempt. Store attempt result with unique payment/operation/key; identical retries return the saved result. Reject reuse of the same key with different request content (retain a request fingerprint or include fixed outcome in event data). Lock the payment row and enforce one successful charge.
- The client chooses simulation outcome only on explicitly enabled demo environments. Production integration would need a provider-hosted checkout, verified webhooks, reconciliation and audited refunds; those are outside the MVP.
- Never collect actual card numbers, CVV, banking credentials or real payment identifiers.

### 9.8 Notifications and dashboards

- In-app notifications only; generate on booking, cancellation, leave decision, rescheduling, and simulated payment/refund where relevant.
- Persist notifications in the same business transaction. Poll or refetch on return to a portal and display unread count; no WebSocket, SMS or email required in the MVP.
- Admin reporting filters by date range (hospital local dates converted to UTC boundaries), department and doctor. Validate date ranges and paginate detailed lists.
- Visits = COMPLETED appointments whose scheduled start falls in the selected range, grouped by department_at_booking_id and responsible doctor. Show BOOKED, CANCELLED, NO_SHOW and RESCHEDULE_REQUIRED counts separately; do not label booking count as completed visits.
- Dashboard metrics: total active doctors (current snapshot), pending leave count (current snapshot), rescheduling queue (current snapshot), visit count (selected duration), department-wise visits, doctor-wise visits, appointment status breakdown. Label snapshot metrics separately from date-filtered metrics.
- For operational status breakdown, show an appointment under its current slot date (last scheduled date for canceled or reschedule-required). Historical status-as-of reporting is out of scope.
- Doctor dashboard uses their own appointment data only. Patient dashboard uses that patient's own records only.

## 10. REST API contract

All paths below are relative to /api/v1. Use JSON bodies and ISO 8601 dates/times. Derive current user identity from the session, not a request field. For administration and clinician routes, enforce both role and ownership/scope at service level. P = PATIENT; D = DOCTOR; A = SUPER_ADMIN.

### Authentication and account

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /auth/csrf | Public | Obtain CSRF token and header name before unsafe requests |
| POST | /auth/register | Public | Patient registration |
| POST | /auth/login | Public | Start session |
| GET | /auth/me | Authenticated | Current user, role, mustChangePassword |
| POST | /auth/change-password | Authenticated | Change password; clears required-reset flag |
| POST | /auth/logout | Authenticated | Invalidate session |
| GET | /me/profile | P,D,A | Own allowed profile fields |
| PATCH | /me/profile | P,D,A | Update permitted fields |

Re-fetch CSRF token after authentication/logout/session renewal. Restrict first-login users to password change, current identity, CSRF and logout; authorize full portal access only after a successful reset.

### Catalog and availability

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /departments | P,D,A | List active catalog; admin may include inactive |
| GET | /treatments?departmentId=... | P,D,A | Filter catalog |
| GET | /doctors?departmentId=...&treatmentId=...&q=... | P,D,A | Search active eligible doctors |
| GET | /doctors/{doctorId} | P,D,A | Public professional profile |
| GET | /doctors/{doctorId}/availability?date=...&treatmentId=... | P,D,A | Available 30-minute slots |
| POST | /admin/doctors | A | Create account, doctor profile and treatment associations |
| PATCH | /admin/doctors/{doctorId} | A | Update professional details, activation or associations |
| POST | /admin/departments | A | Create department |
| PATCH | /admin/departments/{id} | A | Update/deactivate department |
| POST | /admin/treatments | A | Create treatment |
| PATCH | /admin/treatments/{id} | A | Update/deactivate treatment |
| GET | /doctor/working-hours | D | Own weekly schedule |
| PUT | /doctor/working-hours | D | Replace own weekly schedule |

Admin list/filter responses may include inactive doctor profiles but must exclude passwords. Public-facing doctor data excludes account secrets and private contact details.

### Appointments

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /patient/appointments | P | Book for current patient |
| GET | /appointments?status=...&from=...&to=...&page=... | P,D,A | Role-scoped appointment list |
| GET | /appointments/{id} | P,D,A | Role-specific appointment detail |
| POST | /appointments/{id}/cancel | P,A | Cancel own/managed visit |
| POST | /doctor/appointments/{id}/complete | D | Complete assigned visit without draft |
| POST | /doctor/appointments/{id}/no-show | D | Mark own assigned visit as no-show |
| POST | /admin/appointments/{id}/reschedule | A | Reassign/rebook visit and write change record |
| GET | /admin/appointments/{id}/changes | A | Operational scheduling history |

### Leave management

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /doctor/leave/balance?year=... | D | Own current-year balance |
| POST | /doctor/leaves | D | Submit leave |
| GET | /doctor/leaves | D | Own leave requests |
| POST | /doctor/leaves/{id}/withdraw | D | Withdraw own pending request |
| GET | /admin/leaves?status=...&doctorId=... | A | Leave approval queue |
| GET | /admin/leaves/{id}/impact | A | Current balance and affected visits |
| POST | /admin/leaves/{id}/approve | A | Approve atomically |
| POST | /admin/leaves/{id}/reject | A | Reject with reason |
| GET | /admin/leave-policies | A | List policy settings |
| PUT | /admin/leave-policies/{departmentId} | A | Set annual limit |

### Prescriptions and history

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /doctor/patients/{patientId}/history | D | Authorized clinical history |
| GET | /doctor/appointments/{id}/prescription | D | Own draft or finalized prescription |
| PUT | /doctor/appointments/{id}/prescription | D | Create or replace draft before finalization |
| DELETE | /doctor/appointments/{id}/prescription/draft | D | Discard own draft if not finalized |
| POST | /doctor/appointments/{id}/prescription/finalize | D | Finalize draft and complete visit |
| GET | /patient/prescriptions | P | Own finalized prescriptions |
| GET | /patient/prescriptions/{id} | P | Own finalized prescription detail |

### Payments, notifications and analytics

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /patient/payments | P | Own payment records |
| GET | /patient/payments/{id} | P | Own receipt/status |
| POST | /patient/payments/{id}/simulate | P | Simulate charge with idempotency key |
| GET | /notifications | P,D,A | Own paginated inbox and unread count |
| PATCH | /notifications/{id}/read | P,D,A | Mark own notification as read |
| GET | /patient/dashboard | P | Patient summary |
| GET | /doctor/dashboard?date=... | D | Doctor summary |
| GET | /admin/dashboard?from=...&to=... | A | Admin metrics |
| GET | /admin/reports/visits?from=...&to=...&departmentId=...&doctorId=... | A | Filtered grouped visit data |

### Example payloads

Booking request (IDs shown as descriptive placeholders):

```json
{
  "doctorId": "<doctor-uuid>",
  "treatmentId": "<treatment-uuid>",
  "startAt": "2027-04-12T04:00:00Z",
  "reasonForVisit": "General consultation"
}
```

Successful response (HTTP 201):

```json
{
  "id": "<appointment-uuid>",
  "doctorId": "<doctor-uuid>",
  "treatmentId": "<treatment-uuid>",
  "startAt": "2027-04-12T04:00:00Z",
  "endAt": "2027-04-12T04:30:00Z",
  "status": "BOOKED",
  "paymentId": "<payment-uuid>",
  "paymentStatus": "UNPAID",
  "amount": 500.00,
  "currency": "INR",
  "version": 0
}
```

Leave request:

```json
{
  "startDate": "2027-04-15",
  "endDate": "2027-04-16",
  "reason": "Personal leave"
}
```

Admin rescheduling request:

```json
{
  "doctorId": "<replacement-doctor-uuid>",
  "startAt": "2027-04-19T04:00:00Z",
  "reason": "Doctor leave approved",
  "version": 1
}
```

Example error (HTTP 409):

```json
{
  "code": "SLOT_UNAVAILABLE",
  "message": "The selected appointment slot is no longer available.",
  "fieldErrors": [],
  "traceId": "<correlation-id>"
}
```

- 200 OK (read/update/action), 201 Created (new resource), 204 No Content (logout or draft deletion).
- 400 invalid input, 401 unauthenticated, 403 forbidden, 404 unknown or inaccessible individual record (avoid leaking existence), 409 booking/state/limit conflict, 429 rate-limited, 500 unexpected error with generic message.
- Collection response: { items, page, size, totalElements, totalPages }. Use zero-based page, default size 20, maximum 100. Provide deterministic ordering and validate filter parameters. Notifications may add unreadCount.
- DTOs are role-specific where needed; never serialize JPA entities or password hashes directly. All write endpoints validate authorization, types, limits and state. Include version fields for edits and reject stale versions.

## 11. Security and privacy design

This is an educational prototype, not a production-certified medical-record system. Use fictitious records only. Do not assume that building these controls establishes compliance with any applicable law or hospital policy.

- Passwords: Spring Security PasswordEncoder with BCrypt, configured work factor and password length constraints including encoded byte limits. No plaintext storage or logging.
- Session: HttpOnly cookie, SameSite=Lax, Secure on HTTPS, bounded inactivity timeout (e.g., 30 minutes), session rotation on login. Invalidation on logout/password reset/account deactivation. Local HTTP uses a development-only exception for Secure.
- CSRF: protect all unsafe methods, including login and logout; use a session-backed CSRF token obtained through GET /auth/csrf. Send the token in the required request header, refresh after authentication. Keep same-origin nginx routing; Vite dev proxy avoids broad cross-origin access.
- Enforce deny-by-default URL rules and method/service-level authorization; validate current account role/status from authoritative state. Test unauthorized role and cross-patient/doctor resource access.
- Keep passwords, database credentials and admin bootstrap secrets outside Git. The .env.example file contains placeholders only; do not ship real defaults.
- Validate input and bound free-text lengths; use parameterized repository queries. Escape user text through normal React rendering; do not inject clinical notes as raw HTML.
- Rate-limit login and registration, use generic login failures, and avoid leaking whether an email exists. Monitor abuse without logging sensitive data.
- Minimize the clinical fields collected. Audit clinical reads, administrative decisions and sensitive mutations. Restrict audit access; avoid clinical notes, medication text, passwords or payment secrets in logs and exception bodies.
- Set Cache-Control: no-store for sensitive API responses. Never store medical API responses in localStorage or a service worker cache.
- Production readiness would require TLS, secure secrets, encryption-at-rest configuration, access reviews, backups/restore checks, monitoring, retention/deletion policies, clinical governance and privacy/legal review.

## 12. Test strategy

| Layer | Tool | Scope |
|---|---|---|
| Service unit | JUnit 5 + Mockito | Business rules and state transitions |
| Controller/API | Spring MockMvc + Spring Security test | Validation, CSRF, login, roles, ownership, errors |
| Persistence/integration | JUnit + Testcontainers PostgreSQL + Flyway | Constraints, real transactions, concurrency |
| Frontend | Vitest + React Testing Library | Routing, forms, role layout, success/error UI |
| End-to-end | Playwright | Patient, doctor and admin workflows |
| CI | GitHub Actions | Build, lint, automated tests, image build |

### Required test cases

| ID | Scenario | Expected result |
|---|---|---|
| AUTH-01 | Patient registers with valid email and password | PATIENT profile created; password hashed |
| AUTH-02 | Register with ADMIN role in payload | Rejected or ignored safely; no privileged account |
| AUTH-03 | Wrong password / invalid session | 401; no identity leakage |
| AUTH-04 | Patient calls admin approval endpoint | 403 |
| AUTH-05 | Patient reads another patient's prescription | 404/403, no clinical data |
| AUTH-06 | Unsafe request without valid CSRF token | 403 |
| AUTH-07 | Doctor account deactivated | Existing session no longer authorizes access |
| BOOK-01 | Valid future slot booking | BOOKED, UNPAID payment, notification |
| BOOK-02 | Book an occupied slot | 409 |
| BOOK-03 | Two concurrent requests for same doctor and slot | Only one commits; other returns 409 |
| BOOK-04 | Same patient books two doctors at same time | Only one commits |
| BOOK-05 | Book during approved leave or outside working hours | Rejected |
| BOOK-06 | Working hours update invalidates future booking | 409; previous schedule unchanged |
| BOOK-07 | Rescheduling request has stale version or unavailable slot | 409; previous state unchanged |
| LEAVE-01 | Doctor submits valid scheduled dates | PENDING |
| LEAVE-02 | Overlapping pending/approved request | Rejected |
| LEAVE-03 | Approve within allowance | APPROVED; quota consumed; affected future visits flagged |
| LEAVE-04 | Approve beyond allowance | 409; request and appointments unchanged |
| LEAVE-05 | Concurrent approvals would exceed allowance | Only eligible approval commits |
| LEAVE-06 | Booking races with leave approval | No booked visit remains in approved leave's future slots |
| LEAVE-07 | Non-admin attempts leave approval | 403 |
| RX-01 | Assigned doctor finalizes valid draft | FINALIZED; appointment COMPLETED atomically |
| RX-02 | Unassigned doctor attempts prescription access | 404/403 |
| RX-03 | Modify finalized prescription | 409 |
| RX-04 | Patient tries to view draft | 404/403 |
| RX-05 | Doctor no longer assigned to booked encounter | Broad history access revoked |
| PAY-01 | Successful simulated payment | PAID; one receipt |
| PAY-02 | Repeat same idempotency key / concurrent charge | No duplicate receipt or charge |
| PAY-03 | Cancel paid appointment | CANCELLED and REFUNDED atomically |
| PAY-04 | Pay canceled or rescheduling-required visit | 409 |
| DASH-01 | Filter department visits for date range | Counts completed visits only |
| UI-01 | Open doctor route as patient | Block route and present permitted navigation |
| UI-02 | Slot becomes unavailable during booking | Helpful conflict message; slot list refetched |
| UI-03 | Logout then sign in as another user | Previous user's cached data cleared |

### Local test commands (after implementation)

```bash
# Backend (Linux/macOS)
cd backend
./mvnw verify

# On Windows PowerShell, use .\mvnw.cmd verify instead.
# Requires Docker for Testcontainers integration tests.
```

```bash
# Frontend
cd frontend
npm ci
npm run lint
npm run test
npm run build
```

Configure npm test to run Vitest in non-watch mode (vitest run). Add an e2e script to run Playwright against the seeded development stack. These commands are proposed, not verified against existing code.

## 13. Docker and deployment architecture

```mermaid
flowchart LR
    B[Browser: localhost:8080] --> F[frontend: Nginx port 80]
    F -->|/api/v1| S[backend: Spring Boot port 8080]
    S -->|JDBC| P[(db: PostgreSQL port 5432)]
    P --- V[(Persistent named volume)]
```

Docker Compose includes three services on a private network:

| Service | Build / image | Ports | Responsibility |
|---|---|---|---|
| frontend | frontend/Dockerfile: Node build → Nginx runtime | Host 8080 → container 80 | Serve built SPA and proxy API |
| backend | backend/Dockerfile: Maven build → Java 21 runtime | 8080 internal | REST API, security, migrations |
| db | Pinned PostgreSQL image | 5432 internal | Persistent database |

Only frontend is exposed by default. For local debugging without containers use frontend Vite port 5173, backend port 8080 and local PostgreSQL 5432.

### Required configuration

```dotenv
POSTGRES_DB=shms
POSTGRES_USER=shms_app
POSTGRES_PASSWORD=<set-a-local-secret>
SPRING_DATASOURCE_URL=jdbc:postgresql://db:5432/shms
SPRING_DATASOURCE_USERNAME=shms_app
SPRING_DATASOURCE_PASSWORD=<same-local-secret>
HOSPITAL_TIME_ZONE=Asia/Kolkata
HOSPITAL_BOOKING_WINDOW_DAYS=30
HOSPITAL_DEFAULT_ANNUAL_LEAVE_DAYS=12
PAYMENT_SIMULATION_ENABLED=true
ADMIN_BOOTSTRAP_EMAIL=<set-admin-email>
ADMIN_BOOTSTRAP_PASSWORD=<set-initial-secret>
```

Bind custom settings through validated Spring configuration properties. Use Compose environment references rather than embedding secrets in a Dockerfile. In production disable payment simulation, remove development seeds, require HTTPS, and use managed secret injection. No production real-payment flow exists until separately integrated.

### Dockerfile and Compose implementation checklist

- Build frontend with npm ci and npm run build; copy only dist/ and nginx.conf into runtime image.
- Nginx proxy /api/ to http://backend:8080 preserving the path; forward necessary host/protocol headers; use SPA history fallback for non-API routes.
- Build backend with Maven wrapper or a pinned Maven image, using a separate runtime image; run as non-root. CI runs tests before image publication. If image build skips integration tests for practical reasons, CI must run them beforehand.
- Configure PostgreSQL named data volume and a pg_isready health check. Backend waits for database readiness, runs Flyway migrations and validates schema. Add backend readiness/liveness checks (Spring Boot Actuator or dedicated minimal endpoint), frontend waits on backend health as appropriate.
- Use .dockerignore to exclude node_modules, target, Git history and secrets; pin images and dependencies.
- Initialize first admin idempotently only when no bootstrap admin exists; require initial password change. Provide dev seed data using explicit profile only.
- Use secure production reverse proxy TLS and never expose PostgreSQL or management endpoints publicly.

### Startup commands (once scaffold is implemented)

```bash
cp .env.example .env
# Set your own values in .env before starting.
docker compose up --build -d
docker compose ps
docker compose logs -f backend
```

On Windows PowerShell, use Copy-Item .env.example .env instead of cp if preferred. Open http://localhost:8080 to reach the portal. Stop with docker compose down (preserves database volume). Removing volumes destroys local data and should only be done deliberately for a disposable demo.

### Local development without Compose

1. Install Java 21, a compatible Node.js LTS, PostgreSQL and Docker (for integration tests).
2. Create a local shms database and application user.
3. Configure backend datasource host as localhost and provide local credentials.
4. Run backend from backend/ using ./mvnw spring-boot:run (Windows: .\mvnw.cmd spring-boot:run).
5. Run npm ci and npm run dev from frontend/.
6. Configure Vite dev server to proxy /api to http://localhost:8080.
7. Open http://localhost:5173.

This section describes intended setup. No containers, application code or migrations have been built or executed yet.

## 14. Implementation sequence

| Phase | Deliverable | Done when |
|---|---|---|
| 1. Foundation | Repo, Vite, Spring Boot, PostgreSQL, Flyway, role enum, global errors | UI and API start; migrated schema; health check |
| 2. Auth and portal shells | Register/login/logout, session & CSRF, role guards, palette, responsive layouts | All three identities access correct portals; forbidden access blocked |
| 3. Catalog and doctor management | Admin doctor/department/treatment CRUD, working hours, browse/search | Patient can discover eligible doctors and availability |
| 4. Appointment core | Availability, booking, history, cancel, completion/no-show | Conflict and concurrency tests pass |
| 5. Leave and admin coordination | Policy, balances, requests, approval, leave-impact queue, rescheduling | Approved leave blocks slots and flags affected visits |
| 6. Prescriptions | Scoped history, draft, finalize, patient view | Only assigned doctor writes; patient sees finalized record |
| 7. Simulated payment | Checkout, receipt, refund, idempotency | Repeat attempts do not double-charge |
| 8. Reporting and polish | Dashboard queries, charts, notifications, loading/error states | Date filters and visit metric definitions validated |
| 9. Delivery | Unit/integration/e2e tests, Docker Compose, demo seed, final README | Repeatable deployment and all MVP acceptance tests pass |

Implement vertical slices, from frontend to database, rather than building every layer in isolation. Review each slice before proceeding.

## 15. End-to-end demonstration checklist

Use fictional patients, doctors, treatments and sample charges.

- [ ] Start the stack and sign in as super admin.
- [ ] Create a department, treatment with a sample fee and a doctor who offers it.
- [ ] Sign in as the doctor, change temporary password and configure working hours.
- [ ] Register a patient and book one future available slot; verify payment shows UNPAID.
- [ ] Simulate a payment and view its receipt; try to book the same slot from another account and verify conflict.
- [ ] Doctor requests leave covering the future appointment.
- [ ] Admin checks allowance, approves the request and sees appointment become RESCHEDULE_REQUIRED.
- [ ] Admin selects an eligible replacement slot; both affected portals reflect changes and receipt remains valid.
- [ ] Using controlled test time or a visit scheduled for the current time, doctor opens the appointment and authorized patient history.
- [ ] Doctor writes and finalizes a fictional prescription; the visit becomes COMPLETED.
- [ ] Patient views the finalized prescription without access to any other patient's records.
- [ ] Admin filters report to the visit date and sees one completed visit.
- [ ] Run tests and confirm the stack restarts with persistent database data.

## 16. Scope boundaries and future enhancements

The prototype does not include inpatient admission, bed allocation, emergency triage, lab/imaging workflows, inventory, insurance, pharmacy fulfillment, automatic medication advice, live card processing or external clinical system integrations. The screenshot was used for color samples only; those additional hospital dashboard features are not inferred from it.

Optional next versions: configurable treatment durations, multi-doctor department membership, leave revocation/partial-day leave, department coverage thresholds, payment provider integration, password-reset invitations, reminder emails, richer auditing, operational exports, scalable deployment and clinical record amendments.

Before production use, confirm actual hospital policies for work schedules, leave caps, cancellation/payment/refund rules, patient-data access, record corrections and retention, and operational continuity. Obtain security, privacy and clinical review. This architecture is a development blueprint for a working demonstration, not a claim of production readiness.

