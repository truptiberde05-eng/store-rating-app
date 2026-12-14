# Mentor Guide: Store Rating Platform (Express + PostgreSQL + React)

Read this top to bottom once, then build or run the project module by module.
Everything is written for a fresher. If a word is new, the analogy next to it explains it.

> **Why Express instead of NestJS?** The task allows ExpressJS, and Express is simpler to learn:
> one request goes through plain functions, with no decorators or dependency injection to learn first.
> Your Spring Boot knowledge still helps: routes = `@RestController`, controllers = handler methods,
> middleware = filters/interceptors, `pg` queries = JDBC/JPA queries.

---

## 0. Run the finished project first (15 minutes)

You already have Node, Git and PostgreSQL, and you created the database `store_rating`.

```bash
# --- Backend ---
cd backend
copy .env.example .env          # Windows. (Mac/Linux: cp .env.example .env)
# open .env and put YOUR postgres password in DB_PASS
npm install
npm run db:init                 # creates the 3 tables
npm run db:seed                 # creates admin + sample owners, users, stores, ratings
npm run dev                     # API on http://localhost:5000/api

# --- Frontend (new terminal) ---
cd frontend
copy .env.example .env
npm install
npm run dev                     # website on http://localhost:5173
```

Demo logins (created by the seed):

| Role | Email | Password |
|---|---|---|
| Admin | admin@storerating.com | Admin@123 |
| Store owner | owner1@storerating.com | Owner@123 |
| Normal user | user1@storerating.com | User@123 |

Automatic API check (API must be running): `cd backend && npm run test:smoke`. It runs 41 checks.

---

## 1. The assignment broken into small modules

```
M1  Setup + database          (tables, connection, seed)
M2  Authentication            (signup, login, JWT)
M3  Role-based access         (authenticate + authorize middleware)
M4  Admin APIs                (dashboard, add user/store, lists, filters, details)
M5  Normal user APIs          (store list, search, rating submit/update)
M6  Store owner API           (who rated my store, average)
M7  Change password           (all roles)
M8  React foundation          (axios, AuthContext, routes, ProtectedRoute)
M9  Shared UI                 (SortableTable, StarRating, FormField, Navbar)
M10 Role pages                (admin pages, user page, owner page)
M11 Polish                    (validation messages, README, deploy)
```

Build in this order. Test each module before starting the next one.

---

## 2. Big picture diagram

![architecture](docs/architecture.svg)

Request journey, in words:

```
Browser clicks "Rate 4 stars"
   |  POST /api/stores/7/rating   + header  Authorization: Bearer <token>
   v
Express  ->  authenticate (is the token valid?)
         ->  authorize('USER')   (is this a normal user?)
         ->  rateStore controller (validate 1..5, save to DB)
   v
PostgreSQL: INSERT ... ON CONFLICT DO UPDATE
   v
JSON answer goes back -> React reloads the list
```

---

## 3. Database design

Think of three notebooks:

- **users**: one row per person (admin, customer or shop owner)
- **stores**: one row per shop
- **ratings**: one row for each "this person gave this shop N stars"

```sql
users   (id PK, name, email UNIQUE, password_hash, address, role, created_at)
stores  (id PK, name, email UNIQUE, address, owner_id FK -> users.id, created_at)
ratings (id PK, user_id FK -> users.id, store_id FK -> stores.id,
         rating CHECK 1..5, created_at, updated_at, UNIQUE(user_id, store_id))
```

The real SQL is in `backend/src/db/schema.sql`.

### Why it is designed this way (best practices)

| Decision | Reason |
|---|---|
| Single `users` table with a `role` column | One login for everyone; a role decides access |
| `password_hash` (bcrypt) | Real passwords are never stored |
| `UNIQUE(LOWER(email))` | No two accounts with the same email, ignoring capitals |
| `CHECK (rating BETWEEN 1 AND 5)` | The database refuses bad data even if the app has a bug |
| `UNIQUE(user_id, store_id)` | One user, one rating per store; rating again = update |
| Average is calculated with `AVG()`, never stored | It cannot become out of date |
| Foreign keys + `ON DELETE CASCADE` on ratings | Deleting a user or store cleans up its ratings |
| `owner_id ... ON DELETE SET NULL` | Deleting an owner does not delete the store |
| Indexes on `ratings.store_id`, `stores.owner_id` | Faster joins and averages |

