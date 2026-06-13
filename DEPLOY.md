# Deploy Earth AI to Vercel

Step-by-step guide to ship Phase 4.

---

## 1. Push to a new GitHub repo

The old remote was removed. Create a fresh repo and push:

```bash
git add .
git commit -m "Production-ready: Supabase auth, API proxy, Vercel config"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/earth-ai.git
git push -u origin main
```

Replace `YOUR_USERNAME/earth-ai` with your repo.

---

## 2. Import to Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repo
3. Framework preset: **Vite** (auto-detected)
4. Build command: `npm run build`
5. Output directory: `dist`
6. Deploy (first deploy will fail API/waitlist until env vars are set — that's normal)

---

## 3. Environment variables

In Vercel → **Project → Settings → Environment Variables**, add:

| Variable | Where used | Required |
|----------|------------|----------|
| `GEMINI_API_KEY` | `/api/chat`, `/api/title` | Yes |
| `VITE_SUPABASE_URL` | Client auth + API JWT verify | Yes |
| `VITE_SUPABASE_ANON_KEY` | Client auth + API JWT verify | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | `/api/waitlist` | Yes |

Optional alias (only if you prefer a non-VITE name for waitlist):

| Variable | Notes |
|----------|-------|
| `SUPABASE_URL` | Falls back from `VITE_SUPABASE_URL` if unset |

**Important:** `VITE_*` vars are baked into the client at **build time**. After adding or changing them, trigger a **Redeploy**.

Apply to: **Production**, **Preview**, and **Development**.

---

## 4. Update Supabase for production

In Supabase → **Authentication → URL Configuration**:

| Setting | Value |
|---------|-------|
| Site URL | `https://your-app.vercel.app` |
| Redirect URLs | `https://your-app.vercel.app/auth.html` |

Keep `http://localhost:5173/auth.html` for local dev.

---

## 5. Update Google OAuth for production

In [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → your OAuth client:

**Authorized JavaScript origins:**
- `https://your-app.vercel.app`

**Authorized redirect URIs** (unchanged — still Supabase):
- `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`

---

## 6. Verify after deploy

- [ ] Landing page loads at `/`
- [ ] Waitlist form submits successfully
- [ ] Auth page at `/auth.html` — email + Google sign-in
- [ ] App at `/app.html` — chat streams responses
- [ ] Sign out works

---

## 7. Custom domain (optional)

Vercel → **Project → Settings → Domains** → add your domain.

Then update:
- Supabase redirect URLs
- Google OAuth authorized origins
- Redeploy if you changed `VITE_*` vars

---

## CI/CD

GitHub Actions runs `npm run build` on every push/PR to `main` (see `.github/workflows/ci.yml`).

Vercel auto-deploys on push to `main` when the repo is connected.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "Configuration required" on app | Set `VITE_SUPABASE_*` and redeploy |
| Waitlist returns 503 | Set `SUPABASE_SERVICE_ROLE_KEY` + run `supabase/setup.sql` |
| Chat returns 401 | Sign in again; check Supabase JWT settings |
| Chat returns 503 | Set `GEMINI_API_KEY` on Vercel |
| Google sign-in redirect error | Add production `/auth.html` URL to Supabase redirect URLs |

---

## Security notes

- Never commit `.env.local`
- `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` are server-only
- Security headers are set in `vercel.json`
