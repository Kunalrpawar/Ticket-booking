# Software Architecture

## 1. Architectural Style: Modular Monolith

The system uses a **layered modular monolith** in TypeScript (Express + Prisma + PostgreSQL) paired with a decoupled React + Vite SPA frontend. A modular monolith gives strict domain boundaries and independent unit/integration testability without the operational overhead, distributed-transaction complexity, or network latency of premature microservices.

```
+-------------------------------------------------------------------+
|                        Frontend (React SPA)                       |
|  Pages -> Components -> Hooks (TanStack Query) -> API Services    |
+---------------------------------+---------------------------------+
                                  | HTTPS / JSON (Bearer JWT)
                                  v
+-------------------------------------------------------------------+
|                      Backend (Express App)                        |
|  Middleware: Helmet | CORS | RateLimit | Zod Validate | Auth/RBAC |
|  +-------------------------------------------------------------+  |
|  | Modules: auth | users | events | bookings                   |  |
|  |   Controller (HTTP req/res)                                 |  |
|  |     -> Service (Business rules, transaction orchestration)  |  |
|  |       -> Repository (Prisma & atomic SQL queries)           |  |
|  +-------------------------------------------------------------+  |
|  | Shared: AppError hierarchy | Decimal helpers | Logger       |  |
+---------------------------------+---------------------------------+
                                  | TCP / Prisma Connection Pool
                                  v
+-------------------------------------------------------------------+
|                     PostgreSQL 16 Database                        |
|  Tables: users | events | bookings                                |
|  Constraints: CHECK (available_seats >= 0), CHECK (avail <= tot)  |
+-------------------------------------------------------------------+
```

## 2. Layer Responsibilities

| Layer | Responsibility | Prohibited Actions |
| :--- | :--- | :--- |
| **Routes** | Wire HTTP verbs/paths, middleware (`authenticate`, `authorize`, `validate`), and controller methods. | No business logic or DB calls. |
| **Controllers** | Parse validated `req.body`/`req.query`/`req.params`, invoke Service, format standard `{ success, data, message }` responses. | No direct Prisma/SQL calls or domain math. |
| **Services** | Enforce business rules, ownership checks, Decimal price calculations, transaction boundaries, and domain error mapping. | No `req`/`res` Express objects. |
| **Repositories** | Encapsulate Prisma queries and atomic conditional SQL updates (`$executeRaw` / `$queryRaw`). Accept optional transaction client (`Prisma.TransactionClient`). | No HTTP status codes or business authorization decisions. |
| **Middleware** | JWT verification, RBAC role enforcement, Zod schema validation, global error serialization, rate limiting, security headers. | No domain-specific persistence logic. |

## 3. Dependency Injection & Testability

Services accept repository interfaces/instances via constructor injection with sensible defaults for production wiring. This allows:
- Fast unit testing of edge cases with in-memory fakes where appropriate (e.g., error propagation or validation).
- Real PostgreSQL integration and concurrency testing through `app.ts` + Supertest against an isolated test database.

## 4. Request Lifecycle

1. **Ingress**: `helmet`, `cors`, `express.json({ limit: '100kb' })`, `morgan`/structured logger, and `rateLimit`.
2. **Auth & Validation**: `authenticate` verifies Bearer JWT and attaches `req.user`; `authorize('ADMIN')` checks role; `validate(schema)` runs Zod parsing on `body`/`query`/`params`.
3. **Execution**: Controller calls Service -> Repository -> PostgreSQL.
4. **Error Handling**: Any thrown `AppError` (or Zod/Prisma error) is caught by the centralized `errorHandler` middleware and serialized to `{ success: false, error: { code, message } }`. Stack traces and Prisma internal codes are logged internally and never returned in production responses.