---

## 4. Relationships between tables

```
users 1 ------< stores        one owner can own MANY stores         (stores.owner_id)
users 1 ------< ratings       one user gives MANY ratings           (ratings.user_id)
stores 1 -----< ratings       one store receives MANY ratings       (ratings.store_id)

users >------< stores         many-to-many THROUGH the ratings table
```

`ratings` is called a **join table** (also a "junction table"). It connects users and stores and carries extra data (the stars).

---

## 5. Authentication with JWT, in simple terms

**Analogy:** a cinema wristband. You show your ID once at the counter (login). They give you a wristband (the token). After that you only show the wristband, not your ID, at every screen.

```
LOGIN
 1. User sends email + password
 2. Server finds the user, compares password with the stored hash (bcrypt.compare)
 3. If correct, server creates a token:  sign({ id, role }, SECRET, expires in 1 day)
 4. Browser saves the token (localStorage)

EVERY LATER REQUEST
 5. Browser sends:  Authorization: Bearer <token>
 6. Server verifies the signature with the SECRET   (jwt.verify)
 7. Valid  -> req.user = { id, role }, request continues
    Invalid/expired -> 401 "please log in"
```

Facts to remember:

- A JWT has 3 parts: **header.payload.signature**. The payload is readable by anyone (it is only Base64), so never put a password in it. The **signature** proves nobody changed it.
- bcrypt is a one-way hash. You cannot get the password back, you can only compare.
- `401` means "I do not know who you are". `403` means "I know you, but you may not do this".
- The frontend also keeps the user's role, but only to decide which menu to show. **Real security is on the server.**

---

## 6. Role-based access

Two small middleware functions in `backend/src/middleware/auth.js`:

```js
router.get('/admin/dashboard', authenticate, authorize('ADMIN'), handler);
//                              who are you?   are you allowed?
```

| Feature | Admin | Normal User | Store Owner |
|---|:-:|:-:|:-:|
| Sign up | (created by admin) | yes | (created by admin) |
| Log in / log out | yes | yes | yes |
| Change password | yes | yes | yes |
| Dashboard with totals | yes | | |
| Add users, admins, owners | yes | | |
| Add stores | yes | | |
| List/filter/sort users and stores | yes | | |
| View user details (owner shows rating) | yes | | |
| See store list + search | | yes | |
| Submit / modify a rating | | yes | |
| See who rated my store + average | | | yes |

Frontend: `ProtectedRoute` hides pages from the wrong role. Backend: `authorize` blocks the API. You need both, because anyone can call your API without the website.

---

## 7. React pages

| Route | Page file | Who |
|---|---|---|
| `/login` | `pages/Login.jsx` | everyone |
| `/signup` | `pages/Signup.jsx` | new normal users |
| `/change-password` | `pages/ChangePassword.jsx` | any logged-in role |
| `/admin` | `pages/admin/Dashboard.jsx` | admin |
| `/admin/users` | `pages/admin/Users.jsx` | admin (list + filters + sort) |
| `/admin/users/new` | `pages/admin/AddUser.jsx` | admin |
| `/admin/users/:id` | `pages/admin/UserDetails.jsx` | admin |
| `/admin/stores` | `pages/admin/Stores.jsx` | admin |
| `/admin/stores/new` | `pages/admin/AddStore.jsx` | admin |
| `/stores` | `pages/user/StoreList.jsx` | normal user |
| `/owner` | `pages/owner/OwnerDashboard.jsx` | store owner |

Shared pieces: `Navbar`, `Layout`, `ProtectedRoute`, `FormField`, `SortableTable`, `StarRating`, `Alert`.

