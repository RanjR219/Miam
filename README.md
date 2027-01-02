# Miam 🍲

**A mobile-first recipe and meal planner for a shared household kitchen.**
Save recipes, remember what you've cooked, cook from what's in the pantry,
and turn a weekly plan into a shopping list.

> **Status:** in active development. Foundations (Phase 0) are almost complete;

## What it will do

| Feature                | Description                                                              |
| ---------------------- | ------------------------------------------------------------------------ |
| **Recipe library**     | Paste or type a recipe;                                                  |
| **Cook log & staples** | "I cooked this", plus a staples list computed from what we actually cook |
| **Accounts & sharing** | Sign up, invite a partner by link, share one kitchen                     |
| **What can I cook?**   | Enter the pantry; recipes ranked by the share of ingredients on hand     |
| **Plan & shop**        | Weekly planner; shopping list = plan minus pantry, with units combined   |
| **Nutrition**          | Calories and macros per recipe and per week                              |
| **Add-ons**            | Import from links or with AI, offline-ready PWA                          |

The app must work fully without AI; AI import is an optional add-on.

## Tech stack

| Layer     | Technology                                                                    |
| --------- | ----------------------------------------------------------------------------- |
| Frontend  | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, react-i18next       |
| Backend   | Node.js 26, TypeScript, Fastify                                               |
| Database  | PostgreSQL 18 (Docker), Drizzle ORM with SQL migrations                       |
| Contracts | TypeBox schemas in a shared package: one source of truth for API and UI types |
| Testing   | Vitest, React Testing Library, a real Postgres test database                  |
| Tooling   | pnpm workspaces (monorepo), ESLint, Prettier, GitHub Actions CI               |

## Project structure

```
miam/
  api/              Fastify API: routes, plugins, Drizzle schema, migrations, tests
  web/              React app: screens, TanStack Query, i18n strings, tests
  packages/shared/  TypeBox schemas and types used by both api and web
  docs/             Architecture decision records
```

## Running it locally

Requirements: Node 26, pnpm, Docker.

```bash
cp .env.example .env          # then fill in the values
docker compose up -d          # start Postgres
pnpm install
pnpm --filter @miam/api db:migrate
pnpm --filter @miam/api dev   # API on http://127.0.0.1:3000
pnpm --filter @miam/web dev   # web app on http://localhost:5173
```

Checks:

```bash
pnpm test        # API and web tests
pnpm typecheck
pnpm lint
```

![Build and test](https://github.com/RanjR219/Miam/actions/workflows/ci.yml/badge.svg)
