# CivicFix

AI-powered civic complaint assistant, built for the AI for Civic Solutions Hackathon 2026.
CivicFix is a prototype. It is not connected to any government department and is not an emergency service.

**Status:** Phase 1 (server, database connection, health check).

## Run it

You need Node.js 24 and a MongoDB Atlas connection string.

```powershell
cd backend
npm install
copy .env.example .env    # then fill in MONGODB_URI and SESSION_SECRET
npm run dev
```

Open http://localhost:3000, or http://localhost:3000/api/health for the raw health check.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the server and restarts it when code changes |
| `npm run build` | Checks types and compiles to `dist/` |
| `npm start` | Runs the compiled version |