---

## 8. API list (Express)

All paths start with `/api`.

| Method | Path | Role | What it does |
|---|---|---|---|
| POST | `/auth/signup` | public | Create a normal user |
| POST | `/auth/login` | public | Returns `{ token, user }` |
| GET | `/auth/me` | any | Current user |
| PATCH | `/auth/password` | any | Change own password |
| GET | `/admin/dashboard` | admin | Total users, stores, ratings |
| POST | `/admin/users` | admin | Create user/admin/owner |
| POST | `/admin/stores` | admin | Create store (+ optional owner) |
| GET | `/admin/users?name&email&address&role&sortBy&order` | admin | Filter + sort users |
| GET | `/admin/users/:id` | admin | One user (owner includes rating) |
| GET | `/admin/stores?name&email&address&sortBy&order` | admin | Filter + sort stores |
| GET | `/stores?search&sortBy&order` | user | Stores + overall + my rating |
| POST | `/stores/:id/rating` | user | Submit or modify rating |
| GET | `/owner/dashboard?sortBy&order` | owner | My stores' averages + raters |

Status codes used: 200 OK, 201 created, 400 validation error, 401 not logged in, 403 wrong role, 404 not found, 409 duplicate email.

---

## 9. Module-by-module guide

### M1: Setup + database
- **Objective:** project runs, connects to PostgreSQL, tables exist.
- **Files:** `backend/package.json`, `.env`, `src/config/db.js`, `src/db/schema.sql`, `src/db/init.js`, `src/db/seed.js`.
- **Logic flow:** `.env` -> `db.js` makes a connection pool -> `init.js` runs `schema.sql` -> `seed.js` inserts sample rows.
- **Steps:** `npm init`, install `express pg bcryptjs jsonwebtoken cors dotenv`; write schema; run `npm run db:init`.
- **Common mistakes:**
  - Wrong `DB_PASS` in `.env` (error: `password authentication failed`).
  - Committing `.env` to GitHub. Keep it in `.gitignore`.
  - Forgetting that `db:init` and `db:seed` must run before login works.

### M2: Authentication (signup, login)
- **Objective:** normal users sign up; every role logs in through one endpoint.
- **Files:** `controllers/auth.controller.js`, `utils/validators.js`, `routes/index.js`.
- **Logic flow:** validate input -> hash password (signup) or compare hash (login) -> sign JWT -> send token + user (without password).
- **Steps:** write `signup` (force `role = 'USER'`), write `login`, return the same error for wrong email and wrong password.
- **Common mistakes:**
  - Letting the signup form choose the role (anyone could become admin!).
  - Saving the plain password.
  - Returning the password hash in the response.
  - Saying "email not found" (tells attackers which emails exist).

### M3: Role-based access
- **Objective:** each role can only call its own APIs.
- **Files:** `middleware/auth.js`.
- **Logic flow:** `authenticate` reads the Bearer token and sets `req.user` -> `authorize('ADMIN')` compares `req.user.role`.
- **Steps:** write both functions; add them to every private route.
- **Common mistakes:** protecting only the React pages and not the API; using `authorize` without `authenticate` before it; returning 401 when 403 is correct.

### M4: Admin APIs
- **Objective:** dashboard counts, create users/stores, filter and sort lists, user details.
- **Files:** `controllers/admin.controller.js`, `utils/query.js`.
- **Logic flow (lists):** read filters from the query string -> build `WHERE` with `$1, $2...` placeholders -> pick `ORDER BY` from a whitelist -> run one SQL query.
- **Steps:** dashboard first (easiest), then create user, create store, lists, details.
- **Common mistakes:**
  - Putting `req.query.sortBy` directly into SQL (SQL injection). Always use the whitelist.
  - Building SQL by joining strings with user input. Always use `$1` parameters.
  - Forgetting `GROUP BY s.id` when using `AVG`.
  - Letting a store's `ownerId` point to a non-owner user.

