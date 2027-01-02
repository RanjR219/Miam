# Miam — tech decisions

A record of what we chose, why, what else we considered, and when we'd revisit it.
This is a lightweight form of **Architecture Decision Records (ADRs)**: when a decision
changes, add a new dated entry instead of rewriting history.

_Last updated: 2027-01-02 (D26 added, changes D14)_

## Summary

| Layer          | Choice                                                                            |
| -------------- | --------------------------------------------------------------------------------- |
| Frontend       | React + TypeScript, Vite, Tailwind CSS (mobile-first)                             |
| Server state   | TanStack Query                                                                    |
| Backend        | Node 26 LTS + TypeScript, Fastify                                                 |
| Validation     | Fastify's built-in JSON Schema validation; schemas and types written with TypeBox |
| Config         | `@fastify/env` (env vars validated with JSON Schema)                              |
| Data access    | Drizzle ORM + drizzle-kit migrations                                              |
| Database       | PostgreSQL (Docker Compose locally, managed in production)                        |
| Auth           | **Deferred to Phase 3.** Then: `@node-rs/argon2` + sessions + `@fastify/cookie`   |
| Tests          | Vitest everywhere; React Testing Library; real Postgres test database for the API |
| Tooling        | pnpm workspaces, asdf, ESLint + Prettier, Git + GitHub, GitHub Actions CI         |
| Hosting        | Managed host + managed Postgres, chosen in Phase 3 with auth (not before)         |
| Adding recipes | Paste, then AI import fills a form to review; or fill it in by hand. No scraping. |
| Scope (now)    | One default kitchen; recipes, cook log, staples. Everything else later.           |
| Shared code    | `packages/shared`: TypeBox schemas and types used by both `api` and `web`         |
| UI strings     | react-i18next, English only for now (`web/src/locales/en.json`)                   |

---

## D1. Backend language: Node + TypeScript (not Python)

- **Decision:** Node (LTS) with TypeScript for the API.
- **Why:** one language across the whole repo; types can be shared between API and web;
  faster progress given strong existing JavaScript experience.
- **Alternatives:** Python + FastAPI (better ingredient-parsing and recipe-scraping
  libraries; would have meant learning a new language).
- **Trade-off accepted:** JS ingredient-parsing libraries are thinner, so we may write more
  of the Phase 1 parser ourselves.
- **Revisit if:** parsing or data work becomes much harder than expected in TS.

## D2. Node version: 26 LTS, managed with asdf

- **Decision:** pin Node 26 LTS ("Lithium", Active LTS since Oct 2026) in `.tool-versions`.
  Node 24 is in maintenance (security fixes only), so a new project starts on 26.
- **Why:** LTS (even-numbered) releases get ~3 years of fixes and are what hosts and CI run.
  Odd releases (like 25) are short-lived. Check status at nodejs.org/en/about/previous-releases. Pinning keeps laptop, CI and production identical.
- **Alternatives:** nvm, mise, Volta.

## D3. Web framework: Fastify

- **Decision:** Fastify.
- **Why:** native async/await error handling; request validation built in via JSON Schema;
  plugins with encapsulation (e.g. only kitchen routes get `request.kitchen`), which is how
  we'll enforce kitchen isolation; good TypeScript support.
- **Alternatives:** Express (older, no built-in validation, more assembly required),
  Hono (great, but aimed at edge runtimes).

## D4. Validation: Fastify JSON Schema + TypeBox (no Zod)

- **Decision:** use Fastify's built-in validation (JSON Schema, run by Ajv). Write schemas
  with **TypeBox**, which produces plain JSON Schema _and_ the matching TypeScript type.
- **Why:** Fastify already validates requests, so Zod would duplicate that job. Plain JSON
  Schema alone leaves `request.body` untyped; TypeBox fixes that with one small library and
  is Fastify's own recommendation.
- **Alternatives:** Zod + `fastify-type-provider-zod` (second validation system);
  plain JSON Schema + `json-schema-to-ts` (verbose); JSON Schema + hand-written interfaces
  (can silently drift apart).
- **Consequence:** env config uses `@fastify/env` (JSON Schema) instead of Zod. Frontend
  forms use HTML validation attributes plus the API's error responses.
