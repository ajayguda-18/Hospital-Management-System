# SHMS Test Plan

## Backend Automated Tests

- Unit tests (JUnit 5 + Mockito) covering scheduling validation, appointment state transitions, leave quota calculations, prescription finalization rules, and payment simulation/idempotency.
- Controller / Security tests (MockMvc + Spring Security) verifying CSRF enforcement, role authorization, registration role-stripping, password-reset gating, and error contract formatting.
- Integration tests (`Testcontainers` PostgreSQL + Flyway) available when Docker is running to validate constraints, partial unique indexes, and real transaction concurrency.

## Frontend Automated Tests

- Component and routing tests (Vitest + React Testing Library) covering role-based route blocking, auth state clearing on logout, form validation, and booking conflict handling.

## Commands

```powershell
# Backend
cd backend
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-23'
mvn test

# Frontend
cd frontend
npm test
npm run build
```