### M5: Normal user APIs (store list + rating)
- **Objective:** see every store with overall rating and my rating, search, and submit/modify a rating.
- **Files:** `controllers/user.controller.js`.
- **Logic flow:** see section 11 (rating logic).
- **Common mistakes:** inserting a second row instead of updating; not checking 1 to 5 on the server; forgetting `LEFT JOIN`, which hides stores with zero ratings.

### M6: Store owner API
- **Objective:** an owner sees only their stores' average and the users who rated them.
- **Files:** `controllers/owner.controller.js`.
- **Logic flow:** filter by `WHERE s.owner_id = req.user.id` (the id comes from the token, never from the URL).
- **Common mistakes:** taking the owner id from the request body or URL, so one owner could read another owner's data.

### M7: Change password
- **Objective:** any logged-in user changes their own password.
- **Files:** `changePassword` in `auth.controller.js`, `pages/ChangePassword.jsx`.
- **Logic flow:** check current password -> validate the new one with the same rules -> hash -> `UPDATE`.
- **Common mistakes:** skipping the "current password" check; not re-validating the new password rules.

### M8: React foundation
- **Objective:** one place for API calls, login state and route protection.
- **Files:** `api/axios.js`, `context/AuthContext.jsx`, `components/ProtectedRoute.jsx`, `App.jsx`, `main.jsx`.
- **Logic flow:** login -> save token + user in `localStorage` and context -> axios adds the token to every request -> `ProtectedRoute` checks role -> a 401 clears storage and returns to login.
- **Common mistakes:** forgetting `<BrowserRouter>` or `<AuthProvider>` in `main.jsx`; wrong `CLIENT_URL` in backend `.env` (CORS error); losing login on refresh because state was not read from `localStorage`.

### M9: Shared UI components
- **Objective:** write the table, stars and form field once, reuse everywhere.
- **Files:** `components/SortableTable.jsx`, `StarRating.jsx`, `FormField.jsx`, `Navbar.jsx`, `hooks/useSort.js`, `hooks/useDebounce.js`.
- **Logic flow (sorting):** click header -> `useSort` flips asc/desc -> `useEffect` sees the change -> axios calls the API with `sortBy` and `order` -> table shows the new rows.
- **Common mistakes:** forgetting `e.preventDefault()` on forms; calling the API on every keystroke (that is why `useDebounce` exists); missing `key` on list items.

### M10: Role pages
- **Objective:** screens for each role using the shared pieces.
- **Files:** everything under `pages/`.
- **Logic flow (any list page):** state for filters -> `useEffect` fetches -> `SortableTable` shows rows.
- **Common mistakes:** missing dependency array in `useEffect` (infinite requests); not showing server error messages; not showing "No data" when a list is empty.

### M11: Polish and delivery
- **Objective:** a reviewer can run it in 5 minutes.
- **Files:** `README.md`, `.env.example` files, seed script.
- **Steps:** clean Git history, meaningful commit messages, screenshots in README, put admin credentials in README, optional deploy (Render/Railway for backend + database, Vercel/Netlify for frontend).
- **Common mistakes:** no admin account for the reviewer; pushing `node_modules` or `.env`; README without setup steps.

---

## 10. Validations

| Field | Rule | Regex / check |
|---|---|---|
| Name | 20 to 60 characters | `trim().length` between 20 and 60 |
| Email | standard email format | `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/` |
| Password | 8 to 16 chars, 1 uppercase, 1 special | `/^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/` |
| Address | up to 400 characters | `length <= 400` |

Reading the password regex:

- `(?=.*[A-Z])` there must be an uppercase letter somewhere ("look ahead")
- `(?=.*[^A-Za-z0-9])` there must be a character that is not a letter or digit (special)
- `.{8,16}` the whole text is 8 to 16 characters

Examples: `Admin@123` valid, `admin@123` invalid (no uppercase), `Admin1234` invalid (no special), `Ab@1` invalid (too short).

