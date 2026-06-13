# Earth AI — Production Roadmap

Phased plan to take Earth AI from prototype to production. Work through phases in order — each phase builds on the last.

---

## Phase 1 — Foundation & Waitlist *(done)*

**Goal:** Capture early interest safely and establish the pre-app entry flow.

| Task | Status | Notes |
|------|--------|-------|
| Landing page at `/` | Done | Marketing site with hero, features, stats |
| Auth gate before app | Done | Supabase auth at `/auth.html` |
| Chat app at `/app.html` | Done | React app behind auth check |
| **Waitlist API** | Done | `POST /api/waitlist` — dev file storage |
| **Waitlist form on landing** | Done | Real submit, loading/success/error states |
| Waitlist production storage | Ready | Set `SUPABASE_SERVICE_ROLE_KEY` on Vercel |
| Update `documentation.md` | Todo | Reflect landing → waitlist/auth → app flow |
| Update `architecture.md` | Todo | Multi-page structure, waitlist, auth |

### Waitlist setup

**Local dev:** Emails save to `data/waitlist.json` (gitignored) via Vite dev middleware.

**Production (choose one):**

1. **Supabase (recommended)** — Add to hosting env vars:
   ```
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```
   Create table:
   ```sql
   create table waitlist (
     id uuid default gen_random_uuid() primary key,
     email text unique not null,
     created_at timestamptz default now()
   );
   ```

2. **Vercel** — Deploy with `api/waitlist.js`; routes automatically at `/api/waitlist`.

View local signups: check `data/waitlist.json` after form submissions.

---

## Phase 2 — Secure AI Backend *(done)*

**Goal:** Stop exposing the Gemini API key in the browser.

| Task | Status | Notes |
|------|--------|-------|
| Serverless Gemini proxy | Done | `POST /api/chat`, `POST /api/title` |
| Remove API key from client bundle | Done | Key only in server / `.env.local` |
| Rate limiting per IP | Done | 40 requests/min (dev + production) |
| Error handling for quota/rate limits | Done | User-friendly messages |

---

## Phase 3 — Real Authentication *(done)*

**Goal:** Replace demo localStorage auth with Supabase Auth.

| Task | Status | Notes |
|------|--------|-------|
| Supabase client setup | Done | `utils/supabase.ts` |
| Sign up / sign in / sign out | Done | `auth.html` + `auth-main.ts` |
| Continue with Google | Done | OAuth via Supabase; enable in dashboard |
| Password reset email | Done | "Forgot password?" on auth page |
| JWT verification on AI API routes | Done | `/api/chat`, `/api/title` require Bearer token |
| Auto profile on signup | Done | SQL trigger in `supabase/setup.sql` |
| Link waitlist → auth flow | Done | Landing waitlist unchanged; signup via auth page |
| Configure Supabase project | Done | Email + Google OAuth |

---

## Phase 4 — Deploy & Harden *(in progress)*

**Goal:** Ship to a new repo and hosting with confidence.

| Task | Status | Notes |
|------|--------|-------|
| Push to new GitHub repo | **You** | See `DEPLOY.md` |
| Hosting (Vercel) | Ready | `vercel.json` configured |
| Environment variables on host | **You** | See `DEPLOY.md` §3 |
| `npm run build` verified for all pages | Done | `index.html`, `auth.html`, `app.html` |
| Bundle Tailwind (remove CDN) | Done | PostCSS + `index.css` |
| Security headers | Done | `vercel.json` |
| CI/CD pipeline | Done | `.github/workflows/ci.yml` |
| Run `npm audit fix` | Partial | esbuild/vite needs major upgrade; uuid is transitive via Gemini SDK |
| Custom domain + HTTPS | **You** | Vercel → Domains after first deploy |

**Deploy guide:** [`DEPLOY.md`](DEPLOY.md)

---

## Phase 5 — Legal & Trust

**Goal:** Be honest and compliant for public users.

| Task | Status | Notes |
|------|--------|-------|
| Privacy policy | Todo | Required for email collection (waitlist) |
| Terms of service | Todo | |
| Fix or remove unverified landing claims | Todo | "10M+ users", "SOC 2", etc. |
| LICENSE file | Todo | |
| Cookie / storage consent (if EU users) | Todo | |

---

## Phase 6 — Product Polish

**Goal:** Close known feature gaps.

| Task | Status | Notes |
|------|--------|-------|
| PDF / Word file parsing | Todo | pdf.js, mammoth.js |
| Native multimodal file uploads | Todo | Gemini `inlineData` on live send |
| Profile picture upload in settings | Todo | UI reads key but nothing sets it |
| Cloud conversation sync per user | Todo | Requires backend |
| "Watch Demo" video or interactive tour | Todo | Currently scrolls to features only |

---

## Current flow

```
Landing (/)  ──Get Started──▶  Auth (/auth.html)  ──sign in──▶  App (/app.html)
     │
     └──Join Waitlist──▶  POST /api/waitlist  ──▶  data/waitlist.json (dev)
                                                    or Supabase (prod)
```

---

## Quick reference — blockers for public launch

1. ~~API key in client bundle~~ — Phase 2 ✓
2. ~~Demo auth with plain-text passwords~~ — Phase 3 ✓
3. **Deploy + production env vars** — Phase 4 (see `DEPLOY.md`)
4. **Privacy policy for email collection** — Phase 5
5. **Fix unverified landing claims** — Phase 5
