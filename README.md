# CivicFix

AI-powered civic complaint assistant, built for the AI for Civic Solutions Hackathon 2026.

Citizens report local problems and follow them with a tracking code. Claude suggests a category, priority and summary for each complaint. An administrator reviews the suggestions and makes every decision.

CivicFix is a prototype. It is not connected to any government department and is not an emergency service.

## Set up

You need Node.js 24 and a MongoDB database (Atlas or local).

```powershell
cd backend
npm install
copy .env.example .env
npm run hash-password
```

Skip the `copy` line if you already have a `.env` file, because it would replace it. Then fill in `backend/.env`:

| Setting | Required | What to enter |
|---|---|---|
| `MONGODB_URI` | Yes | Atlas connection string with `/civicfix` before the `?`, or `mongodb://127.0.0.1:27017/civicfix` for a local database |
| `SESSION_SECRET` | Yes | At least 32 random characters. `.env.example` has a command that makes one |
| `ADMIN_PASSWORD_HASH` | Yes | The line printed by `npm run hash-password` |
| `ADMIN_USERNAME` | No | Defaults to `admin` |
| `ANTHROPIC_API_KEY` | No | Without it, complaints are saved but not analyzed |
| `AI_MODEL` | No | Defaults to `claude-opus-5-5` |
| `NODE_ENV`, `PORT` | No | Use `development` and `3000` on your computer |

Never commit `.env`.

## Run

```powershell
npm run dev
```

| Page | Address |
|---|---|
| Home | http://localhost:3000 |
| Report a problem | http://localhost:3000/submit.html |
| Track a complaint | http://localhost:3000/track.html |
| Admin dashboard | http://localhost:3000/admin.html |

`npm run build` checks types and compiles to `dist/`. `npm start` runs the compiled version.

## API

| Method | Route | Access |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/complaints` | Public |
| GET | `/api/complaints/track/:code` | Public |
| POST | `/api/admin/login` | Public |
| POST | `/api/admin/logout` | Admin |
| GET | `/api/admin/stats` | Admin |
| GET | `/api/admin/complaints` | Admin. Filters: `search`, `status`, `category`, `priority`, `duplicates=true`, `page` |
| GET | `/api/admin/complaints/:code` | Admin |
| PATCH | `/api/admin/complaints/:code` | Admin. Body: any of `status`, `priority`, `category`, `note` |
| POST | `/api/admin/complaints/:code/analyze` | Admin. Runs the AI analysis again |

Errors look like `{ "error": { "message": "...", "fields": { "title": "..." } } }`.

## How it behaves

- **AI:** the complaint is saved first and analyzed afterwards, so an AI failure never loses it. Email addresses and phone numbers are removed before the text is sent to Claude. Names and other details a citizen types are not detected.
- **Duplicates:** a new complaint is compared with open complaints from the previous 30 days by category, location wording and description wording. Matches are only flagged for an admin.
- **Limits per visitor, every 15 minutes:** 20 submissions, 100 tracking checks and 10 failed logins.

## Known limits

- No photo uploads.
- One admin account.
- Duplicate detection compares words, so it misses the same problem described in different words or languages.
- If the server stops during an AI analysis, that complaint stays "pending" until an admin runs the analysis again.
