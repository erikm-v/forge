# Forge: going public (setup on your side)

The code is ready. These are the accounts and switches only you can do.

## 1. Supabase (10 min, free)
1. supabase.com > New project. Save the DB password somewhere safe.
2. SQL Editor: run `supabase/migrations/001_forge_schema.sql`, then `002_hardening.sql`.
3. Project Settings > API: copy the **Project URL** and **anon public** key. Never use `service_role`.
https://blhjxsoiosgutetbwmmh.supabase.co

4. Local: copy `.env.example` to `.env`, fill both values, restart `npx expo start`.
5. Hosted site: see section 1b.
6. Authentication > URL Configuration:
   - Site URL: `https://apps.ikkyu.app/forge/app/`
   - Redirect URLs (add all): `https://apps.ikkyu.app/forge/app/`, `http://localhost:8081/`, `forge://auth-callback`, and for Expo Go `exp://**`
7. Authentication > Sign In / Providers: turn **off** Email so only Google and Apple remain. Under Auth settings, turn on leaked-password/CAPTCHA protections if shown, and keep "Confirm email" on.

## 1b. Hosting: apps.ikkyu.app (Cloudflare)
Where things live (all served by the `erikm-v/ikkyu` Worker, deployed by Cloudflare on every push):
- `https://apps.ikkyu.app/forge/` landing page, `/forge/privacy/`, `/forge/terms/` (static pages in `ikkyu/public/forge/`, already pushed)
- `https://apps.ikkyu.app/forge/app/` the playable web app (a build copied into `ikkyu/public/forge/app/`; a Worker rule makes refreshes of sub-pages work)

The first build is already live but has **no cloud login** until it is rebuilt with your Supabase keys. One-time automation so every push to this repo rebuilds and updates the site:
1. GitHub > Settings > Developer settings > Personal access tokens > Fine-grained > new token. Repository access: only `erikm-v/ikkyu`. Permission: Contents = Read and write. Copy it.
2. In the `erikm-v/forge` repo > Settings > Secrets and variables > Actions, add three secrets:
   `IKKYU_DEPLOY_TOKEN` (that token), `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (the publishable key).
3. Push to `main` (or Actions > Deploy web app > Run workflow). It builds with base `/forge/app` and commits to the ikkyu repo; Cloudflare redeploys within a minute or two.
4. The old GitHub Pages site (`erikm-v.github.io/forge`) is no longer updated. Disable it in forge repo Settings > Pages when you like.
5. Cloudflare: nothing else needed if `apps.ikkyu.app` already points at the Worker. If a Cloudflare cache rule exists, purge the cache after a deploy.

Legal pages are templates written for what the app actually does; read them once and have them checked if you want a lawyer's view. Check the contact email and add your jurisdiction/governing law to the Terms if you want one.

Store listings use these URLs: Privacy policy `https://apps.ikkyu.app/forge/privacy/`, Support/marketing `https://apps.ikkyu.app/forge/`, Terms `https://apps.ikkyu.app/forge/terms/`.

## 2. Google sign-in (free)
1. console.cloud.google.com > new project > APIs & Services > OAuth consent screen (External, add your email, publish to "In production" when ready; "Testing" limits you to 100 listed testers).
2. Credentials > Create credentials > OAuth client ID > **Web application**.
   Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
3. Copy Client ID and Secret into Supabase > Authentication > Providers > Google > enable.

## 3. Apple sign-in (needs the $99/yr Apple Developer Program)
1. developer.apple.com > Identifiers: create an **App ID** `com.forge.skills` with "Sign in with Apple" on.
2. Identifiers > Services IDs: create one (e.g. `com.forge.skills.web`), enable Sign in with Apple > Configure: domain `<your-project-ref>.supabase.co`, return URL `https://<your-project-ref>.supabase.co/auth/v1/callback`.
3. Keys: create a key with Sign in with Apple, download the `.p8` once, note the Key ID and your Team ID.
4. Supabase > Providers > Apple: enter the Services ID, and a **secret key (JWT)** generated from the .p8 (Supabase docs have a generator). **This secret expires every 6 months. Put a reminder in your calendar** or Apple login will silently break.
5. Skipping Apple: you can ship Google only to test, but Apple requires Sign in with Apple on iOS apps that offer Google login, so you need it before the App Store.

## 4. Testing it (cheapest first)
- **Web, today**: share `https://apps.ikkyu.app/forge/app/` once step 1 to 2 are done. Testers sign in with Google in the browser. Works on phones too ("Add to Home Screen").
- **Android phones, free**: `npx eas-cli@latest login`, then `eas build --platform android --profile preview` (set `"android": {"buildType": "apk"}` in eas.json preview profile) and send the APK link to testers. Add `forge://auth-callback` redirect (done above).
- **iPhones**: needs the Apple Developer account. `eas build --platform ios`, `eas submit --platform ios`, then App Store Connect > TestFlight > add testers by email (up to 10,000 external).
- **Google Play**: Play Console ($25 once) > Testing > Internal testing, add tester emails. Note: new personal accounts must run a closed test with 12 testers for 14 days before public release.
- Notifications are native only and need these builds (not the web, and not reliably Expo Go). Test: Profile > Daily reminder > on, pick a time a minute ahead.

## 5. Before the stores
- Privacy policy and terms are done (see 1b). Enter the privacy URL in both store listings and in Google's OAuth consent screen (also add `apps.ikkyu.app` as an authorized domain there). In App Store privacy answers: data collected = email (via sign-in) and user id + gameplay progress, linked to the user, not used for tracking.
- Account deletion is built in (Account screen > Delete my account); the stores require it.
- `eas.json` + `eas build:configure` generates store builds; bump `version` in `app.json` per release.

## Security notes (what is and isn't protected)
- Every table has row-level security: a user can only read/write their own rows, enforced by the database, not the app.
- Only the public anon key ships in the app (that is normal and safe with RLS). Keep `service_role` out of the repo.
- Sign-in uses OAuth with PKCE; no passwords are stored or handled.
- Input limits in the database stop junk or giant payloads.
- Progress is stored by the client, so a determined user can edit **their own** XP. That only affects them (no leaderboard/rewards). If you add leaderboards or prizes, move scoring to a server function first.
- Sessions are stored in AsyncStorage (browser storage on web), the standard Supabase approach.
- Local progress is wiped on sign-out so the next person on a shared device doesn't inherit it.
