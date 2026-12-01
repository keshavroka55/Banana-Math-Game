# Banana Math Game

A full-stack math puzzle game. The player looks at a picture puzzle from the **Banana API**, picks one of four answers, and earns points. Registered players get saved game history, a leaderboard and Google login. Admins get a dashboard to see users and games.

Built for **CIS046-3 Software For Enterprise** (Assignment 1).

---

## Features

- Picture math puzzles from the Banana API, four answer choices each
- Guest mode: play one question at a time, nothing is saved
- Registered players: 10-round games, score, game history, leaderboard
- Register / login with email and password, or with Google
- Forgot-password email flow
- Role-based access: `player` and `admin`
- Admin dashboard: stats, users, games, leaderboard
- Welcome email sent in the background through RabbitMQ
- Falls back to saved puzzles if the Banana API is down

---

## How it is built

```text
React client  ──HTTP/JSON──►  Express API  ──►  PostgreSQL (Prisma)
 (client/)                    (backend/)   ──►  Banana API (puzzles)
                                           ──►  RabbitMQ ──► Worker ──► Email (SMTP)
                                           ──►  Google OAuth
```

| Part | Technology |
|---|---|
| Client | React 19, Vite, React Router |
| API | Node.js, Express 5 |
| Database | PostgreSQL with Prisma |
| Messaging | RabbitMQ (amqplib) |
| Email | Nodemailer |
| Auth | JWT, HttpOnly cookie, bcrypt, Passport (Google) |

### Folders

```text
backend/          Express API, Prisma schema, RabbitMQ worker
  src/modules/    auth, game, admin, leaderboard
  src/events/     event publishers (RabbitMQ)
  worker.js       background worker that sends emails
client/           React app
banana-scraper/   script + saved copy of puzzles (offline fallback)
progress/         planning notes
```

---

## Run it locally

You need Node.js 20+, PostgreSQL and RabbitMQ running.

**1. Backend**

```bash
cd backend
npm install
cp .env.example .env      # then fill in the values (see below)
npx prisma migrate deploy
npm run dev               # API on http://localhost:5000
```

**2. Worker** (second terminal, sends the emails)

```bash
cd backend
npm run worker
```

**3. Client** (third terminal)

```bash
cd client
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000
npm run dev               # http://localhost:3000
```

### Environment variables (`backend/.env`)

| Name | What it is |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` | long random strings for signing tokens |
| `CLIENT_URL` | frontend address, used for CORS (`http://localhost:3000`) |
| `RABBITMQ_URL` | e.g. `amqp://localhost:5672` |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM` | SMTP settings for sending email |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Google login (optional) |

Never commit your real `.env` file.

---

## The four assignment themes

### 1. Version control

- Git and GitHub, with one branch per feature and merged through pull requests
- Work is planned in GitHub Issues and linked to PRs
- Releases are tagged with semantic versions (`v0.1.0` auth, `v0.2.0` game history, `v1.0.0` final)
- The code is split into modules (`auth`, `game`, `admin`, `leaderboard`) so each change stays small and easy to review

### 2. Event-driven programming

- **In the browser:** click and form events, plus asynchronous `fetch` calls
- **In the backend:** when a user registers, the API publishes a `USER_REGISTERED` event to RabbitMQ and carries on. A separate worker picks it up and sends the welcome email, so slow email never blocks registration
- Queue is durable and messages are persistent; the worker acknowledges a message only after the email is sent
- If the email fails, the worker retries 3 times and then moves the message to a dead-letter queue (`welcome_email.dead`), so a bad message can never loop forever
- If RabbitMQ is down, registration still works and the API and worker reconnect by themselves

### 3. Interoperability

Every connection between systems uses an open standard:

| Connection | Protocol |
|---|---|
| React client ↔ Express API | REST over HTTP, JSON |
| Express API ↔ Banana API | HTTP GET, JSON (third-party service) |
| Express API ↔ RabbitMQ | AMQP |
| Worker ↔ mail server | SMTP |
| Express API ↔ Google | OAuth 2.0 |

The Banana API is written by someone else, so the backend checks every response, uses a 10 second timeout, and falls back to saved puzzles if it fails. The correct answer stays on the server and is never sent to the browser.

### 4. Virtual identity

- Passwords are hashed with bcrypt, never stored as plain text
- Login gives a short-lived **access token** (15 min, kept in memory only) and a long-lived **refresh token** (7 days, HttpOnly cookie)
- The refresh token is rotated on every use and only its hash is stored in the database
- A CSRF token protects the endpoints that use the cookie
- Google login is also supported
- Roles (`player`, `admin`) are checked on the server for every protected route
- Players can only see their own game history

---

## API overview

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register`, `/login` | public |
| POST | `/api/auth/refresh-token`, `/logout` | cookie + CSRF |
| GET | `/api/auth/me` | logged in |
| GET | `/api/games/question` | guest or player |
| POST | `/api/games/answer` | guest or player |
| POST | `/api/games` | player (start a game) |
| GET | `/api/games/history` | player |
| GET | `/api/leaderboard` | public |
| GET | `/api/admin/stats`, `/users`, `/games` | admin |
| GET | `/api/health` | public |

---

## Credits and references

- **Banana API** by Marc Conrad, University of Bedfordshire: https://marcconrad.com/uob/banana/doc.php
- `banana-scraper/` saves puzzles from the Banana API for offline fallback; the images belong to the Banana API
- Libraries: Express, Prisma, Passport, amqplib, Nodemailer, React, Vite
- AI assistance: some code and documentation were written with help from an AI assistant (Claude) and reviewed by me. Parts are marked in code comments.

---

## Author

**Keshav Roka**, BSc Software Engineering
Unit: CIS046-3 Software For Enterprise