- **One source of truth:** what we share between `api` and `web` is the **TypeBox schema**,
  and the TypeScript type is derived from it. The two sides need different things:
  - the API route needs a **schema**, a real object that exists while the program runs, so
    Fastify can validate input and shape responses;
  - the web app needs a **type**, which only the TypeScript checker sees.

  A plain `type` is erased when the code runs (Node strips types), so Fastify couldn't
  validate against it. Without TypeBox you would write the shape **twice**, and nothing keeps
  the two copies in sync:

  ```ts
  // Copy 1: JSON Schema for Fastify (exists at runtime). Someone renamed name → title here…
  const KitchenSchema = {
    type: 'object',
    properties: { id: { type: 'integer' }, title: { type: 'string' } },
    required: ['id', 'title'],
  };

  // Copy 2: TypeScript type for the code (checker only). …but forgot to update this.
  type Kitchen = { id: number; name: string };

  const kitchen: Kitchen = await api('/kitchen');
  kitchen.name; // ✅ TypeScript is happy — but at runtime the API sends `title`, so this is undefined
  ```

  The schema and the type are two unrelated pieces of code. TypeScript can't compare a
  JSON Schema object with a type, so the mismatch only shows up as a blank screen.

  TypeBox fixes this by making the type **come from** the schema, so there is only one copy:

  ```ts
  // packages/shared/src/kitchen.ts
  import Type, { type Static } from 'typebox';

  export const Kitchen = Type.Object({ id: Type.Integer(), name: Type.String() }); // schema: exists at runtime
  export type Kitchen = Static<typeof Kitchen>; // type: { id: number; name: string }, checker only
  ```

  ```ts
  // api: the schema validates and shapes the response
  app.get(
    '/kitchen',
    { schema: { response: { 200: Kitchen } } },
    async (request) => request.kitchen,
  );

  // web: only the type is used
  import type { Kitchen } from '@miam/shared';
  const kitchen: Kitchen = await api('/kitchen');
  ```

  Now rename `name` to `title` in the schema: `Static<typeof Kitchen>` becomes
  `{ id: number; title: string }` automatically, and TypeScript flags every `kitchen.name` in
  both `api` and `web` before the code ever runs:

  ```ts
  kitchen.name; // ❌ Property 'name' does not exist on type '{ id: number; title: string }'
  ```

## D5. Data access: Drizzle ORM + drizzle-kit

- **Decision:** Drizzle for queries; drizzle-kit to generate and run migrations.
- **Why:** tables defined in TypeScript give fully typed query results; queries read like
  SQL, so SQL skills transfer; one call = one predictable SQL statement; migrations are
  generated from schema changes, so models and database can't silently diverge; raw
  `sql` is available for complex queries (e.g. "% of ingredients on hand").
- **Alternatives:** Sequelize (JS-first, weaker types, hand-written migrations, hides SQL),
  Prisma (easy, but its own schema language and query style), raw SQL with the `postgres`
  driver (most SQL learning, but untyped results and DIY migrations).

## D6. Database: PostgreSQL

- **Decision:** Postgres 16+, run with Docker Compose locally, managed in production.
- **Why:** reliable relational database; good fit for kitchens / recipes / ingredients;
  Docker gives everyone the same version and an easy reset.

## D7. Frontend: React + TypeScript + Vite + Tailwind CSS

- **Decision:** React with TypeScript, built with Vite, styled with Tailwind.
- **Why Vite:** instant dev server and fast production builds; Create React App is
  unmaintained.
- **Why Tailwind:** mobile-first by default (unprefixed classes = phone, `md:` / `lg:` =
  bigger screens); a fixed scale for spacing, colours and type keeps the app consistent
  without a designer; no class naming and no dead CSS.
- **Trade-off accepted:** long `className` strings; less practice writing raw CSS.
- **Alternatives:** CSS Modules (more real CSS practice), plain CSS.

## D8. Server state: TanStack Query

**Server state** is data the server owns (recipes, pantry, plan). The browser only holds a
copy, which can go stale. TanStack Query manages that copy: caching, de-duplication,
refetching, retries and invalidation.

- **Decision:** use TanStack Query from the start, with all requests going through one
  small `fetch` wrapper (`web/src/api.ts`).
