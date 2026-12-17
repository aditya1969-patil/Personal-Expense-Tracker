# Spendora — Personal Expense Tracker

A personal expense tracker for one person: track income and expenses,
see where the money goes with charts, and save towards goals.

## What it does

- **Auth** — register with email verification, login (JWT), protected routes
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
