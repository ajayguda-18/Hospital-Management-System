# SHMS Database Schema

Schema migrations are managed by Flyway under `backend/src/main/resources/db/migration/`:

1. `V1__users_and_profiles.sql`: `users`, `patient_profiles`
2. `V2__catalog_and_doctors.sql`: `departments`, `doctor_profiles`, `treatments`, `doctor_treatments`
3. `V3__availability_and_appointments.sql`: `working_hours`, `appointments`, `appointment_changes`, partial unique slot indexes, duration and alignment check constraints
4. `V4__leave_and_policies.sql`: `leave_policies`, `leave_requests`
5. `V5__prescriptions_and_payments.sql`: `prescriptions`, `prescription_items`, `payments`, `payment_events`
6. `V6__audit_notifications_and_indexes.sql`: `notifications`, `audit_logs`, operational indexes
7. `V7__spring_session.sql`: `spring_session`, `spring_session_attributes`

Hibernate runs with `ddl-auto: validate` in all profiles.
