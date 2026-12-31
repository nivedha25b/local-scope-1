# LocalScope

LocalScope is an Expo and React Native app for finding important local service
phone numbers and calling them quickly. Search and filter services by category
and area, save favorites, add personal contacts, and access SOS call shortcuts.
Service data is cached in SQLite for offline access; account-backed favorites
and custom numbers use Supabase, with a FastAPI backend for API operations.

The existing Flutter project remains under `Source-Code/`; the Expo app and
FastAPI backend are at the repository root.

## Features

- Search services and filter by category and area.
- View service details, call from the device, share a service, and save favorites.
- Keep recent calls and use one-tap SOS shortcuts.
- Create, edit, and delete personal custom numbers.
- Cache service data in SQLite and show offline/error states.
- Sign in with Supabase or continue as a guest.

## Stack

- Expo, React Native, TypeScript, and Expo Router
- Supabase Auth and Postgres
- Expo SQLite for local service cache and call history
- FastAPI backend in `backend/`

## Run locally

1. Install Node.js and npm.
2. Copy `.env.example` to `.env` and set the Supabase URL, anon key, and API URL.
3. Install dependencies and start Expo:

   ```powershell
   npm ci
   npm run start
   ```

4. Open the project in Expo Go or a development build. To launch on a connected
   Android emulator, use `npm run android`.

For backend setup, environment configuration, and EAS build profiles, see
[SETUP.md](SETUP.md). The EAS commands documented there are instructions only;
no APK or AAB has been built.

## Checks

```powershell
npm run typecheck
npx expo lint --no-cache
.\backend\.venv\Scripts\python.exe -m unittest discover -s backend -v
```

Current results and the manual device checklist are in [TESTING.md](TESTING.md).

## Project layout

```text
app/          Expo Router screens
backend/      FastAPI API and tests
components/   Shared React Native UI components
hooks/        App hooks
lib/          Theme, Supabase, and SQLite helpers
assets/       App icon and other assets
Source-Code/  Existing Flutter project
```
