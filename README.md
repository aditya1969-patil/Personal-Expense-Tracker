# Spendora — Personal Expense Tracker

A personal expense tracker for one person: track income and expenses,
see where the money goes with charts, and save towards goals.

## What it does

- **Auth** — register with email verification, login (JWT), Continue with
  Google, protected routes
- **Income & expenses** — add, list, edit, delete; categories; date-wise sorting
- **Dashboard** — total income, total expense, remaining balance, recent
  transactions, monthly/yearly charts
- **Goals** — create savings goals, add savings, track progress
- **Transaction history** — sort, filter, paginate

## Project structure

```
client/   React 19 + Vite frontend (Bootstrap, Chart.js)
server/   Express 5 + Mongoose backend (MongoDB)
```

## Local setup

### 1. Server

```bash
cd server
npm install
cp .env.example .env   # then fill in your own values (see below)
npm start              # runs on http://localhost:5000
```

### 2. Client

```bash
cd client
npm install
npm run dev            # runs on http://localhost:5173
```

### Environment variables (server/.env)

Copy `server/.env.example` to `server/.env` and set:

| Variable | What it is |
| --- | --- |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random string for signing login tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `BASE_URL` | Backend URL, e.g. `http://localhost:5000` |
| `FRONTEND_URL` | Frontend URL, e.g. `http://localhost:5173` |
| `EMAIL_SERVICE` | `gmail` |
| `EMAIL_USER` | Gmail address used to send verification emails |
| `EMAIL_PASS` | Gmail **app password** (never your Gmail login password) |
| `NODE_ENV`, `PORT` | `development`, `5000` |
| `GOOGLE_CLIENT_ID` | Google OAuth Web client ID (optional, see below) |

## Continue with Google (optional)

Google sign-in works only after you create an OAuth client ID. Until then
the button stays hidden and the API endpoint returns 503 — nothing breaks.
No client secret is needed for this flow.

**You (the account owner) need to do this once in Google Cloud Console:**

1. Go to <https://console.cloud.google.com> and create/select a project.
2. **APIs & Services → OAuth consent screen**: choose **External**, fill in
   the app name (Spendora) and your email, save. (While the app is in
   "Testing" mode, add your own Google account under **Test users**.)
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**,
   application type **Web application**.
4. Under **Authorized JavaScript origins** add every origin the site runs on:
   - `http://localhost:5173` (local development)
   - your production frontend URL (e.g. `https://your-app.vercel.app`)
   No redirect URI is needed for this button flow.
5. Copy the generated **Client ID** (it ends in
   `.apps.googleusercontent.com`) into **both** places:
   - `server/.env` → `GOOGLE_CLIENT_ID=<client id>`
   - `client/.env` → `VITE_GOOGLE_CLIENT_ID=<client id>`
     (see `client/.env.example`; rebuild/redeploy the client after changing)
6. Restart the server. The **Continue with Google** button now appears on
   the Login and Register dialogs.

## PWA (installable app + offline entries)

Spendora is a Progressive Web App (vite-plugin-pwa / Workbox):

- **Install:** on Android/Chrome an "Install App" banner appears; on iPhone
  Safari use Share -> "Add to Home Screen". The app then opens standalone
  from the home-screen icon.
- **Offline:** the app shell is precached and the last-seen API data is
  runtime-cached (NetworkFirst), so the app opens and shows your data
  without network. An offline banner shows while you are offline.
- **Offline entries:** income/expense added offline is queued on the device
  (localStorage outbox, shown as "Pending sync" in History and counted in
  Dashboard totals) and synced in order when you are back online or reopen
  the app. Each entry carries a `clientId`; the server dedupes on
  (user, clientId), so retries never double-create a transaction. If the
  session has expired, sync pauses (queue kept) until you log in again.
- **Goals** (add goal / add saving) are online-only for now.
- **Updates:** the service worker auto-updates silently on the next load
  after a new deploy. Service worker registers only in production builds,
  and install/offline behaviour needs HTTPS (the deployed site).
- No push notifications (would need server push keys; out of scope).