**Validate twice.** The browser check (`frontend/src/utils/validators.js`) gives instant feedback. The server check (`backend/src/utils/validators.js`) is the real protection, because anyone can skip your React form and call the API directly. Keep both files in sync.

Notes about my choices: address is optional (the task only gives a maximum); the store name uses 1 to 100 characters because the 20 to 60 rule is stated for user names.

---

## 11. Rating submission and update logic

```
User clicks 4 stars and presses Submit/Modify
  |
  v
POST /api/stores/7/rating  { rating: 4 }
  |
  1. Is rating a whole number 1..5?        no -> 400
  2. Does store 7 exist?                   no -> 404
  3. INSERT (user_id, store_id, rating)
        ON CONFLICT (user_id, store_id)    <- user already rated this store?
        DO UPDATE SET rating = 4, updated_at = now()
  4. Recalculate AVG for that store and answer { myRating, overallRating }
  |
  v
React reloads the list: overall rating and "your rating" are fresh
```

The key SQL (from `user.controller.js`):

```sql
INSERT INTO ratings (user_id, store_id, rating)
VALUES ($1, $2, $3)
ON CONFLICT (user_id, store_id)
DO UPDATE SET rating = EXCLUDED.rating, updated_at = now();
```

- `user_id` comes from the **token** (`req.user.id`), not from the request body, so nobody can rate as someone else.
- First rating returns `201 Rating submitted`, a later one returns `200 Rating updated`.

---

## 12. Dashboard count queries

Admin dashboard, three counts in one trip to the database:

```sql
SELECT
  (SELECT COUNT(*) FROM users)::int   AS total_users,
  (SELECT COUNT(*) FROM stores)::int  AS total_stores,
  (SELECT COUNT(*) FROM ratings)::int AS total_ratings;
```

`::int` converts the count, because PostgreSQL returns `COUNT` as a big number that JavaScript receives as text.

Store average rating (used by admin store list and owner dashboard):

```sql
SELECT s.id, s.name,
       ROUND(AVG(r.rating), 1)::float AS average_rating,
       COUNT(r.id)::int               AS rating_count
FROM stores s
LEFT JOIN ratings r ON r.store_id = s.id    -- LEFT JOIN keeps stores with 0 ratings
WHERE s.owner_id = $1
GROUP BY s.id;
```

A store with no ratings gets `NULL`, and the UI shows "No ratings yet" instead of a fake 0.

---

## 13. How to test every feature manually

Use the browser, with the seed data. Tick each box.

**Signup and login**
- [ ] `/signup` with name "Ravi" shows "Name must be 20 to 60 characters"
- [ ] Password `abcdefgh` shows the password rule error; `Abcdef@1` passes
- [ ] Email `abc` shows an email error
- [ ] Valid signup goes to the login page; log in works and lands on `/stores`
- [ ] Sign up again with the same email shows "This email already exists"
- [ ] Wrong password shows "Invalid email or password"

**Role protection**
- [ ] Logged in as normal user, type `/admin` in the address bar: you are sent back to `/stores`
- [ ] Log out, type `/stores`: you are sent to `/login`
- [ ] With the token of a normal user, `GET /api/admin/dashboard` returns 403 (smoke test covers this)

**Admin** (admin@storerating.com)
- [ ] Dashboard shows 6 users, 3 stores, 5 ratings (on a fresh seed)
- [ ] Add User: create a Store Owner, then an Admin; both appear in Users
- [ ] Add Store: pick the new owner in the dropdown; store appears in Stores
- [ ] Users page: type a name in the filter; list narrows; pick role Store owner
- [ ] Click the Name, Email, Role headers: arrows flip between up and down
- [ ] Click a store owner's name: details show a Rating
- [ ] Stores page: rating column sorts high to low

