# Shelf

A one-page reading shelf used to demo Port's sandbox agent. It has no dependencies.

```bash
node --test
node src/server.mjs
```

The page is `http://127.0.0.1:3000/`.

## API

- `GET /api/price?cents=2000&percent=25` returns `{"cents":1500}`, the price in cents after the percent discount (rounded to whole cents).
- `GET /api/due?from=2026-11-11&days=3` returns `{"date":"2026-11-14"}`, the due date `days` days after `from`.
