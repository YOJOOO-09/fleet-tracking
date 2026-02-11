# Fleet Tracker (Mini Porter Style)

A full-stack fleet logistics platform with one connected flow across **Customer**, **Driver**, and **Admin**.

## What is live now

- Public landing and booking flow (`/` and `/book`)
- Instant order creation with auto-dispatch to available vehicle/driver
- Public tracking (`/track/:orderId`) and track-by-order-number API
- Role-based authentication and authorization for Admin/Driver/Customer
- Customer authenticated portal (`/customer`) for personal order history
- Admin operations (drivers, orders, assignment, analytics views)
- Driver console (`/driver`) for assigned orders and status progression

## Tech Stack

- Frontend: React (`client`)
- Backend: Node.js + Express + Socket.IO (`server`)
- Database: PostgreSQL
- Cache/Realtime state: Redis (with in-memory fallback in backend)
- Auth: JWT

## Project Structure

- `client/` - React frontend
- `server/` - Express backend APIs + websocket server
- `server/database/` - SQL schemas
- `README.md` - This single source of truth

## Role Model

### Customer
- Can register/login as customer only
- Can book a new trip from `/book`
- Can view only own orders from authenticated `/api/orders`
- Can track orders publicly by link/order ID/order number

### Driver
- Can login and see only assigned/in-progress orders
- Can update own order status (`picked_up`, `in_transit`, `delivered`)
- Cannot update or access other drivers' orders

### Admin
- Full fleet visibility and control
- Create/manage drivers and vehicles
- Assign drivers to orders manually when needed
- Access analytics endpoints

## Authentication & Security Rules

- JWT required for protected APIs
- Public registration always creates `customer` role
- Driver/Admin accounts are managed through admin flows
- Role access enforced in backend routes:
  - `/api/orders` list is role-filtered
  - `/api/orders/:id/status` has role-aware allowed transitions
  - `/api/drivers` admin-only (except own-driver profile endpoints)
  - `/api/vehicles` admin/driver read, admin write

## Core Connected Flow

1. Customer books order from `/book` (public)
2. Backend creates or reuses customer identity
3. Backend auto-assigns best available vehicle/driver
4. Order becomes `assigned` immediately when possible
5. Customer tracks from `/track/:orderId`
6. Driver updates lifecycle to delivered
7. Vehicle automatically becomes available again

## Environment Variables

### Backend (`server/.env`)

- `PORT=5001`
- `DATABASE_URL=postgresql://<user>@localhost:5432/fleet_tracker`
- `REDIS_URL=redis://localhost:6379`
- `CLIENT_URL=http://localhost:3000`
- `JWT_SECRET=<set-a-strong-secret>`

### Frontend (`client/.env`)

- `REACT_APP_API_URL=http://localhost:5001/api` (optional, defaults in code)
- `REACT_APP_SOCKET_URL=http://localhost:5001` (optional)

## Setup (Local)

### 1. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Setup database

```bash
psql -d fleet_tracker -f server/database/schema.sql
psql -d fleet_tracker -f server/database/new-features-schema.sql
```

### 3. Run backend and frontend

From root:

```bash
npm run start:backend
npm run start:frontend
```

Or directly:

```bash
cd server && npm run start
cd client && npm run start
```

## URLs

- Public Home: `http://localhost:3000/`
- Book: `http://localhost:3000/book`
- Customer Portal: `http://localhost:3000/customer`
- Driver Portal: `http://localhost:3000/driver`
- Admin Dashboard: `http://localhost:3000/admin`
- API Health: `http://localhost:5001/health`

## Important APIs

### Public

- `POST /api/orders/public-booking`
- `GET /api/orders/:id`
- `GET /api/orders/track/:orderNumber`

### Auth

- `POST /api/auth/register` (creates customer)
- `POST /api/auth/login`
- `GET /api/auth/me`

### Protected (JWT)

- `GET /api/orders` (role-filtered)
- `POST /api/orders` (admin/customer)
- `PATCH /api/orders/:id/status` (role-aware)
- `PATCH /api/orders/:id/assign` (admin)
- `GET /api/drivers` (admin)
- `GET /api/vehicles` (admin/driver)

## Build

```bash
cd client && npm run build
```

## Current Quality Status

- Frontend build: passes
- Backend auth enforcement: active
- Public booking + auto-dispatch: working
- Track by order ID + order number: working

## UI Template Integration (Next Step)

When you share your design templates, the UI can be mapped exactly to your visual system without changing backend contracts.

What to share:
- Figma link or static screens
- Brand tokens (colors, typography, spacing)
- Component states (normal/hover/error/loading)
- Mobile + desktop variants

Then we will apply a pure handcrafted UI implementation (no generated style artifacts) on top of current connected architecture.
