# Requirements Specification

## 1. System Overview

The **Event Ticket Booking System** is a production-grade full-stack web application enabling users to discover upcoming events, search and filter by multiple criteria, book tickets safely under concurrent load, view their booking history, and cancel eligible bookings. Administrators manage the event lifecycle (create, update, soft-delete/policy-controlled delete, and capacity expansion) and inspect booking activity.

## 2. Actors & Roles

| Role | Capabilities |
| :--- | :--- |
| **Anonymous Visitor** | Browse upcoming events, search/filter events, view event details, register, log in. |
| **Authenticated User (`USER`)** | All visitor capabilities + book tickets for upcoming events, view own booking history (upcoming, past, cancelled), cancel own eligible bookings. |
| **Administrator (`ADMIN`)** | All user capabilities + create events, update events, delete events (per deletion policy), add seats to events, view admin dashboard & event booking summaries. |

## 3. Functional Requirements

### 3.1 Authentication & Authorization
- **FR-AUTH-01**: Users can register with `name`, `email`, and `password`.
- **FR-AUTH-02**: Passwords must be hashed using `bcrypt` (cost factor >= 10, never stored or returned in plain text).
- **FR-AUTH-03**: Duplicate email registration must be rejected with `409 Conflict` (`EMAIL_ALREADY_EXISTS`).
- **FR-AUTH-04**: Users can log in with `email` and `password` to receive a signed JWT access token (`HS256`, configurable expiry).
- **FR-AUTH-05**: Protected endpoints reject missing/malformed/expired tokens with `401 Unauthorized` and insufficient roles with `403 Forbidden`.
- **FR-AUTH-06**: Users cannot access or mutate other users' private bookings (`403 Forbidden` / IDOR protection).
- **FR-AUTH-07**: Initial admin account is provisioned via a deterministic, environment-configured database seed script (never hardcoded production secrets).

### 3.2 Event Management
- **FR-EVT-01**: Public discovery (`GET /api/events`) returns upcoming events (`startsAt > now`) by default, paginated and sorted.
- **FR-EVT-02**: Search (`GET /api/events/search`) supports server-side filtering by `q` (event name or venue), `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `includePast`, `sortBy`, `sortOrder`, `page`, and `limit`.
- **FR-EVT-03**: Event details (`GET /api/events/:id`) returns complete event metadata including `availableSeats` and `totalSeats`.
- **FR-EVT-04**: Admins can create events (`POST /api/events`) with unique `eventCode`, valid future `startsAt`, non-negative `ticketPrice` (> 0 or >= 0 validated), and positive `totalSeats`. `availableSeats` initializes to `totalSeats`.
- **FR-EVT-05**: Admins can update events (`PUT /api/events/:id`). Updates cannot cause `availableSeats > totalSeats` or reduce `totalSeats` below committed (booked) seats (`totalSeats - availableSeats`).
- **FR-EVT-06**: Admins can add seats (`POST /api/events/:id/add-seats`) by a positive integer `additionalSeats`, atomically incrementing both `totalSeats` and `availableSeats`.
- **FR-EVT-07**: Admins can delete events (`DELETE /api/events/:id`) following a strict **Integrity-Preserving Deletion Policy**:
  - If an event has **no** bookings (`BOOKING` count == 0), it is hard-deleted.
  - If an event **has** historical bookings, deletion is rejected with `409 Conflict` (`EVENT_HAS_BOOKINGS`) unless archived/cancelled, OR wait: to satisfy both "Deletion must not destroy historical booking records or leave orphaned data" and "Define and document an appropriate deletion policy for events with bookings", we adopt a **Soft-Cancel/Archive or Reject-With-Clear-Policy** rule: events with active `CONFIRMED` bookings cannot be deleted (`409 EVENT_HAS_ACTIVE_BOOKINGS`); events with only `CANCELLED` or past bookings are soft-deleted (`deletedAt` timestamp set, hidden from public discovery while preserving all historical `Booking` rows and foreign-key integrity). Events with zero bookings are permanently deleted.

### 3.3 Ticket Booking Engine (Concurrency-Critical)
- **FR-BKG-01**: Authenticated users can book `tickets` (integer >= 1) for an upcoming event (`POST /api/events/:id/book`).
- **FR-BKG-02**: Past events (`startsAt <= CURRENT_TIMESTAMP`) and soft-deleted events cannot be booked.
- **FR-BKG-03**: Concurrency safety: Simultaneous booking requests must never oversell (`availableSeats` must never become negative). Handled via a PostgreSQL transaction executing an atomic conditional `UPDATE` on `events`.
- **FR-BKG-04**: Price snapshot: `unitPriceAtBooking` captures `event.ticketPrice` at booking time; `totalPrice = unitPriceAtBooking * tickets` computed with Decimal-safe arithmetic.
- **FR-BKG-05**: Initial booking status is `CONFIRMED`, `bookedAt` is recorded in UTC, and failed bookings roll back cleanly with zero seat deduction.
- **FR-BKG-06**: Users can view their own booking history (`GET /api/bookings/me`) with event metadata and status filtering.

### 3.4 Cancellation Engine
- **FR-CNC-01**: Only the booking owner (`booking.userId === req.user.id`) can cancel a booking (`POST /api/bookings/:id/cancel`). Even `ADMIN` cannot bypass ownership on the user cancellation endpoint.
- **FR-CNC-02**: Only `CONFIRMED` bookings for events that have not yet started (`event.startsAt > CURRENT_TIMESTAMP`) can be cancelled.
- **FR-CNC-03**: Concurrent double-cancellation requests must restore seats **exactly once** using a conditional atomic `UPDATE` on `bookings` (`WHERE id = :id AND user_id = :userId AND status = 'CONFIRMED'`) inside a transaction, followed by restoring `availableSeats = LEAST(totalSeats, availableSeats + tickets)`.

## 4. Non-Functional Requirements
- **NFR-01 Correctness & ACID**: Monetary math uses `Prisma.Decimal` (`NUMERIC(10, 2)`), timestamps are UTC, and DB check constraints backstop application validation.
- **NFR-02 Security**: Helmet headers, strict CORS, rate limiting, Zod validation, parameterized Prisma/SQL queries, no secret or stack-trace leaks in production.
- **NFR-03 Performance**: Indexed database columns, server-side pagination/filtering, zero N+1 queries, Prisma connection pooling, React Query caching & route-level code splitting.
- **NFR-04 Observability & Docs**: Swagger/OpenAPI at `/api/docs`, structured request/error logging, health endpoint `/api/health`.
