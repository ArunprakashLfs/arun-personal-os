# Personal OS — Backend Connection & API Guide

This document explains how the backend is wired (Next.js + Prisma + Supabase Postgres) and how to connect any client — a mobile app, a script, or another backend — to it.

## 1. Architecture

```
Browser ──(session cookie)──> Next.js app ──(Prisma)──> Postgres (Supabase) / SQLite (local)
Mobile / scripts ──(Bearer API token)──> /api/mobile/*
```

- **Web dashboard** authenticates with an email + password login that sets a signed, httpOnly session cookie.
- **Backend/mobile clients** authenticate with a per-user **API token** sent as a bearer header. Every user's token is shown in the **Mobile API Access** panel on their dashboard and can be rotated there at any time.

## 2. Connecting the database

Two Prisma schemas exist:

| Schema | Provider | Used for |
|---|---|---|
| `prisma/schema.prisma` | SQLite | local development |
| `prisma/schema.postgres.prisma` | Postgres | Supabase (production) |

### Supabase connection string

From Supabase: **Settings → Database → Connection string**. It looks like:

```txt
postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
```

**Important:** special characters in the password must be URL-encoded, or authentication fails:

| Character | Encoded |
|---|---|
| `@` | `%40` |
| `#` | `%23` |
| `:` | `%3A` |
| `/` | `%2F` |

Example: password `Arun@787123` becomes `Arun%40787123` in the URL.

If your network cannot reach `db.[PROJECT-REF].supabase.co` (it is IPv6-only on some networks), use the **Session Pooler** URL from the same Supabase page instead:

```txt
postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres
```

### Point the app at Supabase

In `.env` (never commit this file):

```txt
DATABASE_URL="postgresql://postgres:[ENCODED-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"
AUTH_SECRET="<long random string>"
```

Then create/update the tables and the Prisma client:

```bash
npm run db:generate:prod   # generate Prisma client for Postgres
npm run db:push:prod       # create/update tables on Supabase (additive)
npm run dev                # or: npm run build && npm start
```

To switch back to local SQLite: set `DATABASE_URL="file:./dev.db"` and run `npm run db:generate && npm run db:push`.

### On Vercel

Set the same two environment variables (`DATABASE_URL`, `AUTH_SECRET`) in the Vercel project settings. `vercel.json` already runs `npm run vercel-build`, which generates the Postgres client and builds the app. See `DEPLOYMENT.md`.

## 3. API authentication

Every request to `/api/mobile/*` must carry the user's API token:

```txt
Authorization: Bearer <apiToken>
```

- Find the token in the dashboard's **Mobile API Access** panel.
- **Rotate token** invalidates the old token immediately.
- Requests without a valid token get `401 {"error":"unauthorized: ..."}`.
- All data is scoped to the token's owner — one user can never read or write another user's rows.

## 4. Endpoints

Base URL: `http://localhost:3000` locally, or `https://your-domain.com` in production.

### GET /api/health

No auth. Returns `{ "ok": true, "database": "connected" }` when the DB is reachable.

### GET /api/mobile/overview

Current month summary.

```json
{
  "month": "2026-07",
  "profile": { "monthlyIncome": 45000, "targetIncome": 90000 },
  "bankAccounts": [ { "name": "Main Savings", "balance": 25000 } ],
  "incomeEntries": [],
  "expenseEntries": [],
  "summary": {
    "totalBankBalance": 25000,
    "monthIncome": 0,
    "monthExpenses": 0,
    "totalEmi": 20000,
    "remainingAfterExpenses": 25000
  }
}
```

### GET /api/mobile/loans

All loans with their month-by-month payment schedule and progress.

```json
{
  "loans": [
    {
      "id": 1,
      "lender": "Test Bank",
      "emi": 5000,
      "monthsLeft": 6,
      "balance": 30000,
      "priority": 1,
      "startMonth": "2026-10",
      "status": "Active",
      "paidMonths": 0,
      "totalMonths": 6,
      "payments": [
        { "monthNumber": 1, "label": "Oct 2026", "amount": 5000, "dueDate": "2026-10-05T00:00:00.000Z", "paid": false }
      ]
    }
  ]
}
```

### POST /api/mobile/loans

Create a loan. The EMI payment schedule is generated automatically, starting at `startMonth`.

| Field | Type | Required | Notes |
|---|---|---|---|
| `lender` | string | yes | lender name |
| `emi` | number | yes | monthly EMI, positive |
| `monthsLeft` | number | yes | 1–480 |
| `startMonth` | string | no | **`YYYY-MM`** (e.g. `"2026-10"`). Defaults to the current month. The first EMI is due on the 5th of this month; invalid formats get `400`. |
| `priority` | number | no | 1 (highest) – 9, default 3 |

```bash
curl -X POST https://your-domain.com/api/mobile/loans \
  -H "Authorization: Bearer <apiToken>" \
  -H "Content-Type: application/json" \
  -d '{"lender":"HDFC Car Loan","emi":9000,"monthsLeft":24,"startMonth":"2026-08","priority":2}'
```

Returns `201` with the created loan, including its `startMonth`.

### POST /api/mobile/expenses

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | |
| `amount` | number | yes | positive |
| `category` | string | no | default `"Other"` |
| `paymentMode` | string | no | default `"UPI"` |
| `notes` | string | no | |
| `spentAt` | ISO date | no | default now |

### POST /api/mobile/income

| Field | Type | Required | Notes |
|---|---|---|---|
| `amount` | number | yes | positive |
| `source` | string | no | default `"Salary"`; a salary source also updates the profile's monthly income |
| `month` | string | no | `YYYY-MM`, default current month |
| `notes` | string | no | |
| `receivedAt` | ISO date | no | default now |

### POST /api/mobile/bank-accounts

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | |
| `balance` | number | yes | |
| `type` | string | no | default `"Savings"` |
| `isPrimary` | boolean | no | default `false` |

## 5. Client examples

### JavaScript / React Native (fetch)

```js
const BASE_URL = "https://your-domain.com";
const API_TOKEN = "<apiToken from the dashboard>";

async function api(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Authorization": `Bearer ${API_TOKEN}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
  return res.json();
}

// Read this month's summary
const { summary } = await api("/api/mobile/overview");

// Add a loan starting in August 2026
await api("/api/mobile/loans", {
  method: "POST",
  body: JSON.stringify({ lender: "HDFC Car Loan", emi: 9000, monthsLeft: 24, startMonth: "2026-08" }),
});

// Log an expense
await api("/api/mobile/expenses", {
  method: "POST",
  body: JSON.stringify({ title: "Groceries", amount: 450, category: "Food" }),
});
```

### Error responses

| Status | Meaning |
|---|---|
| `400` | validation failed — the `error` field says which field |
| `401` | missing/invalid/rotated API token |
| `500` | server or database error (check `/api/health`) |

## 6. Security notes

- Keep `.env` out of git; `.env.example` must only ever contain placeholders.
- Rotate your Supabase database password if it was ever committed or shared.
- `AUTH_SECRET` signs session cookies — changing it logs everyone out (no data loss).
- Treat the per-user API token like a password; rotate it from the dashboard if leaked.
