# MLC VOTER INFORMATION PORTAL – TELANGANA

**Developed by TEAM DVR**  
*Under the Guidance of Sri Depa Venkat Reddy*

Coverage: **Warangal | Khammam | Nalgonda** (Telangana Graduate MLC Electoral Constituency `CON_003`)

> **Independence & Compliance Notice:** This is an independently developed information-management platform by TEAM DVR for organizing publicly accessible official electoral-roll records. It is not affiliated with, endorsed by, or owned by any government entity.

---

## 1. Included Assets & Official Catalog

- **App Logo**: `public/images/mlc-mitra-logo.jpg`
- **Leadership Portraits**: `public/images/leaders/kcr.jpg`, `kancharla-bhupal-reddy.jpg`, `depa-venkat-reddy.jpg`
- **Telangana Heritage Photography**: 15 verified Wikimedia Commons photographs in `public/images/heritage/`
- **Official 2026 CEO Telangana Catalog**: 3 districts, 232 mandals/localities, 894 polling stations (`src/data/officialMlc2026Catalog.ts`)
- **Bilingual UI**: Top-bar **English / తెలుగు** language switcher

---

## 2. Optional Live Supabase Backend Setup

The portal works immediately out-of-the-box for free public lookup using the preloaded 2026 catalog. To persist uploaded official voter roll PDFs/CSVs across users in Supabase:

1. Create a project at [supabase.com](https://supabase.com).
2. Run the SQL files in order inside the Supabase SQL Editor:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_and_functions.sql`
   - `supabase/migrations/003_public_read_access.sql`
   - `supabase/seed.sql`
   - `supabase/seed_official_mlc_2026.sql`
3. Copy `.env.example` to `.env` and fill in your **public** Supabase keys:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
   > **Security:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code or `.env`.

---

## 3. Local Build & Verification

```bash
npm install
npm run lint
npm test
npm run build
```

---

## 4. Deploy to Vercel (Fastest)

### Option A: Vercel CLI (Direct from this folder)
```bash
npx vercel login
npx vercel --prod
```

### Option B: GitHub + Vercel Dashboard
1. Initialize Git and push to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: MLC Voter Information Portal Telangana"
   ```
2. Import the repository at [vercel.com/new](https://vercel.com/new).
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Project Settings → Environment Variables** (optional if using Supabase).
4. `vercel.json` is already configured with SPA fallback rewrites and security headers.
