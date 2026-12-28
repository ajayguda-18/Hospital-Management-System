# SHMS API Contracts

All endpoints are rooted at `/api/v1` and exchange JSON using ISO-8601 dates/times.

## Common Error Format

```json
{
  "code": "SLOT_UNAVAILABLE",
  "message": "The selected appointment slot is no longer available.",
  "fieldErrors": [],
  "traceId": "uuid"
}
```

## Pagination Format

```json
{
  "items": [],
  "page": 0,
  "size": 20,
  "totalElements": 0,
  "totalPages": 0
}
```

## Endpoints

See `README.md` Section 10 for the full endpoint matrix covering:
- Authentication & profile (`/auth/*`, `/me/profile`)
- Catalog & availability (`/departments`, `/treatments`, `/doctors`, `/admin/departments`, `/admin/treatments`, `/admin/doctors`, `/doctor/working-hours`)
- Appointments (`/patient/appointments`, `/appointments`, `/doctor/appointments/*`, `/admin/appointments/*`)
- Leave management (`/doctor/leaves`, `/doctor/leave/balance`, `/admin/leaves/*`, `/admin/leave-policies/*`)
- Prescriptions & history (`/doctor/patients/*/history`, `/doctor/appointments/*/prescription*`, `/patient/prescriptions*`)
- Payments (`/patient/payments*` with `Idempotency-Key` header on `/simulate`)
- Notifications & dashboards (`/notifications*`, `/patient/dashboard`, `/doctor/dashboard`, `/admin/dashboard`, `/admin/reports/visits`)