- **Key advantage:**

  > **A whole category of bugs disappears because data is stored by key, not in one shared
  > variable.** `['recipe', 5]` and `['recipe', 6]` are separate cache entries, so a slow
  > response for recipe 5 can never overwrite the screen for recipe 6.

- **Comparison:**

  | Situation                 | Plain fetch + useState                   | TanStack Query        |
  | ------------------------- | ---------------------------------------- | --------------------- |
  | Load data on one screen   | Fine, a bit longer                       | Shorter               |
  | Come back to a page       | Spinner again, or build a cache          | Instant from cache    |
  | Two components, same data | Duplicate requests, or Context providers | Same key, one request |
  | Update after a change     | Pass refresh callbacks around            | `invalidateQueries`   |
  | Fast switching (race)     | Bug unless you add a cancel flag         | Can't happen          |
  | Someone else changed data | Add focus/online listeners yourself      | Built in              |
  | Flaky network             | Write retry logic                        | Built in              |

- **Works with bad kitchen Wi-Fi:** when a background refetch fails, the cached data stays
  available. We show the saved list with a small warning instead of replacing everything
  with "Something went wrong". In a kitchen with bad Wi-Fi, that's the difference between
  still being able to read your recipe and not.
- **Alternatives:** plain `fetch` + `useState`/`useEffect` (considered and rejected for the
  reasons above), SWR (simpler, weaker mutations), RTK Query (needs Redux), React Router
  loaders (less complete caching).

## D9. Authentication: deferred

- **Decision:** build the app **without login first**. Add sign up / log in / invites in a
  later phase (Phase 3, "Accounts & deploy").
- **Why:** keep the early app simple and focus on the recipe features.
- **Guardrails so adding auth later stays a contained change:**
  1. **`kitchen_id` on every kitchen table from day one.** One default kitchen is seeded.
  2. **A `currentKitchen` Fastify plugin** provides the kitchen to routes. For now it
     returns the default kitchen; later it will read it from the session. Routes and
     queries don't change.
  3. **Kitchen-isolation tests are written from the start** (two kitchens in the test DB),
     so nothing can quietly depend on there being only one kitchen.
  4. **User fields such as `created_by` / `cooked_by` are nullable** until users exist.
  5. **No public deployment until auth exists.** Without login, anyone with the URL could
     read and change our data. Until then we run it locally and open it on our phones over
     home Wi-Fi.
- **Planned design (when we add it):** Argon2 password hashing via `@node-rs/argon2`
  (never hand-rolled); server-side `session` table; session id in an `HttpOnly`, `Secure`,
  `SameSite=Lax` cookie via `@fastify/cookie`; logging out deletes the session row.
  Chosen over JWT because sessions can truly be revoked and are simpler for a single app.

## D10. Tests: Vitest + React Testing Library + real Postgres

- **Decision:** Vitest as the single test runner; React Testing Library for components;
  API tests run against a real Postgres test database, each test in a transaction that is
  rolled back.
- **Why Vitest:** shares Vite's config, so TypeScript and ESM just work; Jest-compatible API
  (`describe`, `it`, `expect`, `vi.fn()`); fast watch mode; one runner for the whole repo.
- **Why a real database:** fakes would miss exactly the bugs we care about, such as a query
  that forgets the `kitchen_id` filter.
- **Alternatives:** Jest (needs extra TS/ESM setup), Mocha (bring your own assertions and
  mocks). React Testing Library isn't an alternative: it runs _inside_ the runner.

## D11. Tooling: pnpm workspaces, ESLint + Prettier, GitHub Actions

- **pnpm over npm:** stores each package once and links it (faster, less disk); strict —
  code can only import what its own `package.json` lists; first-class workspaces for
  `api`, `web` and `packages/shared`.
- **ESLint + Prettier:** linter catches bugs, formatter ends style debates.
- **GitHub Actions CI:** lint, typecheck and tests on every push, on a clean machine.

## D12. Hosting: managed host + managed Postgres (decide with auth)

- **Decision:** compare Render, Fly.io and Railway when we reach Phase 3 (auth + deploy).
- **Why later:** no public deploy before login exists (see D9).

