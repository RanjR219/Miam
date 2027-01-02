# Miam — recipe & meal planner

Miam is a shared web app for saving recipes from anywhere, remembering what we've cooked,
cooking from what's in the pantry, and turning a weekly plan into a shopping list.

## Who I am and how to work with me

- I'm Rjn, a software engineer (~4 years, JavaScript is my strongest language).
- This is a **learning project**. Goals: get stronger at TypeScript and Node backend
  development, SQL, and software-development fundamentals.
- How to work with me:
  - **Plan before coding.** For each task, propose a short plan and wait for my OK.
  - **Explain the why** before the how, especially for Node backend, SQL, auth and architecture.
    Name the concept (e.g. "this is dependency injection") so I can read more.
  - **Small steps.** One feature or layer at a time; keep each change reviewable.
  - **Let me run commands** (installs, migrations, tests, servers). Tell me what to run and
    what to expect, rather than running everything yourself.
  - **Leave some code to me.** For the weekly planner UI in plain TypeScript (Phase 5), write
    tests/skeleton and let me implement; then review.
  - When reviewing my code, point out real problems; don't just praise.

## Users and product decisions

- Users: me and my partner share one **kitchen** now; later, other people each get their own.
- Platform: responsive web app, **mobile-first** (used mostly on phones). PWA later.
- **AI import (Phase 1):** Claude turns a pasted recipe into a draft to review. The app must
  still work fully without AI: the same form can always be filled in by hand.
- The user can **choose the Claude model** in the UI, from a list the API allows.
- Units: **cups and spoons** (cup, tbsp, tsp) plus counts ("2 onions") and pinches.
- Language: **English only** for now; keep UI strings out of components so French can come later.
- Pantry stores **quantities**, not just have/don't have.
- Design (look, sizes, colours, navigation, cooking mode): see `docs/design.md`. Discuss
  design changes with research before finalising them.

## Tech stack

Why each choice was made: see `docs/decisions.md` (update it when a decision changes).

| Layer        | Choice                                                                                         |
| ------------ | ---------------------------------------------------------------------------------------------- |
| Frontend     | React + TypeScript, Vite, Tailwind CSS (mobile-first)                                          |
| Server state | TanStack Query; all requests go through one `fetch` wrapper (`web/src/api.ts`)                 |
| UI strings   | react-i18next, English only for now; strings in `web/src/locales/en.json`                      |
| Backend      | Node 26 LTS + TypeScript, Fastify                                                              |
| Validation   | Fastify built-in JSON Schema; schemas + types with TypeBox. **No Zod.** Env via `@fastify/env` |
| Data access  | Drizzle ORM + `drizzle-kit` migrations                                                         |
| Database     | PostgreSQL (Docker Compose locally)                                                            |
| AI import    | Claude: `claude` CLI locally, Claude API from Phase 3; model chosen in the UI                  |
| Auth         | **Deferred to Phase 3.** Then: `@node-rs/argon2`, server-side sessions, `@fastify/cookie`      |
| Tests        | Vitest everywhere (real Postgres test DB for api), React Testing Library (frontend)            |
| Tooling      | pnpm workspaces, asdf, ESLint + Prettier, Git + GitHub, GitHub Actions CI                      |
| Hosting      | Managed host + managed Postgres, chosen in Phase 3 (no public deploy before auth)              |

Repo layout:

```
miam/
  CLAUDE.md
  docker-compose.yml   # local Postgres
  pnpm-workspace.yaml
  api/                 # Fastify + Drizzle app (TypeScript)
  web/                 # React + TypeScript app
  packages/shared/     # TypeBox schemas, types, (later) unit conversion — used by api and web
```

## Data model

### Now (Phases 0–2)

One seeded default kitchen. Every table except `kitchen` carries `kitchen_id`, so more
kitchens (and users) can be added later without reshaping the data.

- **kitchen**: name
- **recipe**: title, source_url (optional, stored only — never fetched), source_type
  (web / youtube / instagram / manual), steps, servings, tags
- **ingredient**: name — the kitchen's own ingredient list, so "onion" is one row however
  many recipes use it (unique per kitchen, case-insensitive)
- **recipe_ingredient**: recipe_id, ingredient_id, quantity, unit, note ("finely chopped")
- **cook_log**: recipe_id, cooked_on (date), note, optional rating

**Staples ("what we generally need at home")** is a query, not a table:
cook_log → recipe_ingredient → ingredient, grouped and counted over a time window.
Based on what we **actually cook**, not on every saved recipe.

### Later

- **user**, **kitchen_member** (user_id, kitchen_id, role), **invite** (token, expires_at),
  **session** — Phase 3; then recipe `created_by` and cook_log `cooked_by` (nullable until then)
- **recipe photo** (stored in file storage, not Postgres; the recipe keeps a reference) — Phase 1b
- **pantry_item** (ingredient_id, quantity, unit) — Phase 4
- **meal_plan_entry** (date, meal lunch/dinner, recipe_id), **shopping_list_item**
  (ingredient_id, quantity, unit, checked — plan minus pantry) — Phase 5
