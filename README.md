# Coy — Privacy-First Dating App

> A mobile-first "Discover" tab (Tinder/Bumble-style) built as a take-home assignment.  
> **Core privacy promise: likes are NEVER revealed unless mutual.**

**[DEMO LINK]** · [Part A — Feature Proposals](docs/PART_A_FEATURES.md)

---

## Requirements

- **Node.js ≥ 20** (LTS recommended — the project uses `better-sqlite3` which requires a native build; Node 20+ recommended)
- npm ≥ 10 (ships with Node 20)

---

## Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Start development server (DB auto-created & seeded on first request)
npm run dev
```

Then open **http://localhost:3000** in your browser (best at mobile viewport ~390px wide).

> **No environment variables needed.** The SQLite database is created automatically at `./data/app.db`.

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm start` | Serve production build |
| `npm test` | Run Vitest unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run reset-db` | Wipe the database (re-seeded on next server start) |

---

## Project Structure

```
app/
  (app)/              # Route group with bottom tab bar layout
    home/page.tsx     # Home tab (placeholder)
    discover/page.tsx # Discover tab entry point
  api/
    feed/route.ts     # GET /api/feed
    swipe/route.ts    # POST /api/swipe
    matches/route.ts  # GET /api/matches
  layout.tsx
  globals.css
components/
  BottomTabBar.tsx    # Home + Discover tabs
  DiscoverView.tsx    # Segmented control (Swipe / Matches)
  SwipeView.tsx       # Card stack, keyboard handling, prefetch logic
  SwipeCard.tsx       # Individual draggable card (framer-motion)
  MatchOverlay.tsx    # Full-screen match celebration
  MatchesView.tsx     # Matches grid
  Toast.ts            # Lightweight imperative toast
lib/
  db.ts               # DB init, schema creation, seed (idempotent)
  swipeService.ts     # Pure business logic (getFeed, recordSwipe, getMatches)
  swipeService.test.ts # Vitest tests
scripts/
  reset-db.js         # npm run reset-db
data/
  app.db              # Auto-created SQLite file (git-ignored)
```

---

## Database Schema

```sql
-- Public profile data only; no "liked" flags here
CREATE TABLE profiles (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  age            INTEGER NOT NULL,
  photo_url      TEXT NOT NULL,
  bio            TEXT NOT NULL,
  city_or_college TEXT NOT NULL,
  interests      TEXT NOT NULL   -- JSON array stored as text
);

-- Every swipe (like or pass) is recorded
CREATE TABLE swipes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  swiper_id  TEXT NOT NULL,
  target_id  TEXT NOT NULL,
  action     TEXT NOT NULL CHECK(action IN ('like','pass')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(swiper_id, target_id),
  FOREIGN KEY(swiper_id) REFERENCES profiles(id),
  FOREIGN KEY(target_id) REFERENCES profiles(id)
);