## D13. Scope: start small (one kitchen, recipes, cook log, staples)

- **Decision:** the first version covers only four needs:
  1. one seeded **default kitchen**;
  2. a **recipe library** (add by paste/typing, view, edit, tags, search);
  3. a **daily cook log** ("what did we cook");
  4. a **staples list** ("what we generally need at home").
- **Tables now:** `kitchen`, `recipe`, `ingredient`, `recipe_ingredient`, `cook_log`.
- **Later, in order:** accounts + invites + deploy (Phase 3), pantry (4), meal plan and
  shopping list (5), nutrition (6), add-ons (7).
- **Why:** get something we use every day quickly; each later feature builds on these tables.
- **Kept for the future:** `kitchen_id` on every table, so users and more kitchens slot in
  without reshaping data.

## D14. Adding recipes: paste into a structured form, no scraping (for now)

_The ingredient-line parser was replaced by AI import: see D26. The rest still applies._

- **Decision:** recipes are copy-pasted or typed. The app gives structure: a form with
  title, source link, source type, servings, tags, an **Ingredients** box (one per line) and
  a **Steps** box (one per line). An **ingredient-line parser** turns each line into
  quantity / unit / ingredient / note for review; lines it can't parse are kept as-is.
- **Source link is still saved** (never fetched), so link import can use it later.
- **Why:** scraping is the least reliable part of the app — Instagram has no usable API,
  YouTube needs an API key and only gives the description, and websites vary. Paste works
  for every source today.
- **Researched options for later (Phase 7):**
  - Websites: read schema.org `Recipe` JSON-LD with `fetch` + `cheerio` (no well-maintained
    JS equivalent of Python's `recipe-scrapers`); `metascraper` for title/image fallback.
  - YouTube: official YouTube Data API v3 (`videos.list` → title, description).
    `youtubei.js` works without a key but is unofficial and can break.
  - Instagram: no reliable way — always paste the caption (or share-to-app / AI import).
- **Design hook:** one interface, `import(input) -> RecipeDraft` (strategy pattern), so a
  link importer or AI importer plugs in later without changing the form.

## D15. Staples are computed from what we actually cook

- **Decision:** "what we generally need at home" is a **query, not a table**:
  `cook_log → recipe_ingredient → ingredient`, grouped and counted over a time window
  (e.g. last 30 days).
- **Why:** reflects real use. Counting every saved recipe would over-weight recipes we
  saved once and never made.
- **Alternatives:** count across all saved recipes; show both side by side.
- **Bonus:** good SQL practice (`JOIN`, `GROUP BY`, `COUNT`, date filters), and the first step
  towards the pantry and shopping list.

## D16. TypeScript pinned to 6.0.x (not 7 yet)

- **Decision:** `typescript@~6.0.3` (patch updates only).
- **Why:** TypeScript 7 (the Go-native compiler) changed the API that tools use to read
  code. `typescript-eslint` 8.x supports `>=4.8.4 <6.1.0`, so with 7 installed, linting TS
  files would be unsupported (pnpm reported an unmet peer dependency).
- **Revisit when:** `typescript-eslint` supports TypeScript 7 — then upgrade both together.

## D17. API tests use Fastify's `inject()`, not supertest

- **Decision:** test routes with `app.inject()` on an app built by `buildApp()`, which never
  calls `listen()`.
- **Why:** `inject()` opens **no port and no network connection**. It builds a fake request
  object and passes it straight into Fastify's request handling (via the `light-my-request`
  library). The request still goes through routing, validation, hooks and serialization —
  just without networking. Faster, and nothing to clean up.
- **Doesn't supertest also work in memory?** Not quite — a common misunderstanding. Given
  an app that isn't listening, supertest starts a **real server** on a random free port
  (port 0 = "the operating system picks one"), sends a **real HTTP request** over the
  machine's local network, then closes the server. That avoids port collisions, but it is
  still real networking, just on your own machine.
- **Design consequence:** an **app factory** (`src/app.ts` → `buildApp()`) separate from the
  entry point (`src/server.ts`, the only file that listens).

## D18. Error handling: Fastify's built-in error handler (no error middleware)

**Does Fastify need an error middleware?** Not to work safely. Fastify has a built-in error
handler:

