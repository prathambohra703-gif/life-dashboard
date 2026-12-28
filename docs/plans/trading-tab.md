# Trading tab in Money: plan

Read-only summary of a separate practice app. Data arrives as one record, `meta/trading`, written by the existing `remind` function
(`action: put`) and pulled by normal sync. Checked 28 Dec 2026: `put` allows col `meta`, `service_put` merges, `pull_records` returns it. No SQL change.

## Files
- `docs/TRADING_SNAPSHOT.md` (new): the shared format, plus the sending rules below.
- `app/ui/trading.js` (new): exposes `window.tradingView()` -> `{hero, body}`. Owns its CSS and all parsing. Include it the way the other app/ui files are included (index.html, sw.js list, tools/build.py).
- `app/ui/money.js`: tab `['trading','Trading']` after Gambling, before Manage. On that tab the hero is the trading hero, NOT safe to spend. Everything else is unchanged.
- `app/ui/search.js`: a "Trading" place entry. `app/sw.js`: bump V.
- `tools/tests/test_trading.py` (new), registered in tools/run_tests.py.

## Sending rules to document (the format itself is unchanged)
- `service_put` merges top-level fields and keeps any field that is left out. So always send `error` (null when fine), or an old error stays.
- On an error send only `v`, `at`, `lateMinutes`, `error`. Leave the result fields out (do not send null) so the last good numbers stay.
- `practice`, `paper` and `equity` are each replaced whole, so send each one complete.
- `status` and `error` are plain words: no market prices, keys, account numbers, file paths or stack traces.
- Dates are India dates. Request body: `{action:'put', email, col:'meta', id:'trading', data}` with header `x-app-secret`. The secret stays out of files in any repo.

## Screen order
1. Hero (secHero): eyebrow "Money · Trading", title "Practice result after costs", number, sub "N finished trades · 3 of 20 weekdays", chip "Pretend money". Practice over: chip "Practice finished". Before the start: chip "Starts 29 Dec" (from the record).
2. subNav and the existing Hide amounts button. Then always, in every state, the exact warning text from the request.
   Then notices, if any: error, old record, late prices.
3. Calendar card, Mon to Fri, whole weeks covering start to end. Days outside the range are muted. Result after costs per day; today outlined (India date).
   No entry: future = blank; closed day covered by the record (day 15:30 IST <= `at`) = "No trades"; closed day not covered = "No update".
4. Strategies card: name, status, trades, result after costs.
5. Costs: statRow of before costs, costs, after costs.
6. Equity plan: four-step bar, next date (>= today) highlighted; past = "Date passed" (never say bought). "₹X each", "N% stop", from the record.
7. Daily paper account: value and next morning (none = "Nothing planned", buy = "Pretend buy planned", sell = "Pretend sell planned").
8. "Updated <time>", with the day when it is not today.

## Rules
- Time logic uses India time (UTC+5:30) whatever the device's zone. Weekday finished = before today, or today from 15:30.
- Old record: Mon-Fri 9:15-15:30 IST and `at` over 30 minutes old -> "Last update <time>. The Mac may be asleep."
- Money: every number guarded (missing or not finite = "—", never NaN or ₹0). Negative = "−₹1,230". With Hide amounts on, show only "₹ ••••" with no sign and no red/green tone.
- Any field can be missing, null or the wrong type. A missing section is left out or shows "—". tradingView is wrapped so a fault shows one plain line and Money still works.
- Escape every string; cap status and error length.
- No numbers from the plan in code: amounts, dates, names all come from the record. Nothing outside trading.js reads `meta/trading`.
- No market prices, order buttons, links to a broker, advice, calendar entries, deadlines or reminders. No call to 127.0.0.1.
- Existing look: sage/dark tokens, Cormorant + Figtree, .card, statRow, subNav. Works in light and dark, no sideways page scroll at 390.
- Money tab re-renders when the record changes.

## Acceptance
- Tests: no record (exact text), normal, old record (and not on a weekend or after 15:30), late prices, error with and without numbers, losing month, practice over, missing/null/wrong-type fields, hostile strings, hide amounts, a device in another time zone.
- Isolation test: compare safeSpend, monthSpend, net worth, owed totals, account balances, month-end card, Overview/Spending/Manage HTML, and the published reminders and calendar documents, before and after a very large pretend profit and loss. All identical.
- Full existing suite: no new failures. audit.py small 0 and scrollWidth 390; contrast.py 0.
- Screenshots at 390 and 1366 (made-up data, never committed).