**Normal user** (user1@storerating.com)
- [ ] Stores list shows overall rating and "Your rating"
- [ ] Search "coffee" and search "Pashan" (an address) both work
- [ ] Choose 3 stars, press Submit: green message, overall rating changes
- [ ] Change to 5 stars, press Modify: message says "Rating updated"; the number of ratings does not grow
- [ ] Change Password: wrong current password fails; weak new password fails; correct works; log out and log in with the new one

**Store owner** (owner1@storerating.com)
- [ ] Sees only their own stores' averages (Pune Coffee House and Fresh Mart Grocery)
- [ ] Table lists users who rated; sort by Rating
- [ ] After a normal user rates the store, refresh the owner page: the average updates
- [ ] Cannot open `/admin` or `/stores`

---

## 14. Flowcharts

### Login and redirect

```
[Login form]
     |
 email+password
     v
POST /auth/login ---- wrong ----> show "Invalid email or password"
     | correct
     v
save token + user in localStorage and AuthContext
     |
     +-- role ADMIN -----------> /admin
     +-- role USER ------------> /stores
     +-- role STORE_OWNER -----> /owner
```

### Protecting an API route

```
request ---> authenticate ---- no/bad token ---> 401
                 | ok
                 v
             authorize(role) -- wrong role ----> 403
                 | ok
                 v
              controller ---> database ---> JSON response
```

### Sort + filter on a table

```
type in filter  --(wait 350 ms, useDebounce)-->  filters state changes
click a header  --------(useSort)------------>  sortBy/order change
                                   |
                         useEffect runs
                                   v
          GET /admin/users?name=ra&role=STORE_OWNER&sortBy=email&order=desc
                                   v
                           setUsers(response) -> table re-renders
```

---

## 15. Practice: fill in the blanks

Try these before reading the real code. Answers are in the files named.

**1. authorize middleware** (`middleware/auth.js`)
```js
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.______(req.user.role)) {     // which array method checks "contains"?
      return res.status(____).json({ message: 'No permission' });   // 401 or 403?
    }
    next();
  };
}
```

**2. rating upsert** (`controllers/user.controller.js`)
```sql
INSERT INTO ratings (user_id, store_id, rating) VALUES ($1, $2, $3)
ON ________ (user_id, store_id)
DO ________ SET rating = EXCLUDED.rating, updated_at = now();
```

**3. average with stores that have no ratings**
```sql
SELECT s.name, ROUND(____(r.rating), 1) FROM stores s
____ JOIN ratings r ON r.store_id = s.id GROUP BY s.id;
```

**4. React: protect a route**
```jsx
if (!user) return <Navigate to="/______" />;
if (roles && !roles.includes(user.______)) return <Navigate to="/" />;
```

Answers: 1) `includes`, `403`  2) `CONFLICT`, `UPDATE`  3) `AVG`, `LEFT`  4) `login`, `role`

---

## 16. Interview questions and answers

**Project overview**

1. *Describe the project in 30 seconds.*
   A role-based store rating platform. One login serves admins, store owners and normal users. Backend is Express with PostgreSQL, authentication uses JWT and bcrypt, frontend is React. Users give 1 to 5 stars, the admin manages users and stores, owners see who rated their store.

2. *Why Express/PostgreSQL?*
   The data is relational (users, stores, ratings with foreign keys), and I needed constraints and aggregate queries like `AVG` and `COUNT`. Express is minimal and lets me show I understand middleware and routing.

**Authentication and security**

3. *How does JWT login work?*
   The server verifies the password with bcrypt, then signs a token containing the user id and role. The client sends it in the `Authorization` header and the server verifies the signature on each request.

4. *Why hash passwords? Why bcrypt?*
   So a database leak does not expose passwords. bcrypt is slow on purpose and adds a salt, which makes brute-force attacks expensive.

5. *Where do you store the token? Any downside?*
   In `localStorage`. It is simple, but JavaScript can read it, so an XSS bug could steal it. Httponly cookies are safer but need CSRF protection. For this task I chose the simpler option and kept the token short-lived (1 day).

6. *401 vs 403?*
   401: not authenticated (no or invalid token). 403: authenticated but not allowed.

