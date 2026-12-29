# Miam — design decisions

How the app looks and feels, and why. Every decision here was discussed with research and
chosen by Rjn (2026-12-28). Change a decision by discussing it first, then updating this file.

## How the app is used

These facts drive every decision below.

- **The phone lies flat on the counter** while cooking. It's woken up each time something
  needs reading, and it's read from further away than usual.
- **Messy hands:** taps are done with a knuckle, not a washed finger.
- **Recipes are added on the phone**, not on a laptop.
- **The kitchen is bright**, but the phone is usually in dark mode.
- **Two people may cook from the same recipe** on their own phones at the same time.
- **Biggest annoyances today:** the screen turning off, scrolling with dirty hands, losing
  your place, adverts and tiny text.

So the app has **two situations**:

- **Planning mode** (adding, browsing, planning): the phone is in your hand, normal app use.
- **Cooking mode**: the phone is on the counter, full screen, one step at a time.

## 1. Touch targets: at least 44 × 44 px

- Everything you can tap is **at least 44 × 44 CSS px** (Tailwind `size-11` / `min-h-11`).
- This is a minimum: cooking-mode controls can be bigger.
- **Sources:** WCAG 2.2 success criterion 2.5.5 (44 px, level AAA) and 2.5.8 (24 px, level
  AA); Apple Human Interface Guidelines (44 pt); Material Design (48 dp).
- **Revisit if** knuckle taps feel unreliable on the real app.

## 2. Navigation: a bottom tab bar

- A tab bar at the bottom with labels, starting with **Recipes · Cooked · Staples**. Later,
  at most 5 tabs, with the rest under "More".
- "Add recipe" is a **button inside Recipes**, not a tab: it's an action, not a place.
- **Cooking mode is full screen**, with no tab bar and a clear exit button.
- The tab bar arrives in Phase 1, when there is more than one screen.
- **Sources:** Apple HIG and Material Design (3–5 bottom destinations); Nielsen Norman
  Group's 2016 study showing hidden "hamburger" menus are used less and slow people down;
  Steven Hoober's research on where thumbs reach on a phone.

## 3. Text size: two scales

| Where         | Size                                                                        |
| ------------- | --------------------------------------------------------------------------- |
| Planning mode | body 17–18 px; form fields at least 16 px                                   |
| Cooking mode  | current step about 28–32 px; ingredients about 22 px                        |
| Everywhere    | sizes in `rem` (so the phone's text setting applies); line height about 1.5 |

- **Why bigger in cooking mode:** text looks smaller the further away it is. From the
  counter (about twice the usual distance), text needs to be about twice as big to look the
  same.
- **Why 16 px for form fields:** Safari on iPhone zooms the page in when you tap a field with
  smaller text.
- **Sources:** Apple HIG (17 pt body), Material (16 sp), WCAG 1.4.4 (resize text) and 1.4.12
  (text spacing).

## 4. Colour, contrast and dark mode

- **Follow the phone's setting** (light or dark) automatically, with no in-app switch for now.
  Tailwind's `dark:` prefix reads the phone's setting.
- **Contrast:** at least 4.5 : 1 for normal text (WCAG AA), and **7 : 1 for recipe and
  cooking text** (AAA), because kitchen glare washes colours out. Icons and button edges:
  at least 3 : 1.
- **Dark mode** uses a dark grey background (around `#121212`), not pure black, with
  off-white text.
- **Never colour alone** to show meaning: add an icon or a word (for example "missing" in
  the pantry).
- **To test in step 9:** dark mode on the phone, lying flat on the counter in normal kitchen
  light. If it's hard to read, add a light/dark switch for cooking mode.
- **Sources:** WCAG 1.4.1, 1.4.3, 1.4.6, 1.4.11; Material dark theme guidance; reading
  studies on dark-on-light text in bright rooms (the "positive polarity advantage").

## 5. Keeping the screen awake: only in cooking mode

- Uses the browser's **Screen Wake Lock API**. It turns on when you tap "Start cooking" and
  off when you leave cooking mode.
- The browser drops it when you switch apps or lock the phone, so the app asks again when
  you come back.
- If the phone doesn't support it, or refuses (some battery-saver modes), the app carries on
  without it.
- **It needs HTTPS.** It works on `localhost` and after deployment (Phase 3), but not on a
  phone opening `http://192.168…` over home Wi-Fi, unless we add local HTTPS.
- Built with cooking mode (Phase 1–2).

## 6. Look and feel: playful pastel

**In a few words:** fun, neat, warm and cosy, colourful but practical.

- **Pastel cards and backgrounds**, each with **dark text from the same colour family**, so
  text stays readable (pastel text would fail the contrast rules).
- **One warm accent colour** (tomato orange) for the main button on each screen.
- **Chunky rounded buttons** with a darker bottom edge, so they look pressable.
- **Small celebration moments**, for example a quick bounce and "Nice!" after "I cooked
  this". Animations stay short (about 100–500 ms) and switch off when the phone's "Reduce
  motion" setting is on.
- **Practical first:** the fun is in shapes and feedback, not in reading areas. **Cooking
  mode stays plain**: big, high-contrast text, no decoration.
- **Dark mode:** deeper, muted versions of the pastels on dark grey.
- **Font: Nunito** for everything: rounded and friendly, still readable for long steps.
  Served from our own app (not loaded from Google at runtime).
- Inspired by the principles behind apps like Duolingo (rounded shapes, pressable buttons,
  feedback); the look itself is our own.
- **Sources:** Nielsen Norman Group on animation duration; Material dark theme guidance on
  softer colours on dark backgrounds.
- **Colours** (chosen 2026-12-29; they live in `web/src/index.css`). Every text colour
  was checked with the WCAG formula:

  | Name      | Light (text)             | Dark (text)           | Contrast (light / dark) |
  | --------- | ------------------------ | --------------------- | ----------------------- |
  | Page      | `#FFF8F3` (`#3B1E14`)    | `#1A1412` (`#F5ECE7`) | 14.5 / 15.6             |
  | Soft text | `#6E4A3C` on page        | `#C9B4AA` on page     | 7.4 / 9.2               |
  | Peach     | `#FDE6DB` (`#4A1B0C`)    | `#3B241B` (`#FAD9CB`) | 12.1 / 10.9             |
  | Mint      | `#DDF3EA` (`#0B3B2E`)    | `#14302A` (`#C4EEDF`) | 10.8 / 11.2             |
  | Butter    | `#FCEFD2` (`#422706`)    | `#352A14` (`#F7E3B5`) | 12.1 / 11.1             |
  | Lavender  | `#ECEBFD` (`#26215C`)    | `#25233F` (`#DCDAFB`) | 12.3 / 11.1             |
  | Accent    | tomato `#C2410C` (white) | `#F2875A` (`#1A1412`) | 5.2 / 7.3               |

  The accent is only for buttons (AA, 4.5 : 1), never for long text.

## 7. Photos

- Recipe cards have a **photo area from day one**. A recipe without a photo shows a pastel
  tile with an icon, never an empty grey box.
- **Uploading your own photos** is its own step **right after Phase 1**. It needs file
  storage outside Postgres and shrinking large phone photos.