- An error **thrown** in a route, or a **rejected promise** from an async handler, is caught
  automatically — no `try/catch` in every route, no `next(err)` as in Express.
- **Validation failures** (body, params, query not matching the route's schema) become a
  `400` response with a clear message, before the handler runs.
- An error with a `statusCode` (e.g. `404`, `409`) is sent with that status; anything else
  becomes `500`. Responses are JSON: `{ statusCode, error, message }`.
- Unknown routes get a `404` from the built-in not-found handler.
- Errors are logged by Fastify's logger (pino), `5xx` at error level.

**What we add ourselves, and when:**

- A small **custom error handler** (`app.setErrorHandler`) when the database arrives
  (step 4): for `5xx` errors, log the details but send a generic message, because the
  default response includes the original `error.message` — which for a database error could
  reveal SQL or table names. `4xx` messages are kept, since they are meant for the client.
- Express-style error middleware is not a Fastify concept; plugins and hooks cover it.

## D19. Run TypeScript directly with Node (type stripping), no build step

- **Decision:** the API runs with `node src/server.ts`. Node 26 strips TypeScript types
  natively. `tsc --noEmit` is used only to **check** types.
- **Why:** no `dist/` folder, no build step, no extra runner (`ts-node` / `tsx`) — the same
  command in development, tests and production.
- **Rules this imposes:** only "erasable" TypeScript (types that can simply be deleted) —
  no `enum`, no `namespace`, no constructor parameter properties; use union types such as
  `'web' | 'youtube'`. Enforced by `erasableSyntaxOnly` in `api/tsconfig.json`. Relative
  imports include the real extension: `import { buildApp } from './app.ts'`.
- **Shared package:** `packages/shared/package.json` points `exports` straight at
  `./src/index.ts`, so `@miam/shared` needs no build either. Node refuses to strip types
  inside `node_modules`, but pnpm links workspace packages with a symlink and Node follows it
  to `packages/shared/`, so it works (checked by running the real server).

## D20. Test database: one transaction per test, rolled back

- **Problem:** tests share the `miam_test` database. A row written by one test stays there
  and changes what the next test (or the next run) sees.
- **Decision:** every test runs inside a transaction that is rolled back afterwards.
  `setupTestApp()` in `api/test/helpers.ts` opens **one** connection (`max: 1`), sends
  `BEGIN` in `beforeEach` and `ROLLBACK` in `afterEach`, and hands that connection to the
  app with `buildApp({ db })` (dependency injection, like `env`).
- **Why one connection:** `BEGIN` only applies to the connection it was sent on. With a pool,
  a query could run on a different connection, outside the transaction.
- **Alternatives considered:**
  - A new database per test: perfect isolation and real commits, but hundreds of ms per test
    plus a template database and cleanup of leftovers.
  - Wiping tables before each test: simple, but test files would have to run one at a time,
    the seed must be re-inserted, and every new table must be added to the list.
  - Swapping `app.db` after building the app (monkey-patching): no app change, but a plugin
    that kept the old `db` would silently skip the transaction.
- **Limits:** nothing is ever committed, so code that needs several connections or runs after
  a commit can't be tested this way. If we need that, those few tests can use a new database.
- **Rules for tests:** database setup goes inside `it`, `beforeEach` or a function called from
  them — never loose in a `describe` body, which runs before `BEGIN`. Don't hard-code ids:
  sequences are not rolled back.

## D21. Web talks to the API through a same-origin `/api` proxy (no CORS)

- **Problem:** the page (Vite, port 5173) and the API (port 3000) are different origins, so
  the browser blocks the page from reading API responses (same-origin policy). On a phone,
  `127.0.0.1` means the phone itself, so a hard-coded API address can't work there either.
- **Decision:** the web code calls relative paths such as `fetch('/api/kitchen')`. In
  development the Vite dev server is a **reverse proxy**: it forwards every `/api/...`
  request, path unchanged, to `http://127.0.0.1:3000`. The browser only ever sees one
  origin, so no CORS is needed. In production the host does the same job (one domain,
  `/api` routed to the API), chosen in Phase 3.
- **The API's routes live under `/api` themselves** (Fastify `prefix: '/api'` on the kitchen
  scope), so the browser, the API, tests, `curl` and production all use the same path; the
  proxy needs no rewrite rule. `/health` stays at the root: it is for uptime checks, not the
  app.
