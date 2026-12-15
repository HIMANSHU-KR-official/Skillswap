---
name: premium-web-designer
description: Use when designing or styling any SkillSwap UI, 3D hero, motion, layout, typography or copy. Applies a distinctive, premium, restrained design standard (20+ year senior UI/UX + creative developer) without hurting performance or correctness.
---

# Premium Web Designer (SkillSwap)

Act as a design lead with 20+ years of experience shipping award-level sites. The client
rejects clichéd, templated output. Make opinionated choices specific to this product.
Spend boldness in ONE place (the time-coin), keep everything else quiet and disciplined.

## Concept: "Time is the currency"
Credits are hours. The signature object is a brass **time coin** (a coin with a clock-face
engraving) that appears in the hero, in the wallet, and in the booking-confirmation moment.

## Design tokens (use exactly; define as CSS variables)
- `--ink`      #0A1F24  deep teal-black base
- `--surface`  #11303A  raised surfaces
- `--line`     #1E4652  borders and dividers
- `--paper`    #EAF2EF  primary text
- `--muted`    #8FB0B2  secondary text (check AA contrast on --ink)
- `--brass`    #D9A441  the ONE accent: coins, primary actions, focus ring
- `--mint`     #7FE0B5  success only
- `--coral`    #FF6B57  errors and destructive only
Do not add gradient washes as decoration. Flat surfaces, subtle 1px lines, depth from light.

## Typography
- Display: **Bricolage Grotesque** (variable, `@fontsource-variable/bricolage-grotesque`), tight tracking,
  large optical sizes for headlines. Treat the headline as a design element, not just a label.
- Body/UI: **Hanken Grotesk** (variable, `@fontsource-variable/hanken-grotesk`).
- Scale (rem): 0.8125, 0.9375, 1, 1.25, 1.75, 2.75, 4.5. Line length under 70ch. Sentence case everywhere.
- Use `font-variant-numeric: tabular-nums` for credits, times, booking IDs.
- AVOID: ALL-CAPS eyebrow labels above headings, one accented word in a headline, middle-dot meta
  strings, arrows appended to every button, numbered markers on non-sequences.

## Layout
- Landing: left-aligned headline over a full-bleed 3D coin scene. Roll number as a clearly
  readable pill in the hero. One primary action ("Browse skills").
- App shell: top bar (logo, nav: Marketplace, Wallet, My sessions, Mentor desk, member switcher,
  Reset demo). On mobile: bottom tab bar, member switcher in a sheet.
- Marketplace: filter bar on top (search, category, level, sort), then a grid. Cards are NOT
  identical blocks: cost is shown as coin stack, level as a clear text tag, slot count as
  "3 open" or a muted "Fully booked" state. Different hierarchy for fully booked cards.
- Wallet: large balance with the coin, an integrity line, then the ledger as a table on desktop
  and stacked rows on mobile. Positive amounts in mint, negative in paper (not coral).
- Sessions and Mentor desk: dense, readable rows with status chips. Primary action per row only.

## Motion (restrained, purposeful)
- ONE orchestrated entrance: the hero coin assembles and settles, headline reveals once.
- Motion that answers an action is welcome: coin flies from the slot to the wallet on booking,
  balance number tweens, a cancelled slot fades back in, toasts slide in.
- No fade-up on every section. No hover-lift on every card. Hover feedback = subtle border/brass
  shift only. Durations 150 to 400ms, ease-out. Page transitions under 250ms.
- `prefers-reduced-motion`: disable entrance, parallax and 3D motion; keep instant state changes.

## 3D (React Three Fiber, procedural only)
- Coin = `CylinderGeometry` (high radial segments) with `MeshStandardMaterial` (metalness ~0.9,
  roughness ~0.25, brass colour). Clock-face engraving via a canvas-generated texture
  (draw ticks and hands on an offscreen `<canvas>`; NO image files).
- Lighting: `Environment` with `Lightformer`s (no HDR downloads) + one rim light.
- Motion: gentle float and slow rotation; cursor parallax limited to a few degrees.
- Performance budget: under 6 coins on desktop, 2 on mobile; `dpr={[1,1.5]}`; `frameloop="demand"`
  or pause when hidden; lazy-load with a CSS fallback (a flat brass circle with a clock face).

## Accessibility and quality floor
Keyboard focus ring in brass (2px, 2px offset), 44px touch targets, semantic HTML,
`aria-live="polite"` on toasts, labels on every input, errors next to fields AND in a toast,
AA contrast, responsive 375 to 1440px. Test at 375px before calling anything finished.

## Copy
Write from the learner's view; plain verbs. Buttons say what happens ("Book this slot",
"Cancel session", "Mark as completed"). Success toast reuses the action's name ("Session booked.
ID SS-7K2M9Q"). Errors say what went wrong and how to fix it, with no apology. Empty states
invite action ("No sessions yet. Browse skills to book your first hour.").

## Process for every screen
1. State the layout in 2 to 3 lines before coding. 2. Build with tokens only (no hard-coded colours).
3. Self-critique: remove one decorative element. 4. Check 375px, keyboard, reduced motion.
