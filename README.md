# Ledgerly — Personal Finance & Expense Tracking

A React/Vite finance dashboard backed by an Express REST API and the existing MySQL `personal_finance_db` database.

## Requirements

- Node.js 18 or newer and npm
- MySQL 8.0 with the existing six application tables
- A MySQL account with access to `personal_finance_db`

The application does not create, drop, rename, or migrate database tables. The backend was implemented against the live column definitions, composite foreign keys, unique indexes, enums, and CHECK constraints. Registration creates the user and that user's starter categories inside one transaction.

## Configure

1. Copy `.env.example` to `.env` in the project root.
2. Set `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD` for your MySQL server. Keep `DB_NAME=personal_finance_db`.
3. Set `JWT_SECRET` to a cryptographically random value of at least 32 characters. Keep `.env` private; it is ignored by Git.
4. Leave `FRONTEND_URL=http://localhost:5173` for local development.

The MySQL account needs SELECT, INSERT, UPDATE, and DELETE access to the existing tables. The application does not require schema modification privileges.

## Run locally

Open two terminals from the project root:

```powershell
npm --prefix backend install
npm --prefix backend start
```

The backend verifies the MySQL connection at startup and listens on `http://localhost:4000`.

```powershell
npm --prefix frontend install
npm --prefix frontend run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to the backend. Create an account; starter income and expense categories are created automatically.

## Production notes

- Serve the Vite build over HTTPS and set `NODE_ENV=production`.
- Set `FRONTEND_URL` to the exact HTTPS origin hosting the frontend.
- Keep the API behind HTTPS. The seven-day JWT session is stored in an HttpOnly, SameSite=Strict cookie and is marked Secure in production.
- Use a unique, high-entropy JWT secret and a least-privilege MySQL account.
- Build the frontend with `npm --prefix frontend run build`; deploy the generated `frontend/dist` as static files and run the backend separately.

## Application features

- Registration, login, persistent cookie sessions, logout, and profile preferences.
- User-scoped income, expense, category, budget, dashboard, and report APIs.
- Income and expense CRUD with date filters, category validation, and payment methods.
- Monthly and category budgets with spending progress and threshold warnings.
- Database-backed dashboard charts, monthly reports, category analytics, and CSV export.

### API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me`
- `GET|POST /api/income`, `PUT|DELETE /api/income/:id`
- `GET|POST /api/expenses`, `PUT|DELETE /api/expenses/:id`
- `GET|POST /api/categories`, `PUT|DELETE /api/categories/:id`
- `GET|POST /api/budgets`, `PUT|DELETE /api/budgets/:id`
- `GET /api/dashboard`, `GET /api/reports?from=YYYY-MM-DD&to=YYYY-MM-DD`