- Ingredient `grams_per_cup` and nutrition per 100 g; possibly a shared global catalog — Phase 6

### Rules that must always hold

- **Kitchen isolation:** every query on kitchen data filters by the current kitchen (from the
  `currentKitchen` plugin; default kitchen until auth). Write tests proving one kitchen can
  never read or change another kitchen's data — from the start, not only after auth.
- Never hand-roll password hashing or crypto; use a well-maintained library.
- Sessions use secure, httpOnly cookies (Phase 3).
- **No public deployment until auth exists.**
- Validate all input at the API boundary (TypeBox / JSON Schema on every route).

## Adding recipes

**No web scraping for now.** Recipes are added by copy-paste or typing; the app provides the
structure. The user always reviews before saving.

- **Add-recipe form:** title, source link (optional, just saved), source type, servings, tags,
  an **Ingredients** box (one line per ingredient) and a **Steps** box (one step per line).
- **AI import:** paste the whole recipe; the API asks Claude for a `RecipeDraft` (JSON) that
  fills the form, e.g. `"2 cups rice, rinsed"` -> quantity 2, unit cup, ingredient rice, note
  rinsed. Units: cup, tbsp, tsp, g, kg, ml, count, pinch (fixed set). For a range ("3-4 tbsp") use
  the bigger number and keep "3-4" in the note. Ingredients are one flat list: a heading such as
  "For the Sauce" goes in the note. Anything missing is `null`, never a guess.
- **Source link, source type and tags are always entered by the user**, never by Claude. The
  recipe page shows the source link.
- **How it runs:** the API runs the `claude` CLI on the Mac for now; replaced by the Claude API
  (separate billing) when we deploy in Phase 3. Pasted text is untrusted: no tools, and the
  reply is validated against the schema. Tests and CI use a fake importer. See D26.
- Keep one interface, `import(input) -> RecipeDraft` (strategy pattern), so the CLI can be
  swapped for the API, and link importers (website JSON-LD via `cheerio`, YouTube Data API) can
  plug in later (Phase 7). Instagram has no reliable API: always paste the caption.

## Phases

| Phase                 | Scope                                                                                             | Done when                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 0. Foundations        | Repo, Docker Postgres, Fastify + React skeletons, default kitchen + `currentKitchen`, test DB, CI | App runs locally; we open the empty kitchen on our phones over Wi-Fi; CI green |
| 1. Recipe library     | Add by AI import (paste) or by hand in a form; choose the model; view, edit, tags, search         | All our usual recipes are in the app                                           |
| 1b. Recipe photos     | Upload a photo per recipe; file storage; shrink large phone photos; pastel placeholder otherwise  | Our favourite recipes have photos                                              |
| 2. Cook log & staples | "I cooked this" (daily history), last cooked / times cooked, staples list from what we cook       | We can see what we cooked this week and what we always need                    |
| 3. Accounts & deploy  | Sign up / log in / log out, invite partner by link, choose host, first deploy                     | We both log in on our phones and see the same kitchen                          |
| 4. What can I cook?   | Pantry with quantities; recipes ranked by % of ingredients on hand, missing items shown           | Entering fridge contents gives a useful ranked list                            |
| 5. Plan & shop        | Weekly planner; shopping list = plan minus pantry, quantities combined and converted; tick off    | Sunday planning takes ~10 minutes                                              |
| 6. Nutrition          | Calories, protein, carbs, fat per recipe and per week                                             | Weekly totals show on the plan                                                 |
| 7. Add-ons            | Link import (websites, YouTube), share-to-app, PWA                                                | Pasting a link fills the recipe form                                           |

Phase 5 note: quantities with mixed units (cups vs grams vs counts vs "a pinch") is the
hardest logic in the app. Build unit conversion test-first.

## Current status

Tech stack and simplified scope confirmed (see `docs/decisions.md`). Design decided (see
`docs/design.md`). **Phase 0 done:** the kitchen opens on our phones over home Wi-Fi with
`pnpm --filter @miam/web dev:phone`, and CI (GitHub Actions) is green.
**Next: Phase 1 (recipe library).**

Phase 0 steps:

1. Repo, pnpm workspace, lint and format
2. Docker Postgres
3. Fastify skeleton with `/health` and a first test
4. `@fastify/env` config, Drizzle plugin and custom error handler
5. `kitchen` table, first migration, seeded default kitchen and `currentKitchen` plugin
6. Test DB with per-test rollback and a first isolation test
7. `packages/shared` with TypeBox
8. Web skeleton (Vite, Tailwind, TanStack Query, `api.ts`, i18n, `/api` proxy, Vitest and RTL)
9. Empty-kitchen screen loaded from the API, reachable from phones on home Wi-Fi
10. CI
