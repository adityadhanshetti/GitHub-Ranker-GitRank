# GitRank

Developer ranking platform. Users sign in with GitHub (via Clerk), GitRank syncs their activity, scores it with a transparent engine, and ranks them on global, weekly, monthly and category leaderboards.

## Run it

```powershell
cd backend; npm install; copy .env.example .env; npm run dev
cd frontend; npm install; copy .env.example .env; npm run dev
```

With no `MONGODB_URI` and no Clerk keys the API starts an in-memory MongoDB (first run downloads the mongod binary, about 900 MB), seeds 42 demo developers, and the frontend offers a demo sign-in as any seeded developer. Demo auth is disabled when `NODE_ENV=production`.

## Real GitHub sign-in

1. Create a Clerk app, enable the GitHub social connection and add the `read:user` scope.
2. Set `CLERK_SECRET_KEY` and `CLERK_PUBLISHABLE_KEY` in `backend/.env`, and `VITE_CLERK_PUBLISHABLE_KEY` in `frontend/.env`.
3. Set `MONGODB_URI` to a real MongoDB. `npm run seed` loads demo data into it (tagged `isDemo`).
4. For webhooks, point a GitHub webhook at `POST /api/webhooks/github` with the secret in `GITHUB_WEBHOOK_SECRET`. Signatures are verified.

The user's GitHub OAuth token is read from Clerk on the server at sync time. It is never stored or sent to the browser.

## Scoring

Weights, daily caps and rules live in `backend/src/config/scoring.js` (override with `SCORING_OVERRIDES` or `PATCH /api/admin/scoring`). The engine is a pure function in `services/scoring/engine.js` with tests: `npm test`.
