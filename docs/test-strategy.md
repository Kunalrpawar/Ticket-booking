# Test Strategy

## 1. TDD Workflow (Red -> Green -> Refactor)

Every backend module is developed strictly test-first:
1. **Red**: Write unit/integration tests describing the expected contract and edge cases; execute `vitest` and verify tests fail for the expected missing/unimplemented reason.
2. **Green**: Implement the minimal clean code across repository, service, controller, and routes to make the tests pass.
3. **Refactor**: Eliminate duplication, sharpen types/error messages, and re-run the entire suite.

## 2. Test Pyramid & Tools

| Layer | Tooling | Environment | Purpose |
| :--- | :--- | :--- | :--- |
| **Unit Tests** | Vitest | Isolated (pure logic, Zod schemas, Decimal helpers, error mapping) | Fast verification of validation rules, price math, and edge-case boundaries |
| **API & DB Integration Tests** | Vitest + Supertest | Real PostgreSQL test database (`DATABASE_URL_TEST`) | Auth, RBAC, event CRUD, server-side search/pagination, booking & cancellation transactions, DB rollbacks |
| **Concurrency Tests** | Vitest + Supertest (`Promise.all`) | Real PostgreSQL test database | Simultaneous booking of last seats (zero overselling) & simultaneous double-cancellation (restore seats exactly once) |
| **End-to-End (E2E) Tests** | Playwright | Real Frontend (Vite) + Real Backend + Real PostgreSQL | Complete user registration, login, discovery/search, ticket booking, My Bookings, cancellation, and Admin event management |

## 3. Test Database Isolation
- A dedicated PostgreSQL database (`event_booking_test`) is migrated via `prisma migrate deploy` before integration tests run.
- Integration suites truncate `bookings`, `events`, and `users` deterministically in `beforeEach` and close Prisma pools in `afterAll`.
- Suites execute sequentially (`fileParallelism: false` in Vitest) so concurrent tests within a test case contend cleanly against a clean database state without cross-file interference.

## 4. Mandatory Test Matrix

### Authentication
- Successful registration (`201`, hashed password in DB, no `passwordHash` in response, JWT returned)
- Duplicate email (`409`)
- Invalid email / weak password (`400`)
- Successful login (`200`), incorrect password (`401`), nonexistent email (`401`)
- Missing token (`401`), invalid/expired JWT (`401`)
- Non-admin attempting admin operation (`403`)

### Events
- Admin creates event (`201`), duplicate `eventCode` (`409`), past date (`400`), negative/invalid price (`400`), negative/zero seats (`400`)
- Admin updates event (`200`), update to duplicate `eventCode` (`409`), update `totalSeats` below booked seats (`400`)
- Admin adds seats (`200`), invalid seat addition (`400`)
- Admin deletes event with zero bookings (hard delete `200`), with active bookings (`409`), with cancelled-only bookings (soft delete `200`)
- Non-admin update/delete/create/add-seats (`403`)
- Search by name, category, venue, date range, price range, pagination, sorting, excluding past events by default

### Bookings & Concurrency
- Book 1 ticket, book multiple tickets, book exact last remaining seat (`availableSeats` hits `0`)
- Reject 0 tickets, negative tickets, decimal tickets (`400`)
- Reject insufficient seats (`409`/`400`), nonexistent event (`404`), past event (`400`), unauthenticated (`401`)
- Verify `unitPriceAtBooking` and `totalPrice` snapshot even if event price changes later
- **Concurrency test**: 10+ simultaneous requests for 2 seats when 5 seats remain -> exact subset succeeds (`5/2` = 2 succeed, remaining fail), `availableSeats` == 1 (or 0 for 1-seat contention), zero overselling
- **Transaction rollback test**: Simulate booking insertion failure after seat update -> `availableSeats` remains unchanged

### Cancellation & Concurrency
- Owner cancels confirmed booking (`200`, status `CANCELLED`, seats restored)
- Another user (and admin) cannot cancel someone else's booking (`403`)
- Double cancellation rejected (`400`)
- Cancellation after event start rejected (`400`)
- Cancellation of nonexistent booking (`404`)
- **Concurrency test**: 5 simultaneous cancel requests on the same booking -> exactly 1 succeeds, others fail, seats restored exactly once, never exceeding `totalSeats`
- **Transaction rollback test**: Simulate failure during seat restoration -> booking remains `CONFIRMED`
