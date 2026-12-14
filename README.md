# Store Rating Platform

Role-based web app where users rate stores from 1 to 5.

**Stack:** Express.js, PostgreSQL, React (Vite), JWT, bcrypt

## Features

- Single login for **System Administrator**, **Normal User** and **Store Owner**
- Admin: dashboard (total users, stores, ratings), add users/admins/owners and stores, filter and sort every list, user details (store owners show their rating)
- Normal user: sign up, search stores by name or address, submit and modify 1 to 5 ratings, change password
- Store owner: average rating, list of users who rated the store, change password
- Validation on frontend and backend (name 20-60, address max 400, password 8-16 with 1 uppercase + 1 special, email format)
- Sortable (ascending/descending) tables

## Project structure

```
backend/   Express API (routes -> middleware -> controllers -> PostgreSQL)
frontend/  React app (pages, components, context, hooks)
docs/      architecture diagram
GUIDE.md   Beginner mentor guide (read this to learn the project)
```

## Setup

Requirements: Node 18+, PostgreSQL 13+

```bash
# 1. Create the database
psql -U postgres -c "CREATE DATABASE store_rating;"

# 2. Backend
cd backend
cp .env.example .env        # Windows: copy .env.example .env  -> then edit DB_PASS
npm install
npm run db:init             # create tables
npm run db:seed             # sample data + admin account
npm run dev                 # http://localhost:5000/api

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

## Demo accounts (created by `npm run db:seed`)

| Role | Email | Password |
|---|---|---|
| Admin | admin@storerating.com | Admin@123 |
| Store owner | owner1@storerating.com | Owner@123 |
| Normal user | user1@storerating.com | User@123 |

## API summary

| Method | Path | Role |
|---|---|---|
| POST | /api/auth/signup | public |
| POST | /api/auth/login | public |
| PATCH | /api/auth/password | any logged in |
| GET | /api/admin/dashboard | admin |
| POST | /api/admin/users, /api/admin/stores | admin |
| GET | /api/admin/users, /api/admin/users/:id, /api/admin/stores | admin |
| GET | /api/stores | user |
| POST | /api/stores/:id/rating | user |
| GET | /api/owner/dashboard | store owner |

## Database

`users`, `stores`, `ratings` (see `backend/src/db/schema.sql`). `ratings` has `UNIQUE (user_id, store_id)` and `CHECK (rating BETWEEN 1 AND 5)`. Average ratings are calculated with `AVG()` at query time.

## Tests

With the API running and the database seeded: `cd backend && npm run test:smoke` (41 checks covering auth, validation, roles, filters, sorting, ratings, owner dashboard).

## Design notes

- Passwords hashed with bcrypt; JWT carries `id` and `role`
- `authenticate` + `authorize(role)` middleware protects every private route
- SQL uses parameters (`$1`), and sort columns come from a whitelist (no SQL injection)
- Address is optional (task gives only a maximum); store name allows 1-100 characters
