# URL Shortener with Analytics — Beginner's Guide

## What is this project?

It's a web app that turns long URLs into short links (like `bit.ly`) and shows you
**who clicked them** — which browser, device, referrer, and a click timeline.

---

## Big-Picture Architecture

```
┌──────────────────────┐     HTTP (JSON)      ┌──────────────────────┐
│   React Frontend     │ ◄──────────────────► │   Express Backend    │
│   (client/)          │  with session cookie  │   (server/)          │
│   Port 5173          │                       │   Port 5001          │
└──────────────────────┘                       └────────┬─────────────┘
                                                        │
                                                        │ Mongoose
                                                        ▼
                                               ┌──────────────────┐
                                               │    MongoDB        │
                                               │  (database)      │
                                               └──────────────────┘
```

- **Frontend** (React + Vite): The UI you see in the browser. Talks to the backend
  via HTTP requests. Runs on port 5173 in development.
- **Backend** (Express): The API server. Handles login, link creation, redirects,
  and analytics. Runs on port 5001.
- **Database** (MongoDB): Stores users, links, and every click event as
  documents (like rows, but JSON-shaped).

---

## Folder Structure Explained

```
url-shortener-analytics/
├── client/                  # React frontend
│   ├── src/
│   │   ├── pages/           # Each page = one screen
│   │   │   ├── Home.jsx         # Shorten a URL (main page)
│   │   │   ├── Login.jsx        # Login form
│   │   │   ├── Register.jsx     # Create account
│   │   │   ├── Dashboard.jsx    # List your links + click counts
│   │   │   └── Analytics.jsx    # Charts for one link
│   │   ├── components/      # Reusable pieces
│   │   │   ├── Navbar.jsx       # Top navigation bar
│   │   │   └── ProtectedRoute.jsx  # Blocks pages if not logged in
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # Tracks login state everywhere
│   │   ├── api/
│   │   │   └── axios.js         # How frontend talks to backend
│   │   ├── App.jsx           # Route definitions (which URL → which page)
│   │   └── main.jsx          # Starting point of the React app
│   ├── .env                  # Environment variables for frontend
│   └── package.json          # Frontend dependencies
│
├── server/                  # Express backend
│   ├── index.js             # Server entry point — wires everything together
│   ├── config/
│   │   └── db.js            # Connects to MongoDB
│   ├── models/              # Database schemas (shapes of data)
│   │   ├── User.js              # User accounts
│   │   ├── Link.js              # Shortened URLs
│   │   └── Click.js             # Each click event
│   ├── controllers/         # The actual logic for each route
│   │   ├── authController.js    # Register, login, logout
│   │   ├── linkController.js    # Create link, list links, delete, redirect
│   │   └── analyticsController.js  # Get chart data for a link
│   ├── routes/              # Maps URLs to controllers
│   │   ├── authRoutes.js
│   │   └── linkRoutes.js
│   ├── middleware/
│   │   └── auth.js          # "Require login" gatekeeper
│   ├── utils/               # Helper functions
│   │   ├── generateShortCode.js  # Random 7-char code
│   │   ├── parseUserAgent.js     # "Chrome", "Firefox", "Mobile" etc.
│   │   ├── parseReferrer.js      # "Google", "Facebook" etc.
│   │   └── hashIp.js             # One-way hash of visitor IP (privacy)
│   ├── .env                 # Environment variables for backend
│   └── package.json         # Backend dependencies
│
└── README.md                # The original docs
```

---

## Step-by-step: What happens when someone uses the app

### 1. You create a short link

**Frontend**: You paste `https://very-long-url.com/page` on the Home page and click
"Shorten URL". The React code sends a POST request to `/api/links`.

**Backend**: `linkController.createLink()` runs:
1. Validates the URL is real
2. Generates a random 7-character code (e.g. `aB3xK9m`)
3. Saves `{ longUrl, shortCode: "aB3xK9m" }` to the `Link` collection in MongoDB
4. Sends back `{ shortUrl: "http://localhost:5001/aB3xK9m" }`

**Frontend**: Shows the short link with a Copy button.

### 2. Someone visits the short link

They type `http://localhost:5001/aB3xK9m` in their browser.

**Backend** (the redirect route `GET /:shortCode`):
1. Looks up `aB3xK9m` in the Link collection
2. Logs a Click document with:
   - Which link was clicked
   - Timestamp
   - Referrer (e.g. "Twitter", "Google", "Direct")
   - Browser (from User-Agent header)
   - Device type (Mobile/Desktop/Tablet)
   - Hashed IP (for unique visitor counting — we never store the real IP)