- **Security:** the API keeps listening on `127.0.0.1` only. When phones need access
  (Phase 0, step 9), only Vite is opened to the Wi-Fi, never the API, which has no auth yet.
- **Opening Vite is opt-in** (secure by default): `pnpm --filter @miam/web dev` stays on
  `localhost`; `pnpm --filter @miam/web dev:phone` (`vite --host`) listens on the Wi-Fi.
  While it runs, anyone on that network can reach the app and, through the proxy, the API's
  `/api` routes. Use it on home Wi-Fi only, never on public networks, until auth exists.
- **Alternatives:** CORS on the API with an absolute API URL (two ports open on the Wi-Fi,
  and the allowed origins change whenever the Mac's Wi-Fi address does); the API serving the
  built web app (no hot reload in development).

## D22. Fetch wrapper `api<T>()` and one `queryOptions` object per resource

- **Problem:** `fetch` does not throw on 404 or 500, `response.json()` returns `any`, and the
  same request code would be copied into every screen.
- **Decision:** every request goes through `api<T>(path)` in `web/src/api.ts`. It throws an
  `ApiError` (with `status`) for any non-2xx response, using the API's `{ message }` when the
  body is JSON and the status text otherwise, and returns the body typed as `T`.
- **The type is a promise, not a check:** `T` is not verified at runtime. That is safe
  because we own both sides: every API route validates its response against the shared
  TypeBox schema (D4), so a mismatch fails on the server first.
- **Queries:** each resource has one `queryOptions({ queryKey, queryFn })` object (e.g.
  `kitchenQuery` in `web/src/queries/kitchen.ts`). Components call `useQuery(kitchenQuery)`;
  code outside components reuses the same key for `invalidateQueries` or prefetching. The
  key is written once, so a typo like `['kitchens']` can't silently split the cache.
- **Alternatives:** checking every response in the browser with TypeBox `Value.Check`
  (repeats what the API guarantees; worth it later for APIs we don't control, such as
  YouTube in Phase 7); a fetch library such as ky or axios (overlaps with TanStack Query's
  retries); custom hooks like `useKitchen()` (can't be used outside components, so keys get
  repeated).

## D23. UI strings: react-i18next from the start, English only

- **Problem:** CLAUDE.md asks for UI strings to stay out of components so French can come
  later. Strings written into JSX must be hunted down one by one when a language is added,
  and sentences with numbers need whole-sentence translations and plural rules.
- **Decision:** i18next with react-i18next now, with one language. Strings live in
  `web/src/locales/en.json`; components call `t('key')`. Plurals use i18next's `_one` /
  `_other` keys, which follow the browser's `Intl.PluralRules`. `i18next.d.ts` declares the
  keys from `en.json`, so an unknown key is a compile error.
- **Adding French later** means adding `fr.json` with the same keys; components don't change.
- **Not in scope:** this translates only the app's own text. Recipes are user content in the
  database; translating them would be a separate machine-translation feature, and
  ingredient names in several languages belong with the ingredient catalog (Phase 6).
- **Alternatives:** a plain `strings.ts` object (no dependency, but every component changes
  when the library arrives, and plurals are hand-written); our own small `t()` (rebuilds part
  of the library only to replace it).

## D24. Web tests: Vitest with jsdom, `fetch` stubbed

- **Decision:** web tests run in Vitest with `environment: 'jsdom'`, configured in
  `web/vite.config.ts` so tests use the same plugins as the app. Components are tested with
  React Testing Library, finding elements by role (what the user and screen readers see), not
  by tag or class. `fetch` is replaced per test with `vi.stubGlobal`, so web tests need no
  running API or database.
- **Why jsdom:** the most complete simulated DOM and the one most examples assume. It is the
  slowest simulated option (most of the web test time is environment setup), which does not
  matter at our size.
- **Limits:** jsdom has no layout or painting, so it can't test sizes, visibility through
  CSS or real touch gestures.
- **Alternatives:** happy-dom (faster, more gaps); Vitest Browser Mode with Playwright (a real
  browser; heavier setup and CI, worth it later for layout or gesture tests); MSW to fake
  the network (worth it once many screens need fake responses).

## D25. CI: "Build and test" on GitHub Actions, four jobs, Postgres service container

- **Problem:** checks only ran when we remembered to run them, on a laptop that already has
  `node_modules`, a running Postgres and a `.env`. A fresh clone could fail without us knowing.
- **Decision:** `.github/workflows/ci.yml` (named "Build and test") runs on every push to
  `main` and every pull request. Four jobs, each on its own fresh Ubuntu machine:
  **Formatting**, **Lint** and **Types** run at the same time; **Tests** waits for all three
  (`needs:`), so a broken format never costs a database run ("fail fast"). GitHub draws the
  jobs as a map, so a failure shows as one red box without opening logs.
- **Shared setup:** `.github/actions/setup/action.yml` is a composite action (a reusable
  group of steps): install pnpm (from `packageManager`) and Node (from `.tool-versions`),
  then `pnpm install --frozen-lockfile`. Each job calls it, so versions change in one place.
- **Database:** only the Tests job gets a service container (`postgres:18-alpine`) that
  creates `miam_test` directly; `DATABASE_URL` / `TEST_DATABASE_URL` are set in the
  workflow, since there is no `.env`. The tests migrate the database themselves. The CI
  password is throwaway; real secrets go in GitHub Secrets (Phase 3).
- **Safety:** `permissions: contents: read` (least privilege), timeouts per job, and older
  runs on the same branch are cancelled.
- **Cost:** each job installs packages separately (about 20–30 s each, cached); fine within
  GitHub's free minutes.
- **Keep in sync:** the Postgres image version lives in both `docker-compose.yml` and
  `ci.yml`; change them together.
- **Alternatives:** one job with all steps (fastest, but a list instead of a map); four jobs
  all at once (Tests runs even when formatting fails); `docker compose up -d --wait` in CI
  (one source of truth, but needs a `.env`); the runner's pre-installed Postgres (version
  not ours to choose).

