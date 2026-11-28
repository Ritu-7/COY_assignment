# Part A — Feature Proposals for the Real Coy App

---

## My Experience Using Coy

[FILL IN: How long you have been using Coy and in what context (e.g. city, university)]

[FILL IN: What you like most about the app — what makes it feel different from other dating apps]

[FILL IN: A moment where the privacy-first approach changed how you felt about the interaction]

[FILL IN: Any friction point or gap you kept noticing while using it]

---

## Feature A — Crush Status Tracker with Anonymous Nudges

### Problem

On most dating apps, once you like someone you have no idea whether they have even seen your profile, let alone considered it. The wait is anxious and open-ended. Users either forget about a potential match or become disengaged before the other person ever acts.

### Feature

After a user likes someone, they can optionally mark that person as a **Crush** (one per week, to keep it meaningful). After 48 hours, if no mutual like has occurred, the app sends the other person an anonymous nudge: *"Someone who thinks you're great is waiting — keep swiping!"* The nudge reveals nothing about who sent it. If the two users match after the nudge, the matched profile shows a small "⚡ Sparked" badge — a private signal that something connected, without naming the mechanism.

### Why Coy Needs It

Coy's core tension is that privacy can feel like silence. Users can't tell if their likes are landing. The Crush tracker gives likers a small sense of agency without breaking the privacy promise to the other person.

### Privacy Fit

- The nudge is fully anonymous: it carries no profile data, no photo, no name, no hint about who sent it.
- The "⚡ Sparked" badge is only visible after a **mutual** match — it reveals nothing before that point.
- The one-per-week limit prevents the feature from becoming a pressure tool.
- If the nudge recipient never swipes back, the liker never learns whether the nudge was delivered.

### How I'd Measure Success

| Metric | Target |
|---|---|
| Mutual-match rate for Crush-flagged likes vs. baseline | ≥ 15 % lift at 90 days |
| 7-day retention for users who sent at least one Crush | ≥ 10 % lift vs. control |
| Opt-out rate for nudge notifications | < 25 % (indicates the feature feels respectful) |
| Support tickets about "who liked me" after a nudge | Near zero (confirms anonymity holds perceptually) |

---

## Feature B — Reveal-on-Match Profile Card with Icebreakers

### Problem

Even after a mutual match, starting a conversation is the hardest part. A blank chat window and a grid of photos give little to go on. The result is that many matches never exchange a single message.

### Feature

During profile setup each user answers **two short prompts** (e.g. *"The last thing that made me laugh out loud…"* / *"My ideal Sunday looks like…"*). These answers are stored but **never shown in the discovery feed**. At the moment of a mutual match, both users' match screens reveal the other person's prompt answers alongside their photos — giving each person something specific and personal to respond to, right away.

A second prompt set ("deep cut" answers) can optionally be unlocked after the first message is exchanged, rewarding the act of reaching out.

### Why Coy Needs It

Coy already does the hardest privacy work: hiding one-sided likes and preventing positional inference. The icebreaker layer builds on that foundation by making the **reward of a match** richer — turning a notification into a genuine conversation starter rather than another notification to deal with later.

### Privacy Fit

- Prompt answers are **never** included in `GET /api/feed` responses. They are attached only to the `match.profile` object returned by `POST /api/swipe` when `matched: true`.
- The timing of the reveal is symmetric: both users see each other's answers at exactly the same moment, independent of who liked first.
- "Deep cut" answers are opt-in and are only exchanged after the first message, so no personal content is surfaced to someone who matched but never engaged.
- No prompt answer appears in `GET /api/matches` — the list view stays minimal.

### How I'd Measure Success

| Metric | Target |
|---|---|
| First-message rate (matches that send ≥ 1 message) | ≥ 20 % lift vs. control cohort with no icebreakers |
| Median time-to-first-message after match | ≥ 25 % reduction |
| Prompt completion rate at signup | > 70 % (indicates perceived value, not friction) |
| User-reported "conversation felt natural" (in-app survey, 1–5) | ≥ 4.0 average |
