# Forge — Men’s Skills

Gamified Duolingo-style path teaching practical skills: manual driving, car care, tools & DIY, grill, and knots & camping.

## Stack

- **Expo Router + TypeScript** — iOS, Android, and web
- **Zustand + AsyncStorage** — local-first XP, streaks, focus, patches
- **Supabase** — optional email auth + cloud sync

## Run (web — easiest to test)

```bash
cd forge
npm install
npm run web
```

Open the URL Expo prints (usually `http://localhost:8081`).

## Device

```bash
npx expo start
```

Use Expo Go or a dev build.

## Supabase

1. Create a project at supabase.com
2. Copy `.env.example` → `.env` and fill URL + anon key
3. Run [`supabase/migrations/001_forge_schema.sql`](supabase/migrations/001_forge_schema.sql) in the SQL editor
4. Enable Email auth; restart Expo
5. Profile / Auth screen → sign in to sync

Guest mode works fully offline without keys.

## Smoke test

- [ ] Home shows **FORGE** hero + Continue
- [ ] Manual Driving → Find the Bite → lesson → quiz → clutch challenge
- [ ] Hold clutch in the bite band with throttle; clear hold bar
- [ ] Reward grants XP; unit marked completed
- [ ] Patches wall lists five patches
- [ ] Auth screen explains sync / accepts credentials when configured

## Layout

```
app/                 screens (tabs, module, unit flow, auth)
src/theme/           forge palette + fonts
src/modules/         5 modules × 3 units
src/games/           clutch physics + shared challenges
src/store/           progressStore
src/lib/supabase/    client + sync
supabase/migrations  schema + RLS
```