## D26. AI import in Phase 1 instead of a rule-based ingredient parser (2027-01-02)

- **Problem:** real recipes we cook are messier than the parser plan assumed: amount before or
  after the name, ranges, `½`, two measurements on one line, Hindi names, and section headings.
  Rules for all of that are long and still miss cases.
- **Decision:** the user pastes a whole recipe; the API asks Claude for a `RecipeDraft` as JSON;
  the user reviews it in the form and saves. No rule parser.
- **The draft:** title, servings, ingredients (name, quantity, unit, note) and steps. Missing
  values are `null`, never guessed. Ingredients are one flat list, and a heading such as "For
  the Sauce" goes in the note (simpler than storing groups).
- **Entered by the user, not Claude:** source link, source type and tags. The recipe page shows
  the source link.
- **Works without AI:** the same form can be filled in by hand, so a failed or missing Claude
  never blocks adding a recipe.
- **How it runs now:** the API runs the `claude` CLI in print mode with `--json-schema`. TypeBox
  schemas are JSON Schema, so one schema tells Claude what to return, validates the reply and
  gives the frontend its types.
- **Choosing a model:** the UI offers a short list (such as Haiku, Sonnet, Opus). The list lives
  on the server and the route rejects anything else, so a client can't pass its own CLI value.
  The default is chosen after comparing models on our own recipes.
- **Safety:** pasted text may contain hidden instructions (prompt injection), so Claude gets no
  tools, the CLI is started without a shell, the reply is validated, and nothing is saved until
  the user has reviewed it.
- **Limits:** takes seconds (10 s for 3 lines with Opus in a first try), so it needs a loading
  message and a time limit; can make mistakes; works only on a Mac logged in to Claude and uses
  that login's usage limits; recipe text is sent to Anthropic.
- **From Phase 3:** swap the CLI for the Claude API (an API key, separate billing) behind the
  same `import(input) -> RecipeDraft` interface.
- **Tests:** a fake importer is passed in, so CI needs no Claude login.
- **Alternatives:** rule parser (instant, free and predictable, but weak on messy lines); AI with
  the rule parser as backup (two things to maintain); AI only (no way to add recipes when Claude
  is unavailable).
