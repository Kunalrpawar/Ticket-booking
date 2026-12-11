# EventPulse — Event Ticket Booking System

A production-grade, concurrency-safe full-stack **Event Ticket Booking System** built with **Node.js, TypeScript, Express, Prisma, PostgreSQL, React, Vite, Tailwind CSS, and Playwright** using strict Test-Driven Development (TDD).

---

## 1. Project Overview

EventPulse enables users to discover upcoming events, search and filter by keyword, category, date range, and price range, book multiple tickets atomically without overselling, inspect their booking history, and cancel eligible bookings. Administrators can create, edit, and delete events (under an integrity-preserving deletion policy), expand seat capacity, and inspect real-time booking & revenue summaries.

## 2. Key Features

- **Authentication & RBAC**: Registration, login, `bcrypt` password hashing, JWT Bearer authentication, `USER` and `ADMIN` roles, and ownership enforcement (`403 Forbidden` on IDOR attempts).
- **Event Management & Server-Side Discovery**: Paginated upcoming events by default, server-side search across name/venue/category/code, date & price range filters, sorting, atomic seat expansion (`add-seats`), and hard/soft deletion policy.
- **Concurrency-Safe Booking Engine**: Atomic PostgreSQL conditional `UPDATE` inside ACID transactions (`available_seats >= requested_tickets AND starts_at > CURRENT_TIMESTAMP`) with `Decimal` price snapshots and automatic rollback on failure.
- **Idempotent Cancellation Engine**: Atomic conditional status transition (`CONFIRMED -> CANCELLED`) and single-restoration seat update (`LEAST(total_seats, available_seats + tickets)`), enforcing owner-only cancellation before event start.
- **Modern React SPA**: 9 responsive pages with TanStack Query, React Hook Form + Zod validation, loading skeletons, confirmation modals, toast feedback, and route-level code splitting.
- **OpenAPI / Swagger Docs**: Interactive API explorer at `/api/docs` and raw spec at `/api/docs.json`.

## 3. Technology Stack

| Layer | Stack |
| :--- | :--- |
| **Backend** | Node.js 20, TypeScript (strict), Express, Prisma ORM, Zod, JWT (`jsonwebtoken`), `bcrypt`, Helmet, CORS, `express-rate-limit`, Swagger UI |
| **Database** | PostgreSQL 16 (`DECIMAL(10,2)` money, `TIMESTAMPTZ` UTC timestamps, `CHECK` constraints, targeted indexes) |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router v7, TanStack Query v5, React Hook Form, Zod, Lucide React |
| **Testing** | Vitest, Supertest, real PostgreSQL test database, Playwright (Chromium E2E) |
| **DevOps** | Docker, Docker Compose, GitHub Actions CI, ESLint, Prettier |

## 4. Architecture Diagram

```
+-------------------------------------------------------------------+
|                        Frontend (React SPA)                       |
|  Pages -> Components -> TanStack Query -> Fetch API Client (JWT)  |
+---------------------------------+---------------------------------+
                                  | HTTP/JSON
                                  v
+-------------------------------------------------------------------+
|                   Backend (Express Modular Monolith)              |
|  Helmet | CORS | RateLimit | Morgan | Zod Validate | Auth / RBAC  |
|  +-------------------------------------------------------------+  |
|  | Modules: auth | users | events | bookings                   |  |
|  |   Controller -> Service (Transactions) -> Repository (SQL)  |  |
|  +-------------------------------------------------------------+  |
+---------------------------------+---------------------------------+
                                  | Prisma Pool
                                  v
+-------------------------------------------------------------------+
|                     PostgreSQL 16 Database                        |
|  users | events | bookings (+ CHECK constraints & B-tree indexes) |
+-------------------------------------------------------------------+
```

## 5. Database ER Diagram

```mermaid
erDiagram
    USER ||--o{ BOOKING : places
    EVENT ||--o{ BOOKING : receives

    USER {
        uuid id PK
        string name
        string email UK
        string password_hash
        enum role "USER | ADMIN"
        timestamptz created_at
        timestamptz updated_at
    }

    EVENT {
        uuid id PK
        string event_code UK
        string name
        text description
        string venue
        string category
        timestamptz starts_at
        decimal ticket_price "NUMERIC(10,2)"
        int total_seats
        int available_seats
        string image_url
        timestamptz deleted_at
    }

    BOOKING {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        int tickets
        decimal unit_price_at_booking "NUMERIC(10,2)"
        decimal total_price "NUMERIC(10,2)"
        enum status "CONFIRMED | CANCELLED"
        timestamptz booked_at
        timestamptz cancelled_at
    }
```

## 6. Project Structure

