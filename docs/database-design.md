# Database Design

## 1. Entity-Relationship Diagram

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
        string image_url "nullable"
        timestamptz deleted_at "nullable (soft delete)"
        timestamptz created_at
        timestamptz updated_at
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
        timestamptz cancelled_at "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
```

## 2. Schema & Constraint Decisions

### 2.1 Data Types
- **Primary Keys**: `UUID` (`@default(uuid())`) prevents sequential ID enumeration (IDOR mitigation) and works cleanly across distributed/test environments.
- **Monetary Values**: `DECIMAL(10, 2)` (`NUMERIC(10, 2)`) for `ticket_price`, `unit_price_at_booking`, and `total_price`. Floating-point types (`FLOAT`/`DOUBLE`) are strictly avoided to prevent IEEE-754 rounding errors.
- **Timestamps**: `TIMESTAMPTZ` (UTC stored in PostgreSQL) for all temporal fields (`starts_at`, `booked_at`, `cancelled_at`, `created_at`, `updated_at`, `deleted_at`).
- **Enums**: Native PostgreSQL enums `Role` (`USER`, `ADMIN`) and `BookingStatus` (`CONFIRMED`, `CANCELLED`).

### 2.2 Database-Level CHECK Constraints (Defense in Depth)
Beyond application and Zod validation, PostgreSQL `CHECK` constraints guarantee data invariants even under raw SQL or concurrent anomalies:
- `events_total_seats_positive`: `CHECK (total_seats > 0)`
- `events_available_seats_non_negative`: `CHECK (available_seats >= 0)`
- `events_available_lte_total`: `CHECK (available_seats <= total_seats)`
- `events_ticket_price_non_negative`: `CHECK (ticket_price >= 0)`
- `bookings_tickets_positive`: `CHECK (tickets > 0)`
- `bookings_unit_price_non_negative`: `CHECK (unit_price_at_booking >= 0)`
- `bookings_total_price_non_negative`: `CHECK (total_price >= 0)`

### 2.3 Foreign Keys & Deletion Integrity
- `bookings.user_id -> users.id` (`ON DELETE RESTRICT`)
- `bookings.event_id -> events.id` (`ON DELETE RESTRICT`)
- Soft deletion (`deleted_at`) on `events` ensures historical bookings remain queryable with complete event details whenever past/cancelled bookings exist.

### 2.4 Indexes
| Table | Index | Purpose |
| :--- | :--- | :--- |
| `users` | `UNIQUE (email)` | Fast login lookup & duplicate registration enforcement |
| `events` | `UNIQUE (event_code)` | Fast lookup by event code & uniqueness guarantee |
| `events` | `INDEX (starts_at)` | Upcoming event filtering & date-range queries |
| `events` | `INDEX (category)` | Category filtering |
| `events` | `INDEX (deleted_at, starts_at)` | Composite index for active upcoming event discovery |
| `bookings` | `INDEX (user_id)` | Fast `GET /api/bookings/me` queries |
| `bookings` | `INDEX (event_id)` | Admin event booking aggregation & deletion checks |
| `bookings` | `INDEX (status)` | Filtering confirmed/cancelled bookings |
| `bookings` | `INDEX (user_id, booked_at DESC)` | Sorted user booking history without filesort |

### 2.5 Booking Price Snapshots
`unit_price_at_booking` and `total_price` are persisted on `bookings` at transaction time. If an `ADMIN` subsequently updates `events.ticket_price`, existing receipts and booking histories remain historically accurate.
