# BPS Web Service

A two-part order management system:

- **Backend** – Spring Boot (Java 25) REST API + STOMP WebSocket, MySQL via JPA.
- **Frontend** – Angular 22 (standalone components + signals, SSR) with Bootstrap 5.

## Features

| Page | Roles | Description |
|------|-------|-------------|
| Login | everyone | Username/password authentication or a limited DELIVERY guest session. |
| Form | ADMIN, SALE | Create an order: pick/search customer (auto-fills address/location), note, dynamic item list. |
| Order Dashboard | ADMIN, SALE, STAFF, DELIVERY | 7-day weekly board of order cards; change status via buttons with **real-time** updates over STOMP. |
| Filter Search History | ADMIN, SALE | Filter orders by customer + date range, results in a table. |
| Customers | ADMIN | Full CRUD for customers. |
| Add Staff | ADMIN | Create a staff account with role, contact details, and an initial password. |
| Reset Password Management | ADMIN | Search staff and set a new password or generate a temporary one. |

## Backend

### Run

```
./gradlew bootRun
```

Configure the database in `src/main/resources/application.properties`. JPA `ddl-auto=update`
creates the tables (`customer`, `item`, `orders`, `staff`).

Set `APP_JWT_SECRET` to a stable, private random value in each deployed environment. If it is
unset, the service creates an ephemeral signing key on startup, which invalidates existing tokens
after a restart.

On startup, existing staff rows without usernames are assigned a username based on their normalized
name and staff ID (for example `jane.doe.12`), and plaintext passwords are migrated to BCrypt hashes.
Existing accounts must be active and have a supported role to log in. The staff schema includes
username, hashed password, role, email, phone number, active/inactive status, and timestamps.

### REST API

- `POST /api/auth/login` – `{ "username": "...", "password": "..." }` → role, name, and JWT.
- `POST /api/auth/guest` – start a no-credentials DELIVERY guest session.
- `POST /api/auth/logout` – revoke the current JWT for the lifetime of this backend process.
- `GET /api/staff?search=` / `GET /api/staff/{id}` – list/search staff and get a staff member (ADMIN).
- `POST /api/staff` – create a staff account with a BCrypt-hashed password (ADMIN).
- `PUT /api/staff/{id}` – update staff profile fields (ADMIN).
- `POST /api/staff/reset-password` – `{ "staffId": 1, "newPassword": "..." }`; omit the password to generate one (ADMIN).
- `GET/POST/PUT/DELETE /api/customers` – customer CRUD (`?search=` by name).
- `POST /api/form/order` – create an order. `GET /api/form/latest-items?customerId=` – last items.
- `GET /api/dashboard/week?start=YYYY-MM-DD` – 7-day orders.
- `GET /api/dashboard/search?startDate=&endDate=&customerId=` – history.
- `PUT /api/dashboard/{id}/status` – `{ "status": "..." }`, broadcasts to `/topic/orders`.

Real-time: STOMP endpoint `/ws` (SockJS), topic `/topic/orders`.
Order statuses: `NEW`, `PREPARING`, `DELIVERING`, `DONE`.
All `/api/**` endpoints except login and guest-session creation require a valid Bearer JWT;
staff-management and customer APIs are ADMIN-only.

## Frontend

```
cd angular
npm install
npm start        # dev server with proxy to backend (localhost:8080)
npm run build    # production build
```

The dev proxy (`proxy.conf.json`) forwards `/api` and `/ws` to the backend.
