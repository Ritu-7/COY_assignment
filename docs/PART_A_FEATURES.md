# Part A: Two Core Feature Suggestions

## My experience using Coy

I walked through Coy end to end as a new user. Below is what I observed at each step and what it suggested to me as a product.

**1. Phone OTP login.** Sign-up is a single step: phone number and OTP, with no password and no profile to build. That keeps the barrier to entry very low. The number then appears on the "You" screen as read-only (only the first name has a "Change" option), so a mistyped or retired number cannot be corrected in-app.

**2. Adding a crush.** The home screen explains the whole product in three lines (add them, we notify them anonymously, they add you and it's a match), and the value was clear within seconds. "Your crushes" starts at 0/3, with an "Add a crush" row that accepts a phone number or email, plus two free slots. The screen does not show what I should expect after using a slot, such as progress, a status or a timeline.

**3. Email verification.** Email is optional and sits on the "You" screen behind an "Add" button, described as the way for "people who only have your email" to find me. The benefit is real, but it is shown only on that screen. A user who skips it becomes harder to reach and has no prompt to reconsider.

**4. Invite link.** My personal link (`app.getcoy.com/i/...`) with a one-tap "Copy" button is the main way to bring a crush into the app, since a match needs both people on Coy. It sits in settings below the Alerts toggle, far from the home screen where crushes are added.

**5. Extra-slots screen.** "Get more slots" is the fourth row on the home screen, directly under the free slots and before any of them has been used. I explored it without purchasing. Showing the upsell before the free slots are used may be too early to feel relevant.

**6. Chats.** Chats offers All / Matches / Admirers / Crushes filters. For a new user it is empty, and its only action is "Go to Home."

**Overall:** Coy's privacy promise and onboarding are strong. The biggest gap I noticed is the stretch after adding a crush, where a user gets no feedback and no reason to come back. My two suggestions target that stretch and the moment a match happens.

## Product analysis: what sits behind the screens

Beyond the individual screens, these are the product-level dynamics I weighed before choosing my two features.

- **The product only works when both people are on Coy.** Every crush added for someone who has not joined is, in effect, an invitation. Anything that helps that person join (a reminder, a visible invite link) feeds growth directly, so the stretch after adding a crush matters more than the add action itself.
- **Feedback must never leak the other person's state.** The privacy promise is that likes are never revealed unless mutual. Any status that depends on the other side ("joined," "seen," "pending") risks leaking, and can even let someone check whether a phone number or email is registered. My rule for both features: feedback may depend on time and on the user's own actions, never on another person's state.
- **Anonymous notifications are an abuse surface.** They can be used for spam or unwanted contact. Per-recipient caps, a clear block path (the "Blocked" list on the "You" screen is the right foundation) and tightly limited reminders are needed, so I capped Feature A at one reminder per crush.
- **Scarcity helps, up to a point.** Three free slots force users to choose carefully, which suits an intentional product. But with no way to recycle a slot, scarcity turns into a dead end for people whose crush never responds. Slot expiry keeps scarcity while allowing re-use.
- **Identity matching is an edge case worth protecting.** A user can add someone by email while that person signs up with a phone number only. Without a second identifier on the account, the two never connect. This is why optional email matters, and why it deserves a better prompt at the moment it would help.
- **Alert content is itself a privacy surface.** A lock-screen text such as "someone added you" can embarrass a user or reveal information to people nearby. Discreet notification text is a small change with a large trust benefit.

### Alternatives I considered

| Idea | Decision |
|---|---|
| Contact-book sync to suggest crushes | Rejected: it conflicts with the privacy promise and exposes people who never opted in |
| Earn extra slots by inviting friends | Good growth lever; deferred because it needs fraud controls first |
| Discreet lock-screen notifications | Small, valuable; noted as a follow-up |
| Crush slot lifecycle (Feature A) | Chosen: lowest effort, directly addresses post-add drop-off and feeds invites |
| Reveal-on-match profile and icebreakers (Feature B) | Chosen: converts matches into conversations without weakening anonymity |

## Feature A: Crush slot lifecycle and one anonymous reminder

### Problem
After adding a crush, a slot is used and the app gives no sign of progress. The user cannot tell "not seen yet" from "not interested," and the slot stays taken indefinitely.

### Feature
Each crush shows a neutral lifecycle: "Added · 12 days left," then "Expired · slot free." After about 7 days the user can send one optional anonymous reminder to that crush. Slots free themselves after about 30 days.

### Why Coy needs it
Coy's value depends on someone else acting, so users need feedback and a reason to return. Expiring slots keep the list fresh and create a natural moment to reuse a slot or consider buying more.

### Privacy fit
Statuses depend only on elapsed time, never on whether the crush has joined, seen or added the user back. This also stops anyone from learning whether a phone number or email is registered on Coy. The reminder is anonymous and carries no identity.

### Risks and mitigations
- **Reminder feels pushy or enables harassment:** cap at one per crush, make it optional, show recipients an easy "stop reminders" and block option.
- **Slot expiry frustrates users who are waiting patiently:** warn before expiry and allow a one-tap renewal.
- **Countdown creates pressure:** keep the wording neutral ("slot frees on...") instead of urgent.

### How I'd measure success
Day-7 and Day-30 retention for users with at least one crush; share of crushes who sign up after a reminder; crushes added per user per month; slot-to-purchase conversion; reminder opt-out rate.

## Feature B: Reveal-on-match profile card with icebreakers

### Problem
The "You" screen holds only a name, number, email, alerts and an invite link: no photo and no intro. The Chats empty state just says "Go to Home." A match is therefore only a notification, and the chat starts blank.

### Feature
An optional mini-profile (photo, one-line bio, 3 interest tags) visible only after a mutual match. The new chat opens with 2-3 icebreakers based on shared interests.

### Why Coy needs it
It turns a match into a conversation, which is where the product's value lies. A photo and a few details also help users trust that the match is a real person.

### Privacy fit
Nothing is shown to admirers, crushes or non-matches. The profile is optional and the user controls what it contains. Anonymity before a match is unchanged.

### Risks and mitigations
- **Users overshare or post inappropriate content:** keep fields short and structured (bio length cap, tag picker) and add report and block actions.
- **Fake or borrowed photos:** because the card appears only after a match, require a photo only at that point and offer a report path.
- **Empty profiles make icebreakers weak:** fall back to generic prompts and nudge users to complete the card after their first match.

### How I'd measure success
Share of matches that send a first message within 24 hours; messages per match; profile completion rate; match-to-second-message rate.
