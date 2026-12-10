# Engineering Decisions & Trade-Offs

## ADR-001: Concurrency-Safe Ticket Reservation via Atomic Conditional SQL Update
- **Context**: Two or more concurrent requests attempting to book the last remaining seats can pass a naive `SELECT available_seats -> check -> UPDATE` sequence and oversell the event.
- **Decision**: Execute booking inside `prisma.$transaction` using an atomic conditional `UPDATE`:
  ```sql
  UPDATE "events"
  SET "available_seats" = "available_seats" - $1,
      "updated_at" = CURRENT_TIMESTAMP
  WHERE "id" = $2
    AND "deleted_at" IS NULL
    AND "available_seats" >= $1
    AND "starts_at" > CURRENT_TIMESTAMP
  RETURNING "id", "ticket_price", "available_seats";
  ```
- **Why this over `SERIALIZABLE` isolation alone?**
  - PostgreSQL `READ COMMITTED` + conditional `UPDATE` acquires a row-level exclusive lock on the target `events` row for the duration of the transaction. Concurrent transactions attempting to update the same event row serialize cleanly at that row without retryable `40001` serialization failures or application-level distributed locks.
  - Because `RETURNING` returns 0 rows when the predicate fails, we inspect the event separately only on failure to return a precise diagnostic (`EVENT_NOT_FOUND`, `EVENT_ALREADY_STARTED`, or `INSUFFICIENT_SEATS`).
  - If inserting the `bookings` row fails for any reason, the transaction rolls back automatically and restores the deducted seats.
- **Trade-off**: High contention on a single viral event serializes on that event's single row lock in Postgres. For tens/hundreds of RPS per event this is sub-millisecond and exact; for flash-sale scale (10k+ RPS on one event), future scaling could shard seat buckets or queue reservations.

## ADR-002: Atomic Conditional Cancellation & Seat Restoration
- **Context**: Two concurrent `POST /api/bookings/:id/cancel` requests from the same user (e.g., double-click or retry) could both read `status = 'CONFIRMED'` and restore seats twice.
- **Decision**: Inside `prisma.$transaction`:
  1. Fetch booking + event to validate existence, ownership (`booking.userId === actorUserId`), and `event.startsAt > now`.
  2. Perform an atomic conditional update:
     ```sql
     UPDATE "bookings"
     SET "status" = 'CANCELLED',
         "cancelled_at" = CURRENT_TIMESTAMP,
         "updated_at" = CURRENT_TIMESTAMP
     WHERE "id" = $1
       AND "user_id" = $2
       AND "status" = 'CONFIRMED'
     RETURNING "id", "event_id", "tickets";
     ```
  3. Only if `RETURNING` returns 1 row, restore seats on `events`:
     ```sql
     UPDATE "events"
     SET "available_seats" = LEAST("total_seats", "available_seats" + $1),
         "updated_at" = CURRENT_TIMESTAMP
     WHERE "id" = $2;
     ```
- **Guarantee**: Only one concurrent cancellation transaction can transition the row from `CONFIRMED` to `CANCELLED`; the losing request sees 0 updated rows and receives `400 BOOKING_ALREADY_CANCELLED`. `LEAST(total_seats, ...)` plus the DB `CHECK (available_seats <= total_seats)` constraint prevents capacity overflow.

## ADR-003: Event Deletion Policy
- **Decision**:
  - Events with **zero** bookings are hard-deleted.
  - Events with any **`CONFIRMED`** booking cannot be deleted (`409 EVENT_HAS_ACTIVE_BOOKINGS`) — admins must wait until after the event or handle active attendees rather than silently wiping out confirmed tickets.
  - Events with **only `CANCELLED`** bookings are soft-deleted (`deletedAt = NOW()`), hiding them from public listings while preserving every historical booking record and foreign-key integrity.
- **Trade-off**: Preserves auditability and avoids `ON DELETE CASCADE` data loss without blocking cleanup of unused or cancelled-only events.

## ADR-004: Decimal Arithmetic for Monetary Calculations
- **Decision**: Store `ticket_price`, `unit_price_at_booking`, and `total_price` as PostgreSQL `NUMERIC(10, 2)` via Prisma `Decimal` (`Prisma.Decimal`). Perform multiplication (`unitPrice.mul(tickets)`) using `Decimal` methods and format to fixed 2-decimal strings/numbers cleanly at serialization boundaries.

## ADR-005: Frontend Token Storage & Auth Security
- **Decision**: Return short-lived JWT access tokens (`JWT_EXPIRES_IN`, default `1d`) sent via `Authorization: Bearer <token>` header.
- **Trade-off**: Storing JWT in `localStorage` (versus `HttpOnly` cookies) simplifies cross-origin SPA + Swagger/mobile client usage and eliminates CSRF attack surface for cookie-authenticated endpoints, while requiring strict XSS hygiene (no `dangerouslySetInnerHTML`, React automatic escaping, CSP/Helmet headers). In a higher-security production deployment, switching to `HttpOnly; SameSite=Strict` cookies with refresh token rotation is documented as a future enhancement.

## ADR-006: Ownership Enforcement on Cancellation
- **Decision**: Even an `ADMIN` cannot cancel another user's booking via `POST /api/bookings/:id/cancel`. Ownership is strictly enforced (`booking.userId === req.user.id`), returning `403 Forbidden` otherwise.
