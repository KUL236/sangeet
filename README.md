# Spotify From Meesho (working name)
React + Vite + TS + Tailwind, Supabase, Netlify Functions, Capacitor (Android). Original branding; choose a distinct name before public release.

## 1. Supabase (5 min)
1. Create a project at supabase.com.
2. SQL Editor: paste and run `supabase/setup_all.sql` (one file, safe to re-run; creates every table, policy, username trigger and comments).
3. Authentication → Providers: enable Email. For Google: create OAuth client in Google Cloud, paste Client ID/Secret into Supabase, add Supabase's callback URL in Google.
4. Authentication → URL Configuration: Site URL = your Netlify URL; add it (and http://localhost:8888) to Redirect URLs.
5. Settings → API: copy Project URL and anon key.

## 2. YouTube key
Google Cloud → enable "YouTube Data API v3" → create API key. (Default quota: ~100 searches/day.)

## 3. Deploy on Netlify
1. Push this folder to a GitHub repo.
2. Netlify → Add new site → Import from Git → pick the repo (build settings are read from `netlify.toml`).
3. Site settings → Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `YOUTUBE_API_KEY`.
4. Deploy. Then put the final URL into Supabase Redirect URLs (step 1.4).

## Local dev
`npm install`, copy `.env.example` to `.env`, then `npx netlify dev` (the search function needs it).

## Android
Set `VITE_API_BASE=https://YOUR-SITE.netlify.app`, `npm run build`, `npx cap add android`, `npx cap sync android`, `npx cap open android`. Debug APK: Build → Build APK(s). Release: Build → Generate Signed Bundle/APK (create a keystore). App ID `com.meesho.musicplayer`. Add Supabase redirect for the app if you use Google login on Android.

## What works / honest status
Implemented: search, embedded YouTube player, playlists (create/rename/delete/remove/reorder), favourites, history, email+Google auth, cloud sync of playlists/favourites/history, guest→account import prompt, public playlist links (`/#/p/<id>`), live comments with usernames, display-name edit, account deletion, SQL with RLS, Netlify function.
Verified: TypeScript + production build only. NOT tested against live Supabase/YouTube/Netlify or on a device, and the APK has not been built.
Not implemented: light theme, language setting, Android icon/deep links, comment moderation/rate limits.

## Troubleshooting: "Supabase keys are missing" after adding them
Vite bakes `VITE_*` variables into the build. Add them with the exact names `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (scope: Builds), then Netlify → Deploys → Trigger deploy → **Clear cache and deploy site**. The sign-in popup now shows which variable is missing.

## Audio-only music (Audius)
The "Audio (Audius)" source streams tracks through a plain HTML `<audio>` element from the public Audius API (api.audius.co): no video, works with the lock screen controls. No secret key is needed, only an app name (`VITE_AUDIUS_APP_NAME`, optional). Audius hosts independent artists; most mainstream film/label songs are not there. Keep the "Powered by Audius" credit.

## Offline & your own files
- **Downloads & My files** (sidebar/Library → Downloads): upload audio you own; it is stored in the browser's IndexedDB on that device and plays with no internet.
- Audius tracks the artist marked downloadable show a download icon; saving stores the file on the device. Not every track allows it. Untested against live Audius.
- YouTube tracks can never be saved offline (YouTube terms).
- The site keeps a service worker (`public/sw.js`) so it can open offline after one visit. There is deliberately no web manifest, so browsers do not show an "Install app" prompt. Browsers may clear site data when storage is low; the Android APK is more durable.
