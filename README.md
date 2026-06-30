# Arun Personal Operating System

A database-backed personal finance and career tracker built with Next.js, TypeScript, Tailwind CSS, Recharts, Prisma, and SQLite.

## Features

- KPI dashboard for income, EMI load, monthly gap, and total debt
- Loan tracker with add-loan form persisted to SQLite
- Debt balance and payoff projection charts
- Daily execution checklist with server-action updates
- Skill score tracker and six-month career roadmap
- Job application pipeline with editable statuses

## Database

The app uses Prisma Client with a local SQLite database at `prisma/dev.db`.

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

Use `npm run db:reset` to recreate the tables and seed the starting tracker data.

## Run Locally

```bash
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.
