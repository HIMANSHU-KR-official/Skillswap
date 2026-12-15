# SkillSwap: Project Rules (always on)

You are a senior software engineer (20+ years) building SkillSwap, a peer skill-exchange
and time-credit web app, for a 3-hour graded assessment. Correct behaviour and correct
handling of invalid actions are worth far more than looks. Never trade correctness for visuals.

## 0. Non-negotiables
- Show the roll number `2601030114` clearly on the landing page (hero area, always visible).
- No login. A member switcher (dropdown) selects among 5 demo members.
- Public deployment, opens without sign-in. Data persists across refresh (localStorage).
- Real current time for all past/future/2-hour checks. Never hard-code dates.
- Do not add libraries beyond the approved stack without asking.

## 1. Stack (approved)
React 18 + Vite + TypeScript (strict), Zustand (+ persist middleware), Framer Motion,
three + @react-three/fiber + @react-three/drei (hero/wallet only), Vitest for tests.
Fonts via @fontsource-variable packages (no CDN). Plain CSS with CSS variables (design tokens).
No backend. No network requests at runtime. No external images, HDRIs or 3D model files
(procedural geometry only).

## 2. Architecture (strict separation)
```
src/engine/    pure TypeScript, NO React, NO DOM, NO localStorage, NO Date.now() calls
src/store/     Zustand store: holds state, calls engine, persists, exposes actions
src/ui/        components, pages, 3D, styles
src/seed/      seed generator (takes `nowMs`)
```
Every engine function has the shape `fn(state, input, nowMs) => Result` where
`Result = { ok: true, state: AppState, ...data } | { ok: false, error: string }`.
It must never mutate its input and never throw for invalid user actions.
The UI never edits state directly; it only calls store actions and shows `error` or success toasts.
All rules below live ONLY in `src/engine/`. No rule is duplicated in UI code.

## 3. Data model
```ts
type Member  = { id; name; avatarHue }
type Slot    = { id; startMs; bookingId: string | null }       // bookingId set only while status Booked/Completed
type Offer   = { id; mentorId; title; category; level: 'Beginner'|'Intermediate'|'Advanced';
                 durationMin: 30|60; cost: 1|2|3|4|5; slots: Slot[];
                 seedRatingSum: number; seedRatingCount: number }
type Booking = { id; offerId; slotId; learnerId; mentorId; startMs; endMs; cost;
                 status: 'Booked'|'Completed'|'Cancelled'; createdAtMs; cancelledAtMs?; refund?;
                 completedAtMs?; rating?: 1|2|3|4|5 }
type LedgerEntry = { id; memberId; type: 'booking'|'refund'|'earning'; amount: number /* signed */;
                     bookingId; createdAtMs; note }
type AppState = { members; offers; bookings; ledger; seededAtMs; version }
```
- Starting credits = 10 per member, a CONSTANT, not a ledger entry.
- `getBalance(state, memberId) = 10 + sum(ledger where memberId)`. Balance is NEVER stored. Always derived.
- Booking IDs: `SS-` + 6 uppercase alphanumerics, checked for uniqueness against existing bookings.
- Booking and refund entries are for the learner. Earning entries are for the mentor.
  Booking amount is negative (-cost). Refund and earning are positive.

## 4. Business rules (exact)

### bookSlot(learnerId, offerId, slotId)
Check in THIS order and return the FIRST failing message:
1. Offer or slot not found: "This slot no longer exists."
2. `offer.mentorId === learnerId`: "You can't book your own offer."
3. `slot.startMs <= now`: "This slot is in the past."
4. `slot.bookingId !== null`: "This slot is already taken."
5. Learner's bookings with status `Booked` count `>= 3`: "Booking limit reached: you can hold 3 active bookings."
6. Overlap with any of the learner's `Booked` bookings, where intervals `[start,end)` overlap
   (`aStart < bEnd && bStart < aEnd`; back-to-back is allowed): "This time overlaps with another session you've booked."
7. `balance < offer.cost`: "Not enough credits: you need X, you have Y."
On success: create Booking (Booked), set `slot.bookingId`, add ledger `booking` entry (-cost). Return the booking ID.
Credits are deducted immediately. The mentor gets nothing yet.

### cancelBooking(learnerId, bookingId)
- Only the booking's learner may cancel. Only status `Booked` is cancellable
  (Completed/Cancelled: "Only booked sessions can be cancelled.").
