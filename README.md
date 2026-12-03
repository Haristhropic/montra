# Montra — Personal Finance Management

> *Take control of your money. Understand where it goes.*

Full-stack implementation of **Montra** based on [PRD.md](./PRD.md), combining a React Native + Expo mobile application with an offline-first SQLite/sync engine and an **Express + Prisma + SQLite** modular monolith backend.

## Repository Structure

```text
C:\montra
├── PRD.md                            # Product Requirements Document (v1.0)
├── index.html / styles.css / app.js  # Interactive HTML/CSS prototype
├── backend/                          # Express + Prisma + SQLite REST API
│   ├── prisma/schema.prisma          # SQLite database schema (dev.db)
│   └── src/
│       ├── server.ts                 # Express app & route registration
│       ├── lib/prisma.ts             # PrismaClient singleton
│       ├── middleware/auth.ts        # JWT Bearer auth middleware
│       └── routes/
│           ├── auth.ts               # Email + Google auth, JWT, profile, delete
│           ├── wallets.ts            # Cash, Bank, E-wallet + ledger balance calculation
│           ├── transactions.ts       # Income, Expense, atomic Transfer, idempotency, soft-delete
│           ├── budgets.ts            # Overall & category budgets + 80%/100% warnings
│           ├── goals.ts              # Saving goals + contribution/withdrawal allocation model
│           ├── analytics.ts          # Net cash flow, savings rate, expense breakdown
│           └── sync.ts               # Offline-first outbox push & snapshot pull
└── mobile/                           # React Native + Expo + TypeScript + Expo Router
    ├── app/                          # Expo Router screens (Auth + 5 bottom tabs + Add Transaction modal)
    └── src/
        ├── theme/                    # Light & Dark design tokens (PRD Section 10)
        ├── api/                      # Typed REST client for Express backend
        ├── storage/                  # Expo SQLite local persistence & SecureStore tokens
        └── store/                    # Zustand offline-first state & sync engine
```

## Quick Start

### 1. Start the Express + SQLite Backend API

```powershell
cd C:\montra\backend
npx prisma db push
npm run dev
```

No Docker or external database server required—SQLite stores data locally in `backend/prisma/dev.db`.
The API runs on `http://localhost:3001/api/v1` (health check: `GET /api/v1/health`).

### 2. Start the Expo Mobile App

```powershell
cd C:\montra\mobile
npm run start:lan
# or if your router/firewall blocks LAN:
npm run start:tunnel
```
