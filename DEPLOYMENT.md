# Deploy Personal OS

## Recommended Production Setup

- Web/backend: Vercel
- Database: Supabase Postgres
- ORM: Prisma

The local app uses SQLite through `prisma/schema.prisma`.
Production uses Postgres through `prisma/schema.postgres.prisma`.

## 1. Create Supabase Database

Create a Supabase project and copy the pooled Postgres connection string.

Use it as:

```txt
DATABASE_URL=postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres?pgbouncer=true&connection_limit=1
```

## 2. Add Vercel Environment Variables

In Vercel project settings, add:

```txt
DATABASE_URL   # the Supabase Postgres URL
AUTH_SECRET    # long random string used to sign session cookies
```

Generate a strong `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never deploy without a real `AUTH_SECRET` — session cookies are signed with it.
Rotating it signs everyone out but does not lose data.

## 3. Initialize Production Tables

From your machine, after setting production `DATABASE_URL`, run:

```bash
npm run db:push:prod
```

Optional demo account with starter data:

```bash
npm run db:seed
```

Seeding creates a demo login (`demo@personalos.local` / `demo12345`). Skip it in
production unless you want a public demo account.

## 4. Deploy

Vercel will use `vercel.json`, which runs:

```bash
npm run vercel-build
```

That generates Prisma Client from `prisma/schema.postgres.prisma` and builds Next.js.

## 5. Verify Backend

After deployment, open:

```txt
https://your-domain.com/api/health
```

Expected:

```json
{
  "ok": true,
  "database": "connected"
}
```

Then open the site itself — you should land on `/login` and be able to sign up.

Mobile app endpoints (all require `Authorization: Bearer <apiToken>`; each user's
token is shown in the Mobile API Access panel on their dashboard):

```txt
GET  /api/mobile/overview
POST /api/mobile/expenses
POST /api/mobile/income
POST /api/mobile/bank-accounts
```

## Important

Do not deploy SQLite as the production database. Vercel serverless file storage is not persistent.
