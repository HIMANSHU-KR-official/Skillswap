---
description: Run every quality gate for SkillSwap and report pass/fail
---

1. Run `npm run build` and fix every TypeScript error. Do not use `any` or `@ts-ignore` to silence errors.
2. Run `npm test`. If a test fails, fix the ENGINE (never weaken the test).
3. Start the dev server and, with the browser, walk through the 13 self-test scenarios from the
   problem statement using the demo members. For each one report PASS or FAIL with the exact message shown.
4. Check for every member that the wallet integrity line shows "balance = 10 + ledger sum" with a check mark,
   after booking, after cancelling, and after completing.
5. Reload the page after each major action and confirm balances, bookings, ratings and offers persist.
6. Resize to 375px and confirm: no horizontal scroll, bottom navigation works, forms are usable.
7. Open the console and confirm there are no errors or warnings from our code.
8. Print a final table: scenario, result, notes. List any known issues honestly.