## ⚠️ SECURITY — secrets in git history must be rotated

An old `server/.env` file was committed to this repository's git history.
Removing it from tracking does **not** erase it from history, so every
secret that was in it must be treated as compromised and rotated:

1. **MongoDB** — in MongoDB Atlas, change the database user's password
   (or delete that user and create a new one) and update `MONGO_URI`.
2. **JWT secret** — generate a new long random `JWT_SECRET`. All existing
   login tokens will stop working and every user will need to log in again.
3. **Gmail app password** — revoke the old app password in your Google
   account and create a new one for `EMAIL_PASS`.

Until these are rotated, anyone who cloned the public repository can read
the old values from git history.

## Deploy (free tier: Vercel + Render + MongoDB Atlas)

Order matters: **database → backend → frontend → wire URLs → redeploy.**
Secrets go straight into the Render/Vercel dashboards — never into git.
Use NEW secret values (see SECURITY section above): new Mongo password,
new JWT secret, new Gmail app password.

### 1. MongoDB Atlas (database)
1. Create a free **M0** cluster (any region near you, e.g. Mumbai/Singapore).
2. Database Access → add a database user with a **new strong password**.
3. Network Access → allow `0.0.0.0/0` (Render free tier has no fixed IP).
4. Copy the connection string (`mongodb+srv://...`) — this is `MONGO_URI`.

### 2. Render (backend)
1. New → **Blueprint** → select this repo. Render reads `render.yaml`
   (service `spendora-api`, root `server`, free plan).
   Manual alternative: New Web Service, root directory `server`,
   build `npm install`, start `npm start`.
2. Fill env vars when prompted:

   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | Atlas connection string (step 1) |
   | `JWT_SECRET` | new long random string |
   | `JWT_EXPIRES_IN` | `7d` |
   | `EMAIL_SERVICE` | `gmail` |
   | `EMAIL_USER` | your Gmail address |
   | `EMAIL_PASS` | **new** Gmail app password |
   | `FRONTEND_URL` | Vercel URL from step 3 (fill after, then redeploy) |
   | `BASE_URL` | this Render service URL, e.g. `https://spendora-api.onrender.com` |
   | `GOOGLE_CLIENT_ID` | OAuth Web client ID (optional, step 4) |

3. Deploy, then open `https://<service>.onrender.com/api/health` —
   must return `{"status":"ok"}`. (Free tier sleeps when idle; first
   request after sleep takes ~30-60s. That is normal, not a bug.)

### 3. Vercel (frontend)
1. Add New Project → import this repo → **Root Directory: `client`**
   (framework Vite is auto-detected; `client/vercel.json` handles SPA
   rewrites and PWA cache headers).
2. Environment variables:

   | Variable | Value |
   |---|---|
   | `VITE_API_URL` | `https://<service>.onrender.com/api` |
   | `VITE_GOOGLE_CLIENT_ID` | same client ID as server (optional) |

3. Deploy and copy the production URL, e.g. `https://spendora.vercel.app`.

### 4. Wire the URLs together (do not skip)
1. Render → set `FRONTEND_URL` = Vercel URL (no trailing slash needed;
   comma-separate if you add a custom domain) → **redeploy backend**.
   Without this, the browser blocks API calls (CORS).
2. Google Cloud Console → your OAuth Web client → Authorized JavaScript
   origins → add the Vercel URL (keep `http://localhost:5173` for local dev).
3. If you changed any `VITE_*` var, redeploy the Vercel project too
   (Vite bakes env vars in at build time).

### 5. Smoke test (in this order)
- [ ] Open Vercel URL → landing page loads, refresh on `/login` works
- [ ] Register → verification email arrives → link verifies → login works
- [ ] Add income + expense → dashboard totals and monthly chart correct
- [ ] Create a savings goal → add saving → progress updates
- [ ] Continue with Google → lands on dashboard (if configured)
- [ ] Phone Chrome → Install App prompt → app installs, opens standalone
- [ ] Airplane mode → add expense → "Pending sync" → online → syncs once
- [ ] Forgot password → reset email → new password login works
