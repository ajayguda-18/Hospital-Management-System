# SHMS Architecture Overview

Smart Hospital Management System (SHMS) is implemented as a modular monolith backend in Java 21 / Spring Boot 3.5 with a single-page React + TypeScript frontend served behind Nginx and backed by PostgreSQL with Flyway migrations.

## Runtime Topology

- **frontend (Nginx)**: Serves built Vite SPA assets and reverse-proxies `/api/` to `http://backend:8080`.
- **backend (Spring Boot)**: Owns session-based authentication (Spring Session JDBC), CSRF protection, role and ownership authorization, business transactions, pessimistic locking, and REST APIs under `/api/v1`.
- **db (PostgreSQL 16)**: Persists all domain data and HTTP session state with strict relational constraints and partial unique slot indexes.

## Domain Modules

`auth`, `user`, `patient`, `catalog`, `doctor`, `appointment`, `leave`, `prescription`, `payment`, `notification`, `dashboard`, `audit`, `common`, `security`, `config`.

## Lock Acquisition Order

To prevent deadlocks across concurrent booking, leave approval, rescheduling, catalog deactivation, and payment transactions, locks are acquired in a deterministic order:

1. `departments` / `treatments` (sorted by UUID)
2. `doctor_profiles` (sorted by UUID)
3. `leave_policies` (only after doctor locks during leave approval; policy updates lock only policy rows)
4. `patient_profiles` (sorted by UUID)
5. `appointments` (sorted by UUID)
6. `payments` / `prescriptions`
