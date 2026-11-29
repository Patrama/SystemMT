# System-MT

Worker portal for tasks, attendance, and proof of work. The UI talks to the existing gateway at `https://mts-phi.vercel.app` (Vercel → Google Apps Script + published tasks CSV).

## Run

```bash
npm install
npm run dev
```

Dev server listens on `0.0.0.0:8080`.

## What lives where

- `src/config/portal.ts` — gateway URL, office geo, timeouts, field names
- `src/lib/portal/` — API client, session store, geo, upload
- `src/components/portal/` — login, tasks, attendance, shell
- `src/routes/` — `/login`, `/tasks`, `/attendance`

Sign in with the same user ID and PIN as the current portal. Session is 8 hours. A failed task refresh keeps the last list. Check-in/out shows the server's GMT+7 time.
