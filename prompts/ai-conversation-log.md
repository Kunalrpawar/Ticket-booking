# AI Conversation & Prompt Transparency Log

## Tooling Used
- **Assistant**: Antigravity (Google DeepMind agentic coding assistant)
- **Session Context**: Executed inside `event-ticket-booking/` from initial repository inspection through architecture design, strict TDD implementation, PostgreSQL concurrency verification, React frontend construction, Playwright E2E verification, and final engineering review.

## Key User Prompt & Clarifications

### Initial Master Prompt
The user supplied the full Master Engineering Prompt specifying:
- Modular monolithic Express + TypeScript + Prisma + PostgreSQL backend with Zod, JWT, and bcrypt.
- React + TypeScript + Vite + Tailwind CSS + React Router + TanStack Query + React Hook Form + Zod + Lucide React frontend.
- Strict TDD Red-Green-Refactor workflow with real PostgreSQL integration and concurrency tests.
- Atomic conditional SQL updates for seat reservation and cancellation.
- Complete documentation (`docs/*.md`, `README.md`, OpenAPI/Swagger, CI/CD, Docker Compose, screenshots).
- Hosting the running web app locally with a live link.

### Clarifying Questions & User Responses
1. **Workspace isolation**: Confirmed creating a self-contained `event-ticket-booking/` project inside the workspace without altering the existing `Easeos` project files.
2. **PostgreSQL runtime**: Confirmed starting Docker Desktop locally to run PostgreSQL 16 for both development (`event_booking`) and test (`event_booking_test`) databases.
3. **Hosting preference**: Confirmed running the full stack locally and providing the live `localhost` web links alongside Docker Compose portability.

## Engineering Decisions Reviewed & Verified
1. **Concurrency control**: Replaced naive read-check-write with `UPDATE "events" SET "available_seats" = "available_seats" - $1 ... WHERE "available_seats" >= $1 AND "starts_at" > CURRENT_TIMESTAMP RETURNING ...` inside `prisma.$transaction`, backed by PostgreSQL `CHECK` constraints (`available_seats >= 0`, `available_seats <= total_seats`). Verified with 12-way and 6-way simultaneous HTTP requests via Supertest.
2. **Double-cancellation guard**: Used conditional atomic `UPDATE "bookings" SET "status" = 'CANCELLED' ... WHERE "status" = 'CONFIRMED' RETURNING ...` + `LEAST("total_seats", "available_seats" + $1)`. Verified with 5-way simultaneous cancel requests.
3. **Event deletion integrity**: Hard delete for zero bookings, `409 Conflict` for active confirmed bookings, soft delete (`deleted_at`) for cancelled-only booking history.
4. **TypeScript & Express v5 alignment**: Resolved strict `tsc --noEmit` issues around `ZodTypeAny` in `validate.ts`, `req.params.id` narrowing in Express v5 types, and `vite/client` ambient types in frontend.