7. *How do you prevent SQL injection?*
   Parameterized queries (`$1, $2`) for values, and a whitelist map for sortable column names, because column names cannot be parameters.

8. *Why do the frontend and backend both validate?*
   Frontend for fast feedback, backend because the API can be called without my UI.

9. *Can a normal user become admin by editing localStorage?*
   They can change what the UI shows, but every API checks the role inside the signed token. Changing the payload breaks the signature, so the server rejects it.

**Database**

10. *How do you make sure a user rates a store only once?*
    `UNIQUE (user_id, store_id)` in the database, plus `INSERT ... ON CONFLICT DO UPDATE` in the query.

11. *Why not store the average rating in the stores table?*
    It could get out of sync. Computing with `AVG()` is always correct and fast enough with an index on `ratings.store_id`. At very large scale I would cache or denormalize it.

12. *Why `LEFT JOIN` for the store list?*
    So stores with no ratings still appear. An `INNER JOIN` would hide them.

13. *What are the table relationships?*
    One-to-many: owner to stores, user to ratings, store to ratings. Users and stores are many-to-many through `ratings`.

14. *Why a `CHECK` constraint when the app already validates?*
    Defense in depth. The database stays correct even if a bug or another service writes bad data.

**Express**

15. *What is middleware?*
    A function `(req, res, next)` that runs before the handler. Mine are `authenticate`, `authorize`, the JSON parser, CORS and the error handler.

16. *How do you handle errors?*
    Async handlers are wrapped so rejected promises go to one central error handler. It maps a Postgres duplicate-key error (code 23505) to HTTP 409 and hides internal details from clients.

17. *How is sorting and filtering implemented?*
    The table sends `sortBy` and `order` plus filters as query parameters. The server builds a parameterized `WHERE` and picks `ORDER BY` from a whitelist.

**React**

18. *How do you protect routes?*
    A `ProtectedRoute` component reads the user from `AuthContext`. If there is no user it redirects to login; if the role is not allowed it redirects to that role's home.

19. *Why `useDebounce` in the filter inputs?*
    It waits until the user stops typing, so I send one request instead of one per keystroke.

20. *Why `useContext` for auth?*
    Many components (navbar, routes, pages) need the logged-in user, and context avoids passing props through every level.

**Improvement questions**

21. *What would you improve with more time?*
    Pagination, refresh tokens or httpOnly cookies, rate limiting on login, automated tests with Jest and Supertest, Docker, a CI pipeline, and database migrations instead of one `schema.sql`.

22. *How would you deploy it?*
    Database and API on Render or Railway (environment variables for secrets), the built React app on Vercel or Netlify with `VITE_API_URL` pointing to the API, and `CLIENT_URL` set for CORS.

---

## 17. Troubleshooting

| Problem | Fix |
|---|---|
| `password authentication failed for user "postgres"` | Wrong `DB_PASS` in `backend/.env` |
| `database "store_rating" does not exist` | Create it: `psql -U postgres -c "CREATE DATABASE store_rating;"` |
| `relation "users" does not exist` | Run `npm run db:init` |
| Cannot log in as admin | Run `npm run db:seed` |
| Browser says CORS error | `CLIENT_URL` in backend `.env` must match the frontend address (`http://localhost:5173`); restart the backend |
| Page says "Cannot reach the server" | Backend is not running, or `VITE_API_URL` is wrong |
| `JWT_SECRET is missing` | Create `backend/.env` from `.env.example` |
| Port 5000 is busy (Mac) | Change `PORT` in backend `.env` and `VITE_API_URL` |

---

## 18. What to say in your application

> "I built a role-based store rating platform with Express, PostgreSQL and React. Single login with JWT, role middleware for Admin, Store Owner and Normal User, validated forms on both sides, sortable and filterable tables, and a rating flow that updates instead of duplicating. My earlier backend experience is Spring Boot, so I picked up Express and PostgreSQL for this challenge. Code, setup steps and demo credentials are in the README."