```
event-ticket-booking/
├── backend/
│   ├── prisma/              # Schema, SQL migrations (with CHECK constraints), seed script
│   ├── src/
│   │   ├── config/          # Env validation, Prisma singleton, OpenAPI spec
│   │   ├── middleware/      # JWT auth/RBAC, Zod validation, error handler
│   │   ├── modules/         # auth, users, events, bookings (routes/controller/service/repo/schema)
│   │   ├── shared/          # AppError hierarchy, Decimal money utils, response envelope
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/               # Unit, integration, concurrency, and journey tests
├── frontend/
│   ├── e2e/                 # Playwright E2E journey & responsive tests
│   └── src/
│       ├── components/      # Navbar, Footer, EventCard, EventForm, ConfirmModal, ProtectedRoute
│       ├── context/         # AuthContext, ToastContext
│       ├── layouts/         # MainLayout
│       ├── pages/           # All 9 application pages
│       ├── services/        # API client & resource modules
│       ├── types/           # Strict TypeScript API contracts
│       └── utils/           # Currency/date formatting
├── docs/                    # Requirements, architecture, DB design, API contract, ADRs, test strategy
├── prompts/                 # AI prompt & transparency logs
├── screenshots/             # Verified desktop & mobile UI screenshots
├── .github/workflows/ci.yml # GitHub Actions CI pipeline
└── docker-compose.yml       # PostgreSQL 16 + Backend + Frontend orchestration
```

## 7. Prerequisites

- Node.js `>= 20` and npm `>= 10`
- Docker & Docker Compose (or PostgreSQL 16 running locally)

## 8. Installation Instructions

```bash
git clone <repository-url>
cd event-ticket-booking
npm run install:all
```

## 9. Environment Variables

Copy `.env.example` to `.env` (and `backend/.env` / `frontend/.env` as needed):

| Variable | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | Primary PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5435/event_booking?schema=public` |
| `DATABASE_URL_TEST` | Isolated PostgreSQL database for integration tests | `postgresql://postgres:postgres@localhost:5435/event_booking_test?schema=public` |
| `PORT` | Backend HTTP port | `4000` |
| `CORS_ORIGIN` | Allowed frontend origin(s) | `http://localhost:5173` |
| `JWT_SECRET` | Secret for signing JWT access tokens (min 16 chars) | `replace-in-production` |
| `JWT_EXPIRES_IN` | JWT token lifetime | `1d` |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Initial seeded admin credentials | `admin@eventpulse.local` / `AdminPassword123!` |
| `VITE_API_URL` | Frontend API base URL | `http://localhost:4000/api` |

## 10. Database Migration Commands

```bash
# Start PostgreSQL container (creates both event_booking and event_booking_test)
docker compose up -d postgres --wait

# Apply migrations to development DB
npm run db:migrate

# Apply migrations to test DB
DATABASE_URL="postgresql://postgres:postgres@localhost:5435/event_booking_test?schema=public" npm --prefix backend run prisma:migrate
```

## 11. Seed Commands

```bash
npm run db:seed
```

## 12. Backend Startup

```bash
npm --prefix backend run dev
# API: http://localhost:4000
# Swagger Docs: http://localhost:4000/api/docs
```

## 13. Frontend Startup

```bash
npm --prefix frontend run dev
# Web App: http://localhost:5173
```

Or run both together from root:
```bash
npm run dev
```

## 14. Docker Startup

Run the full containerized stack (PostgreSQL + Backend + Nginx Frontend):

```bash
docker compose up --build -d
```

- Frontend: `http://localhost:5173`
- Backend API & Swagger: `http://localhost:4000/api/docs`

## 15. Test Commands

```bash
# Backend unit + PostgreSQL integration + concurrency tests
npm --prefix backend test

# Backend tests with coverage report
npm --prefix backend run test:coverage

# Typechecking & Linting
npm run typecheck
npm run lint

# Playwright E2E tests (requires backend & frontend running)
npm --prefix frontend run test:e2e
```

## 16. Test Report

All test suites run against real PostgreSQL 16 (`event_booking_test` for backend integration/concurrency, `event_booking` for Playwright E2E):

- **Backend Unit + Integration + Concurrency (Vitest + Supertest)**: **45 / 45 passed** across 6 test files (`0` failed)
  - Unit (`money.test.ts`): 2 passed
  - Auth & RBAC (`auth.test.ts`): 10 passed
  - Event CRUD, Search, Pagination & Deletion Policy (`events.test.ts`): 14 passed
  - Bookings & Cancellations (`bookings.test.ts`): 13 passed
  - Concurrency & Transaction Rollbacks (`concurrency.test.ts`): 5 passed (12-way seat contention, 6x2 multi-ticket contention, 5-way concurrent cancellation, booking & cancel rollback)
  - End-to-End API Journey (`journey.test.ts`): 1 passed
- **Backend Code Coverage**: 82.46% statements, 78.05% branches, 94.87% functions, 82.46% lines
- **Frontend E2E (Playwright Chromium)**: **2 / 2 passed** (`0` failed) — full registration, search, booking, My Bookings cancellation, Admin CRUD + add seats, and mobile responsiveness.