3. Sends an HTTP 302 redirect to the original long URL

The visitor never sees any UI — they get immediately forwarded.

### 3. You check the analytics

**Frontend**: You go to Dashboard → click "Analytics" on a link.

**Backend**: `analyticsController.getLinkAnalytics()` runs 6 MongoDB queries in
parallel:
- Total click count
- Clicks per day (for the timeline bar chart)
- Referrer breakdown (pie chart)
- Browser breakdown (bar chart)
- Device breakdown (pie chart)
- Unique visitors (distinct IP hashes)

**Frontend**: Renders the 4 charts using Recharts.

---

## How Authentication Works (No JWTs!)

This project uses **session-based auth** stored in MongoDB:

1. You submit email/password → backend hashes the password with bcrypt and
   saves it. A session record is created in MongoDB (`connect-mongo`).
2. A cookie named `connect.sid` is sent to your browser.
3. On every subsequent request, the browser automatically sends the cookie
   → backend looks up the session → knows who you are.
4. The `server/middleware/auth.js` just checks `if (!req.session.userId)` and
   returns 401 if missing.

Session lasts 14 days by default.

---

## How to Run It

### Prerequisites (install first)
- **Node.js** (version 18+) — download from https://nodejs.org
- **MongoDB** — either:
  - Install locally: https://www.mongodb.com/try/download/community
  - Or use a free cloud MongoDB Atlas instance

### Step 1: Start MongoDB
If installed locally, just run:
```
mongod
```
Or start the MongoDB service from Services panel.

### Step 2: Backend
Open a terminal in the `server/` folder:
```
cd server
npm install
npm run dev
```
You should see: `Server running on http://localhost:5001`

### Step 3: Frontend
Open a **second** terminal in the `client/` folder:
```
cd client
npm install
npm run dev
```
You should see: `http://localhost:5173`

Now open `http://localhost:5173` in your browser.

### To test the redirect:
1. Shorten a URL on the home page
2. Copy the short link (it looks like `http://localhost:5001/abc1234`)
3. Paste it in a new browser tab

---

## Tech Stack at a Glance

| Layer       | Technology                | Purpose                         |
|-------------|---------------------------|---------------------------------|
| Frontend    | React 18                  | UI framework                    |
|             | Vite 5                    | Dev server + bundler            |
|             | React Router 6            | Page navigation                 |
|             | Axios                     | HTTP requests to backend        |
|             | Recharts                  | Charts (bar, pie)               |
| Backend     | Express 4                 | HTTP server + routing           |
|             | Mongoose 8                | Talk to MongoDB                 |
|             | express-session           | Session management              |
|             | connect-mongo             | Store sessions in MongoDB       |
|             | bcryptjs                  | Hash passwords                  |
|             | ua-parser-js              | Parse browser/device from UA    |
|             | validator                 | URL validation                  |
| Database    | MongoDB                   | Document database               |

## Key Design Decisions

1. **No build step for deployment**: The backend serves the React build from
   `client/dist/` in production. For development, Vite's dev server proxies
   to Express.

2. **No JWT**: Sessions are simpler for this scale. No token refresh logic
   needed.

3. **Anonymous links allowed**: Anyone can create a short link without an
   account. Only registered users get analytics.

4. **IP hashing**: Visitor IPs are SHA-256 hashed before storage. You can
   count unique visitors but never see raw IPs.

---

## API Endpoints Summary

| Method | Route                         | Auth? | What it does                      |
|--------|-------------------------------|-------|-----------------------------------|
| POST   | `/api/auth/register`          | No    | Create account                    |
| POST   | `/api/auth/login`             | No    | Log in                            |
| POST   | `/api/auth/logout`            | No    | Log out                           |
| GET    | `/api/auth/me`                | No    | Check if logged in (returns user) |
| POST   | `/api/links`                  | No*   | Create short link                 |
| GET    | `/api/links/mine`             | Yes   | List your links                   |
| DELETE | `/api/links/:id`              | Yes   | Delete a link                     |
| GET    | `/api/links/:id/analytics`    | Yes   | Get charts data                   |
| GET    | `/:shortCode`                 | No    | Redirect to original URL          |

*No auth required, but logged-in users get extra features (custom alias, expiry).

---

## Troubleshooting

**"MongoDB connection refused"** — MongoDB isn't running. Start `mongod`.

**"Missing MONGODB_URI"** — Copy `server/.env.example` to `server/.env` and
edit the connection string.

**Frontend shows blank page / CORS errors** — Make sure the backend is running
on port 5001 and `VITE_API_URL` in `client/.env` matches.