-- Mutual matches; canonical ordering (user_a < user_b) prevents duplicates
CREATE TABLE matches (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_a     TEXT NOT NULL,
  user_b     TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_a, user_b),
  FOREIGN KEY(user_a) REFERENCES profiles(id),
  FOREIGN KEY(user_b) REFERENCES profiles(id),
  CHECK(user_a < user_b)
);
```

---

## API Reference

### `GET /api/feed`

Returns profiles the logged-in user (`"me"`) has not yet swiped on.

**Query params:**
- `limit` (optional, default `10`, max `100`) — number of profiles to return

**Response:** `PublicProfile[]`

```json
[
  {
    "id": "p3",
    "name": "Emma",
    "age": 24,
    "photo_url": "https://randomuser.me/api/portraits/women/3.jpg",
    "bio": "Marine biology grad student...",
    "city_or_college": "UCLA",
    "interests": ["ocean", "surfing", "reading"]
  }
]
```

> **Privacy**: response contains **only** public profile fields. No `liked_me`, `has_liked`, or any hint about whether a profile has liked the user.

---

### `POST /api/swipe`

Records a swipe. If `action = "like"` and the target has previously liked `"me"`, a match is created atomically in the same DB transaction.

**Body:**
```json
{ "targetId": "p3", "action": "like" }
```

**Responses:**

Match created:
```json
{ "matched": true, "match": { "id": 1, "profile": { ...PublicProfile } } }
```

No match (or action is `"pass"`):
```json
{ "matched": false }
```

> **Privacy**: a `pass` on someone who liked you, and a `like` on someone who hasn't liked you, both return **exactly** `{ "matched": false }` — identical responses that reveal nothing about the other person.

**Error codes:**
- `400` — missing/invalid body, or self-swipe
- `404` — `targetId` not found
- `200` — already swiped (idempotent; returns existing result)

---

### `GET /api/matches`

Returns all mutual matches for `"me"`, newest first.

**Response:** `MatchRow[]`

```json
[
  {
    "matchId": 1,
    "matchedAt": "2024-01-15T10:30:00",
    "profile": {
      "id": "p3",
      "name": "Emma",
      "age": 24,
      ...
    }
  }
]
```

> **Privacy**: only returns profiles where both sides swiped `"like"`. One-sided likers never appear here.

---

## Privacy Guarantee

Coy's privacy model is enforced at multiple layers:

### 1. API response filtering
`GET /api/feed` selects only the 7 public fields from the `profiles` table. It never JOINs the `swipes` table, so it is structurally impossible to include a "liked you" flag.

### 2. Feed ordering (no positional leak)
Profiles are sorted using a **seeded shuffle** (mulberry32 PRNG seeded with the user's own id). The order is:
- **Stable across reloads** (same seed → same order)
- **Independent of who liked the user** (the shuffle only knows the user id, not the swipes table)

This means someone cannot infer they were liked by noticing a profile appears "first".

### 3. Swipe response symmetry
`POST /api/swipe` returns `{ matched: false }` for **both** a pass on a liker and a like on a non-liker. The two cases are indistinguishable from the response alone.

### 4. Match creation is atomic
The like + match-check + match-insert all run inside a single SQLite `db.transaction()`. There is no window where a partial state could be observed.

### 5. `GET /api/matches` reveals only mutual matches
The query only returns rows from the `matches` table (which only has mutual entries), never from `swipes` directly.

---

## How to Demo a Match

> The following seeded profile IDs have already liked `"me"` in the database. Swipe right on any of them to trigger the "It's a Match!" overlay:

| Name | Profile ID |
|---|---|
| **Sophia** | `p1` |
| **Olivia** | `p5` |
| **Ava** | `p9` |
| **Amelia** | `p15` |
| **Luna** | `p17` |
| **Owen** | `p22` |
| **Grace** | `p25` |
| **Ella** | `p29` |

The seeded shuffle means these profiles appear in the feed — just swipe right when you reach one.

---

## Testing

Unit tests live in `lib/swipeService.test.ts` and are run with [Vitest](https://vitest.dev/).

```bash
npm test           # single run
npm run test:watch # watch mode (re-runs on save)
```

**What the tests cover:**

| Suite | Key assertions |
|---|---|
| Feed | Excludes self; excludes already-swiped profiles; payload never leaks like-related fields |
| Swipe | Mutual match created atomically; no match on pass; idempotent — no duplicate swipes or matches |
| Match-id | `match.id` is always a valid positive integer; `changes===0` detects the INSERT OR IGNORE no-op and falls back to a SELECT |
| Repeated like | Calling `recordSwipe` twice on an already-matched profile returns the same match id |
| Matches | Only mutual matches returned; one-sided likers never appear |
| Privacy | `pass` and non-mutual `like` both return exactly `{ matched: false }` |

---

## What I'd Do Next

1. **Auth** — replace the hardcoded `"me"` user id with a session cookie / JWT so multiple real users can try the app simultaneously.
2. **Messaging** — add a `messages` table and a WebSocket (or long-polling) layer so matched users can chat in-app.
3. **Crush slot lifecycle** — neutral "days left" status per crush, one optional anonymous reminder after ~7 days, slots free after ~30 days (see [Part A](docs/PART_A_FEATURES.md#feature-a-crush-slot-lifecycle-and-one-anonymous-reminder)).
4. **Reveal-on-match profile card** — optional mini-profile and shared-interest icebreakers shown only after a mutual match (see [Part A](docs/PART_A_FEATURES.md#feature-b-reveal-on-match-profile-card-with-icebreakers)).
5. **End-to-end tests** — add Playwright smoke tests covering the full swipe → match → overlay flow at mobile viewport.
6. **CI** — GitHub Actions workflow: `npm ci → npm test → npm run build` on every push.
7. **Deployment** — Vercel (zero-config for Next.js); swap SQLite for Turso/libSQL for a persistent edge-compatible database.

---

## Design Decisions

| Decision | Rationale |
|---|---|
| **SQLite via better-sqlite3** | Synchronous API simplifies route handlers; no connection pool needed; perfect for a take-home / local demo |
| **Canonical match ordering** (`user_a < user_b`) | Single `UNIQUE(user_a, user_b)` constraint prevents duplicate match rows without application-level dedup |
| **Seeded shuffle in JS** | Avoids `ORDER BY RANDOM()` which changes every query; keeps feed order stable and provably unrelated to swipes |
| **Idempotent swipe** | Returns existing result on duplicate swipe rather than 409; friendlier for retry-on-error patterns |
| **Optimistic UI** | Card removed immediately; restored on network failure with a toast — keeps the interaction snappy |
| **Prefetch at ≤3 cards** | Prevents visible empty states during normal use without over-fetching |
| **Pure service module** | `lib/swipeService.ts` accepts a `db` instance so it can be tested with an in-memory DB without mocking |
| **framer-motion `AnimatePresence`** | Handles mount/unmount animations cleanly; the exit animation runs before `onSwipe` is called |
| **No external auth** | Hardcoded user id `"me"` as specified; trivial to replace with a session cookie later |

---

## Tech Stack

- **Next.js 16** (App Router) + **TypeScript**
- **Tailwind CSS v4** (via `@tailwindcss/postcss`)
- **better-sqlite3** — synchronous SQLite driver
- **framer-motion** — drag gestures + animations
- **Vitest** — unit tests for service layer
