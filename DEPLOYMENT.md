# Deployment guide

This app is a **Next.js 15** application with **Prisma**, **Auth.js**, and **SQLite** (default) or **PostgreSQL** (recommended for serverless).

---

## Before you deploy

1. **Rotate secrets** if `.env` was ever committed or shared. Generate a new `AUTH_SECRET`:
   ```bash
   openssl rand -base64 32
   ```
2. Copy `.env.example` → `.env` and fill every required value.
3. Validate locally:
   ```bash
   npm ci
   NODE_ENV=production npm run validate:env
   npm run build
   ```

---

## Required environment variables

| Variable | Required | Notes |
|----------|----------|--------|
| `AUTH_SECRET` | Yes | Min 32 characters |
| `DATABASE_URL` | Yes | SQLite file or PostgreSQL URL |
| `NEXT_PUBLIC_APP_URL` | Yes* | `https://yourdomain.com` (*auto on Vercel via `VERCEL_URL`) |
| `AUTH_TRUST_HOST` | Yes (proxy/Docker) | `true` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Recommended | Google sign-in |
| `SMTP_*` / `EMAIL_FROM` | Recommended | Password reset emails |
| `GROQ_API_KEY` or `GEMINI_API_KEY` | Optional | AI mock tests |

---

## Option A — Docker (VPS / Railway / Fly.io with volume)

Best for a **single server** with persistent storage. Uses **SQLite** on a mounted volume.

### Steps

1. On your server, clone the repo and create `.env` from `.env.example`.
2. Set `NEXT_PUBLIC_APP_URL` to your public URL (HTTPS).
3. Build and run:
   ```bash
   docker compose up -d --build
   ```
4. First-time seed (optional demo data + admin):
   ```bash
   docker compose exec app sh -c "RUN_DB_SEED=true /app/scripts/docker-entrypoint.sh true"
   ```
   Or set `RUN_DB_SEED=true` in `.env` once, then restart.
5. Open `http://your-server:3000` (or your reverse proxy URL).
6. Put **Nginx/Caddy** in front for HTTPS and proxy to port `3000`.

### Health check

`GET /api/health` — returns `{ "status": "ok" }` when the database is reachable.

### Create an admin user

After seed, or promote a user in the DB:

```bash
docker compose exec app npx prisma studio
```

Set `User.role` to `admin` for your account.

---

## Option B — Vercel + PostgreSQL (serverless)

SQLite **does not work** on Vercel (ephemeral filesystem). Use **Neon**, **Supabase**, or **Railway Postgres**.

### Steps

1. Create a PostgreSQL database and copy the connection string.
2. In `prisma/schema.prisma`, change:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
3. Push schema to Postgres (from your machine):
   ```bash
   DATABASE_URL="postgresql://..." npx prisma db push
   DATABASE_URL="postgresql://..." npm run db:seed
   ```
4. Push code to GitHub and import the repo in [Vercel](https://vercel.com).
5. In Vercel → **Settings → Environment Variables**, add:

   | Name | Value |
   |------|--------|
   | `DATABASE_URL` | PostgreSQL URL |
   | `AUTH_SECRET` | `openssl rand -base64 32` |
   | `AUTH_TRUST_HOST` | `true` |
   | `NEXT_PUBLIC_APP_URL` | `https://your-app.vercel.app` |
   | `GOOGLE_CLIENT_ID` | … |
   | `GOOGLE_CLIENT_SECRET` | … |
   | SMTP vars | … |

6. Deploy. Vercel runs `prisma generate && npm run build` (see `vercel.json`).
7. **Google OAuth**: add redirect URI  
   `https://your-app.vercel.app/api/auth/callback/google`

### Post-deploy DB updates

Run from CI or locally against production `DATABASE_URL`:

```bash
npx prisma db push
```

---

## Option C — Manual Node on a VPS

1. Install **Node.js 20+**.
2. Clone repo, `npm ci`, configure `.env`.
3. Prepare database:
   ```bash
   npm run db:push
   npm run db:seed   # optional
   ```
4. Build and run with a process manager:
   ```bash
   npm run build
   NODE_ENV=production npm run start:prod
   ```
5. Use **PM2** or **systemd** to keep the process alive:
   ```bash
   pm2 start npm --name upsc-app -- run start:prod
   ```

---

## Google OAuth checklist

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → OAuth 2.0 Client.
2. **Authorized JavaScript origins**: `https://yourdomain.com`
3. **Authorized redirect URIs**: `https://yourdomain.com/api/auth/callback/google`
4. Copy Client ID and Secret into `.env`.

---

## SMTP checklist (password reset)

Use any provider (Resend, SendGrid, Gmail app password, Amazon SES):

- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
- `EMAIL_FROM` = verified sender address

---

## Security checklist

- [ ] `.env` is **not** in git (`.gitignore` includes `.env`)
- [ ] `AUTH_SECRET` is unique per environment
- [ ] Production uses **HTTPS**
- [ ] Database credentials are not exposed to the browser
- [ ] Rotate API keys if they were ever leaked

---

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs lint and build on push/PR.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `Authentication is not configured` | Set `AUTH_SECRET` (32+ chars) and restart |
| Google login redirect error | Match `NEXT_PUBLIC_APP_URL` and Google redirect URI exactly |
| DB errors on Vercel | Switch to PostgreSQL; SQLite will not persist |
| Docker health check failing | Wait for first `prisma db push`; check logs: `docker compose logs -f app` |
| Admin routes 403 | Set user `role` to `admin` in database |

---

## Quick reference commands

```bash
npm run validate:env    # Check required env vars
npm run build           # Production build
npm run start:prod      # Run production server
npm run db:push         # Apply Prisma schema
npm run db:seed         # Seed sample data
docker compose up -d --build
```