## 17. API Documentation

- Interactive Swagger UI: `http://localhost:4000/api/docs`
- OpenAPI 3.0 JSON: `http://localhost:4000/api/docs.json`
- Detailed markdown specification: [docs/api-contract.md](./docs/api-contract.md)

## 18. Screenshots

| Explore Events | Event Details |
| :---: | :---: |
| ![Explore Events](./screenshots/01-explore-events.png) | ![Event Details](./screenshots/02-event-details.png) |

| Booking Confirmed | My Bookings |
| :---: | :---: |
| ![Booking Confirmed](./screenshots/03-booking-confirmed.png) | ![My Bookings](./screenshots/04-my-bookings.png) |

| Admin Dashboard | Mobile Responsive View |
| :---: | :---: |
| ![Admin Dashboard](./screenshots/05-admin-dashboard.png) | ![Mobile Explore](./screenshots/06-mobile-explore.png) |

## 19. Engineering Decisions

Detailed Architecture Decision Records are documented in [docs/engineering-decisions.md](./docs/engineering-decisions.md):
- **ADR-001**: Atomic conditional SQL `UPDATE ... WHERE available_seats >= $1 AND starts_at > CURRENT_TIMESTAMP RETURNING ...` inside `prisma.$transaction`.
- **ADR-002**: Atomic conditional `CONFIRMED -> CANCELLED` transition preventing double-restoration races.
- **ADR-003**: Integrity-preserving event deletion policy (hard delete if 0 bookings, `409` if confirmed bookings exist, soft delete if cancelled-only history exists).
- **ADR-004**: `DECIMAL(10, 2)` with Prisma `Decimal` arithmetic.
- **ADR-005**: Bearer JWT auth & XSS protections.
- **ADR-006**: Strict booking owner enforcement on cancellations.

## 20. Security Considerations

- Passwords hashed with `bcrypt`; password hashes are stripped in explicit DTO serializers.
- Parameterized Prisma queries and `$queryRaw` tagged templates prevent SQL injection.
- `helmet`, restricted `CORS_ORIGIN`, `express.json({ limit: '100kb' })`, and `express-rate-limit` protect HTTP ingress.
- Global error handler maps Zod/Prisma/domain errors into uniform `{ success: false, error: { code, message } }` payloads without leaking stack traces or DB internals.
- UUID primary keys and server-side ownership checks prevent IDOR vulnerabilities.

## 21. Known Limitations

- JWT tokens are stored in `localStorage` for SPA simplicity; switching to `HttpOnly; SameSite=Strict` cookies with refresh-token rotation is recommended for stricter XSS resilience.
- Single-row PostgreSQL locking on `events` serializes bookings per event; extremely high-throughput flash sales (10k+ RPS on a single event) would benefit from seat-bucket sharding or queue-backed reservation workers.

## 22. Future Improvements

- `HttpOnly` cookie refresh-token rotation and email verification.
- Seat-map selection and QR-code PDF ticket generation.
- Asynchronous email receipts via a background job queue.
- Read replicas and Redis response caching for public event discovery.

## 23. My AI Usage

- **AI Tools Used**: Antigravity (Google DeepMind agentic engineering assistant) running locally in the workspace.
- **Tasks Assisted**: Authoring initial architecture & design docs, Prisma schema & SQL `CHECK` constraint migration, TDD Red-Green-Refactor test suites and backend modules, React SPA pages/components, Playwright E2E suite, Dockerfiles, and GitHub Actions CI configuration.
- **Architecture & Design Review**: Every concurrency boundary (row-level conditional updates in `booking.repository.ts`, `FOR UPDATE` lock during event seat updates, `LEAST(total_seats, ...)` restoration) was explicitly reviewed against PostgreSQL `READ COMMITTED` locking semantics before writing implementation code.
- **Test Verification**: Tests were executed against a real PostgreSQL 16 Docker container (`event_booking_test`) rather than mocked repositories; Red phases were verified prior to each module implementation, and concurrency tests simulated 12-way booking races and 5-way cancellation races.
- **Debugging Assistance**: Resolved strict TypeScript narrowing issues with Express v5 `req.params` types, `ZodTypeAny` schema effects in `validate.ts`, ESM `__dirname` handling in Playwright, and Playwright strict-mode locator collisions.
- **Manual Review & Visual Inspection**: Captured and inspected live browser screenshots of the running application, catching and fixing toast-stacking overlap and initial fade opacity transitions.
- **Limitations Encountered**: Local port `5433` was occupied by an existing container on the host, requiring port reconfiguration to `5435`, and Docker Desktop required explicit daemon lifecycle management in the Windows shell environment.
- **Key Takeaway**: Combining real database `CHECK` constraints, atomic conditional SQL updates, and genuine Red-Green-Refactor integration/concurrency tests catches subtle edge cases far earlier than unit mocks alone.
