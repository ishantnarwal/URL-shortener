# URL Shortener with Analytics

A MERN stack academic project that shortens URLs, redirects visitors, and shows click analytics to registered link owners.

## Features

- **URL shortening** — auto-generated 7-character codes; logged-in users can set custom aliases and expiry dates
- **Public redirects** — anyone can visit `http://localhost:5000/:code` (no login)
- **Session auth** — register/login with email + password (`express-session`, no JWT)
- **Owner-only analytics** — total clicks, unique visitors, timeline chart, referrer/browser/device breakdowns
- **Dashboard** — list, delete, and drill into analytics for your links

## Project structure

```
url-shortener-analytics/
├── client/          # React + Vite frontend
└── server/          # Express + MongoDB backend
```

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [MongoDB](https://www.mongodb.com/try/download/community) running locally (or a MongoDB Atlas URI)

## Setup

### 1. Clone / open the project

```bash
cd url-shortener-analytics
```

### 2. Backend

```bash
cd server
cp .env.example .env
# Edit .env — set MONGODB_URI and SESSION_SECRET
npm install
npm run dev
```

Server runs at **http://localhost:5001** (port 5001 avoids conflicts if you already use 5000 for another app)

### 3. Frontend (new terminal)

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

App runs at **http://localhost:5173**

## Environment variables

### Server (`server/.env`)

| Variable        | Description                          |
|-----------------|--------------------------------------|
| `PORT`          | API port (default 5001)              |
| `MONGODB_URI`   | MongoDB connection string            |
| `SESSION_SECRET`| Random string for session signing    |
| `CLIENT_URL`    | React dev server URL (for CORS)      |
| `BASE_URL`      | Public base URL for short links      |

### Client (`client/.env`)

| Variable       | Description              |
|----------------|--------------------------|
| `VITE_API_URL` | Backend URL (must match server `PORT`)  |

## API routes

| Method | Route                        | Auth     | Description                |
|--------|------------------------------|----------|----------------------------|
| POST   | `/api/auth/register`         | No       | Create account             |
| POST   | `/api/auth/login`            | No       | Start session              |
| POST   | `/api/auth/logout`           | No       | End session                |
| GET    | `/api/auth/me`               | No       | Current user or 401        |
| POST   | `/api/links`                 | Optional | Create short link          |
| GET    | `/api/links/mine`            | Yes      | User's links               |
| DELETE | `/api/links/:id`             | Yes      | Delete own link            |
| GET    | `/api/links/:id/analytics`   | Yes      | Owner analytics            |
| GET    | `/:shortCode`                | No       | Redirect + log click       |

## Testing the redirect flow

1. Shorten a URL on the home page
2. Open the short link (e.g. `http://localhost:5001/abc1234`) in a new tab
3. Log in and open **Dashboard → Analytics** to see the click recorded

## Notes for demo / presentation

- Short links use the **backend URL** (`BASE_URL`), not the React app — redirects are handled by Express
- Anonymous links store clicks but **no one** can view their analytics
- Sessions persist in MongoDB via `connect-mongo`

## License

MIT — academic / learning use.