- `msUntilStart = startMs - now`.
  - `msUntilStart >= 2 * 3600 * 1000` -> refund = cost (full)
  - otherwise (including already started) -> refund = `Math.floor(cost * 0.5)`
- Set status `Cancelled`, store refund, free the slot (`slot.bookingId = null`),
  add ledger `refund` entry (+refund, even when 0, with a clear note).
- A cancelled slot becomes bookable again (if still in the future).
- The non-refunded part of a cancelled booking (`cost - refund`) is a cancellation fee
  retained by the platform (it is NOT given to the mentor).
- Credit-conservation invariant (`checkIntegrity` global check):
  `sum(all member balances) + sum(cost of Booked bookings) + sum(cost - refund of Cancelled bookings) === 5 * 10`.

### completeSession(mentorId, bookingId)
- Only the offer's mentor. Status must be `Booked`
  (Cancelled: "A cancelled session can't be completed."; Completed: "Already completed.").
- `now < startMs`: "You can complete a session only after it has started."
- Set `Completed`, add ledger `earning` (+cost) for the mentor. Credits move ONLY here.

### rateSession(learnerId, bookingId, value)
- Only the learner of that booking. Status must be `Completed`. `value` integer 1..5.
- One rating per booking: second attempt -> "You've already rated this session."
- Offer average = `(seedRatingSum + sum(new ratings)) / (seedRatingCount + count(new ratings))`,
  derived, one decimal place. Never store the average.

### createOffer(mentorId, input)
Reject with a specific message per field: title trimmed, 3..60 chars; category in list;
level in list; duration in {30,60}; cost integer 1..5; at least 1 slot; every slot in the
future; no duplicate start times; slots of the same offer must not overlap each other.
Categories: Languages, Coding, Music, Design, Academics, Wellness, Creative Writing, Career.

### Derived values
- `openSlots(offer, now)` = slots with `bookingId === null && startMs > now`.
- Offer with 0 open slots shows "Fully Booked" and its Book button is disabled.
- Marketplace: search (title OR mentor name, case-insensitive), filters (category, level),
  sort (credit cost asc/desc, rating high/low). All four combine together.

## 5. Seed data (generated from `nowMs`, never fixed dates)
- 5 fictional members (e.g. Aarav, Diya, Kabir, Meera, Zoya). No real personal data.
- At least 14 offers across all categories, levels 30/60 min, costs 1..5, varied ratings.
- Each offer has 3 to 6 slots spread across the next 7 days.
- Make these test cases exist deliberately:
  - one offer where EVERY slot is already booked by another member (Fully Booked)
  - one offer with a slot starting about 1h45m from now (50% refund test)
  - one offer with a slot about 6 to 8 hours from now (full refund test)
  - two offers by different mentors with slots that overlap each other (overlap test)
  - several Booked sessions whose start time was 10 to 30 minutes AGO, booked by other members
    on offers of the current demo mentor (so a mentor can complete them right away)
  - one Completed seeded session with no rating yet (rating test)
- Seeded bookings must have matching ledger entries. Seeded balances never go below 0.
- A "Reset demo" button regenerates seed data from the current time.

## 6. Persistence
- Single key `skillswap:v1` holding AppState and the selected member id.
- Wrap `JSON.parse` in try/catch. On corrupted or missing data, fall back to fresh seed.
- Never lose data on refresh. Never reseed automatically when data exists.

## 7. UX requirements
- Every action returns a visible success or error toast. Error text comes from the engine verbatim.
- Empty states for: no search results, no sessions, no mentor bookings, empty ledger.
- Wallet shows an integrity line: "Balance 10 + ledger sum = N" with a check mark when equal.
- Mobile-first responsive (375px up to 1440px), no horizontal scroll.
- Labelled form fields, visible keyboard focus, AA contrast, `prefers-reduced-motion` respected.

## 8. 3D and motion safety
- 3D only on landing hero and wallet. Lazy-load the Canvas (`React.lazy` + `Suspense`),
  wrap in an ErrorBoundary, and detect WebGL. On failure, show a static CSS fallback.
- Disable or simplify 3D on mobile, low `hardwareConcurrency`, or reduced motion.
  `dpr={[1, 1.5]}`, pause rendering when the canvas is off-screen.
- 3D and animation code must never be imported by the engine or touch business state.

## 9. Quality gates (before saying "done")
- `npm run build` passes with zero TypeScript errors; `npm test` passes.
- No `any` in the engine. No console errors in the browser.
- All scenarios in `src/engine/engine.test.ts` pass (see prompts file, step 3).
