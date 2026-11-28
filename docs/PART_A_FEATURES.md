# Part A — Feature Proposals

> This document outlines two features I would add to the Coy dating app based on the privacy-first design principles already established in the codebase.

---

## Feature 1 — "Icebreaker Prompts" on Profile Cards

### What it is

Each profile card shows one short, open-ended prompt answered by the user during signup (e.g. "The most spontaneous thing I've done recently…"). When two users match, the icebreaker of the person who liked *you* is immediately surfaced in the match overlay, giving the conversation a natural starting point without either person having to send a cold opening message.

### Why it fits Coy's privacy model

The prompt answer is only revealed **at the moment of a mutual match** — never before. It is not visible in the feed card and is not returned by `GET /api/feed`. This keeps the asymmetric pre-match state completely hidden: a liker cannot use the fact that their icebreaker is visible to infer whether they have been liked back.

### Implementation sketch

- Add a `prompt_question TEXT` and `prompt_answer TEXT` column to the `profiles` table.
- `GET /api/feed` continues to return only the existing 7 public fields — the prompt is excluded.
- `POST /api/swipe` already returns a `match.profile` object on mutual like. Extend this to include `prompt_question` and `prompt_answer` from the **other** person's profile only when `matched: true`.
- The `MatchOverlay` component renders the icebreaker card below the "It's a Match!" headline.

### Personal experience that inspired this

[FILL IN: describe a time you found it hard to start a conversation on a dating app, or found that profile prompts made it easier]

---

## Feature 2 — "Soft Expire" on Matches

### What it is

A mutual match that has not had any in-app message exchange within **7 days** transitions to a "soft expired" state: both users receive a push notification ("Your match with ___ is expiring soon — say something!") 24 hours before expiry. After expiry the match is hidden from the matches list, though it remains in the database (so it can be surfaced again if one party reactivates it via a dedicated "rediscover" action).

### Why it fits Coy's privacy model

The expiry clock is symmetric — both users see the same deadline independently of who liked whom first. Neither the notification nor the UI reveals anything about the other person's activity level; the expiry is based solely on elapsed wall-clock time since the match was created.

### Implementation sketch

- Add a `expires_at TEXT` column to the `matches` table, populated as `datetime('now', '+7 days')` on match creation.
- Extend `GET /api/matches` to filter with `WHERE expires_at IS NULL OR expires_at > datetime('now')` by default; add a `?include_expired=true` query param for the rediscover flow.
- A lightweight background job (cron / Vercel Cron) calls a new `POST /api/matches/expire-notify` route, which finds matches expiring in the next 24 h and enqueues push notifications via a provider such as [FILL IN: web push / Expo push].
- No change to the swipe or feed APIs.

### Personal experience that inspired this

[FILL IN: describe a time you matched with someone but neither of you reached out, or explain why time-limited matches feel lower-pressure]
