# API Contract

Base URL: `/api`
Content-Type: `application/json`

## Standard Response Envelope

### Success
```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully"
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "details": []
  }
}
```
(`details` is included only for validation errors.)

---

## 1. Health & Docs
- `GET /api/health` — Returns service & DB connectivity status (`200 OK` or `503 Service Unavailable`).
- `GET /api/docs` — Interactive Swagger UI.
- `GET /api/docs.json` — Raw OpenAPI 3.0 specification.

---

## 2. Authentication Endpoints

### `POST /api/auth/register`
- **Auth**: Public
- **Body**: `{ "name": "string (2-100)", "email": "string (email)", "password": "string (min 8, upper, lower, digit)" }`
- **201 Created**: `{ user: { id, name, email, role, createdAt }, token: "jwt" }`
- **400 Bad Request** (`VALIDATION_ERROR`) | **409 Conflict** (`EMAIL_ALREADY_EXISTS`)

### `POST /api/auth/login`
- **Auth**: Public
- **Body**: `{ "email": "string", "password": "string" }`
- **200 OK**: `{ user: { id, name, email, role, createdAt }, token: "jwt" }`
- **401 Unauthorized** (`INVALID_CREDENTIALS`)

### `GET /api/auth/me`
- **Auth**: Bearer JWT (`USER` or `ADMIN`)
- **200 OK**: `{ user: { id, name, email, role, createdAt } }`
- **401 Unauthorized** (`UNAUTHORIZED`)

---

## 3. Event Management Endpoints

### `GET /api/events`
- **Auth**: Public
- **Query**: `page` (default 1), `limit` (default 12, max 50), `sortBy` (`startsAt` | `ticketPrice` | `createdAt` | `name`), `sortOrder` (`asc` | `desc`), `includePast` (`false` by default)
- **200 OK**: `{ items: Event[], pagination: { page, limit, total, totalPages } }`

### `GET /api/events/search`
- **Auth**: Public
- **Query**: `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `includePast`, `sortBy`, `sortOrder`, `page`, `limit`
- **200 OK**: `{ items: Event[], pagination: { page, limit, total, totalPages } }`
- **400 Bad Request** (`VALIDATION_ERROR`) if invalid date/price range

### `GET /api/events/:id`
- **Auth**: Public
- **200 OK**: `{ event: Event }`
- **404 Not Found** (`EVENT_NOT_FOUND`)

### `POST /api/events`
- **Auth**: Bearer JWT (`ADMIN` only)
- **Body**: `{ eventCode, name, description, venue, category, startsAt (ISO future), ticketPrice (number/string >= 0), totalSeats (int >= 1), imageUrl? }`
- **201 Created**: `{ event: Event }`
- **400 Bad Request** (`VALIDATION_ERROR` / `INVALID_EVENT_DATE`) | **401** | **403** (`FORBIDDEN`) | **409 Conflict** (`DUPLICATE_EVENT_CODE`)

### `PUT /api/events/:id`
- **Auth**: Bearer JWT (`ADMIN` only)
- **Body**: Partial update of `eventCode`, `name`, `description`, `venue`, `category`, `startsAt`, `ticketPrice`, `totalSeats`, `imageUrl`
- **200 OK**: `{ event: Event }`
- **400 Bad Request** (`INVALID_SEAT_CAPACITY` if `totalSeats < bookedSeats`) | **401** | **403** | **404** | **409** (`DUPLICATE_EVENT_CODE`)

### `DELETE /api/events/:id`
- **Auth**: Bearer JWT (`ADMIN` only)
- **Policy**:
  - Zero bookings -> hard delete (`200 OK`, `deletedMode: "HARD"`).
  - Has `CONFIRMED` bookings -> `409 Conflict` (`EVENT_HAS_ACTIVE_BOOKINGS`).
  - Has only `CANCELLED` (or historical non-active) bookings -> soft delete (`deletedAt = now`, `200 OK`, `deletedMode: "SOFT"`).
- **401** | **403** | **404** | **409**

### `POST /api/events/:id/add-seats`
- **Auth**: Bearer JWT (`ADMIN` only)
- **Body**: `{ "additionalSeats": integer >= 1 }`
- **200 OK**: `{ event: Event }`
- **400** | **401** | **403** | **404**

### `GET /api/events/:id/bookings`
- **Auth**: Bearer JWT (`ADMIN` only)
- **200 OK**: `{ event, bookings: BookingWithUser[], summary: { totalBookings, confirmedTickets, cancelledTickets, revenue } }`

---

## 4. Booking & Cancellation Endpoints

### `POST /api/events/:id/book`
- **Auth**: Bearer JWT (`USER` or `ADMIN`)
- **Body**: `{ "tickets": integer >= 1 }`
- **201 Created**: `{ booking: BookingWithEvent }`
- **400** (`VALIDATION_ERROR` / `EVENT_ALREADY_STARTED` / `INSUFFICIENT_SEATS`) | **401** | **404** (`EVENT_NOT_FOUND`) | **409** (`INSUFFICIENT_SEATS`)

### `GET /api/bookings/me`
- **Auth**: Bearer JWT (`USER` or `ADMIN`)
- **Query**: `status` (`CONFIRMED` | `CANCELLED`), `timeframe` (`upcoming` | `past`), `page`, `limit`
- **200 OK**: `{ items: BookingWithEvent[], pagination: { page, limit, total, totalPages } }`

### `POST /api/bookings/:id/cancel`
- **Auth**: Bearer JWT (Booking Owner only)
- **200 OK**: `{ booking: BookingWithEvent }`
- **400** (`EVENT_ALREADY_STARTED` / `BOOKING_ALREADY_CANCELLED`) | **401** | **403** (`FORBIDDEN` if not booking owner) | **404** (`BOOKING_NOT_FOUND`)
