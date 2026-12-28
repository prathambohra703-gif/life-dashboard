# Trading snapshot: the shared record format

The practice app on the Mac sends this one record. The dashboard reads it on Money, Trading. Both sides use this file.

```json
{
  "v": 1,
  "at": 1798520400000,
  "pricesTo": "2026-12-29T11:14",
  "lateMinutes": 0,
  "error": null,
  "practice": {
    "start": "2026-12-29", "end": "2027-01-25",
    "total": {"trades": 2, "wins": 1, "beforeCosts": -1230, "costs": 1180, "profit": -2410, "worstDrop": 3650},
    "strategies": [
      {"name": "Opening range breakout", "status": "Waiting for a signal", "open": false,
       "trades": 1, "wins": 0, "profit": -3650}
    ],
    "days": [{"date": "2026-12-29", "trades": 1, "profit": -3650}]
  },
  "paper": {"value": 1000, "cash": 1000, "units": 0, "nextMorning": "none", "lastDate": "2026-12-28"},
  "equity": {"dates": ["2027-01-27", "2027-04-27", "2027-07-27", "2027-10-27"], "amount": 1250, "stopPercent": 30},
  "growwPlanRenews": "2027-01-28"
}
```

## Notes

- Field names are fixed. The values are examples only and must never be shown in the app.
- `at` is in milliseconds.
- All money is in rupees.
- `profit` is after costs and counts finished trades only.
- `worstDrop` is a positive number.
- `nextMorning` is `none`, `buy` or `sell`.
- `growwPlanRenews` is approximate.

## Sending rules

- The server merges top-level fields and keeps any field that is left out. So always send `error` (`null` when fine), or an old error stays.
- On an error send only `v`, `at`, `lateMinutes` and `error`. Leave the result fields out (do not send `null`), so the last good numbers stay.
- `practice`, `paper` and `equity` are each replaced whole, so send each one complete.
- `status` and `error` are plain words: no market prices, keys, account numbers, file paths or stack traces.
- Dates are India dates.
- Request body: `{action:'put', email, col:'meta', id:'trading', data}` with the header `x-app-secret`, to the existing `remind` function. The secret stays out of files in any repo.
