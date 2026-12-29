# Limitless Senshi

Personal anime-themed (*Jujutsu Kaisen* × *Sailor Moon*) mobile-first Fitness & Nutrition PWA hosted at **$0 cost** as a static frontend backed by **Google Sheets + Google Apps Script**.

## Folder Structure

- `index.html` — Semantic PWA shell, iPhone Safari standalone meta tags, and bottom tab navigation with unread-style numeric red badge counters
- `styles.css` — Mobile-first dark starlight stylesheet (`#0B0D1F`, `#00D4FF`, `#8B5CF6`, `#FFD166`) with safe-area insets and zero persistent progress bars
- `app.js` — Offline-first `localStorage` state, sync queue, adaptive 4-tier RPE ladder engine, dynamic Monster of the Week boss HP scaler, SparkyFitness-inspired meal diary/presets/offline recipe importer, trends charts, and reward shop
- `data/workouts.js` — Strictly standing, zero-equipment 3-day split with 4-tier progression ladders, verified form video links, Monster of the Week roster, daily micro-JP vocab deck, starter meal presets, and offline foods database
- `manifest.json` & `sw.js` — PWA manifest and offline service worker cache
- `icons/` — Vector SVG + iOS/PWA PNG icons (`180x180`, `192x192`, `512x512`)
- `backend/Code.gs` — Google Apps Script Web App (`/exec`) managing all 7 Google Sheets tabs with full CRUD and JSON/CSV export

## Deploy Frontend ($0 Hosting)

No build step required—deploy this folder directly to:
- **GitHub Pages** (push to a repo → Settings → Pages → Deploy from branch)
- **Netlify** (drag-and-drop folder or connect repo)
- **Cloudflare Pages** (connect repo, empty build command, output directory `.`)

On **iPhone Safari**: open the deployed URL → tap **Share** → **Add to Home Screen** for full standalone mode.

## Connect Google Sheets Backend (Optional Cloud Sync)

The app works 100% offline out of the box via `localStorage`. To enable automatic cloud sync:

1. Create a new Google Sheet (e.g. `Limitless Senshi DB`).
2. Go to **Extensions → Apps Script** and replace the editor contents with `backend/Code.gs`.
3. Select `setupSheets` in the toolbar and click **Run** once to create and format all 7 tabs (`Profile_Stats`, `Workout_Templates`, `Workouts_Log`, `Adaptive_Rules`, `Meal_Presets`, `Meal_Log`, `Checkins_Rewards`).
4. Click **Deploy → New deployment → Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Copy the `/exec` Web App URL, open **Limitless Senshi → Settings (gear icon)**, paste the URL, and tap **Save URL** → **Push All to Sheets**.
6. *(Optional)* In Apps Script **Project Settings → Script Properties**, add `LIMITLESS_SECRET` and enter the same token in the app's Settings sheet.
