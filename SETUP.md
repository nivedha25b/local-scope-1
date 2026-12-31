# LocalScope setup

## Prerequisites

- Node.js and npm
- An Expo account for EAS builds
- A Supabase project for authenticated and cloud-backed features
- A reachable FastAPI service for API-backed service syncing

## Local Expo app

From the repository root, copy `.env.example` to `.env` and set:

- `EXPO_PUBLIC_SUPABASE_URL`: your Supabase project URL.
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`: the project's anon/public key.
- `EXPO_PUBLIC_API_URL`: the FastAPI base URL. On a physical device, use your
  computer's LAN address rather than `localhost`.

Then install dependencies and start Expo:

```powershell
Copy-Item .env.example .env
npm ci
npm run start
```

Do not put a Supabase `service_role` key in the app or any `EXPO_PUBLIC_`
variable. Public Expo variables are bundled into the client; protect data with
Supabase RLS and server-side authorization.

## EAS project and environment

The root `eas.json` defines two Android profiles:

| Profile | Output | Intended use |
| --- | --- | --- |
| `preview` | APK | Internal installation and device testing |
| `production` | AAB (Android App Bundle) | Google Play submission |

1. Sign in to your Expo account and associate this app with an EAS project:

   ```powershell
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```

2. In the Expo dashboard, add `EXPO_PUBLIC_SUPABASE_URL`,
   `EXPO_PUBLIC_SUPABASE_ANON_KEY`, and `EXPO_PUBLIC_API_URL` to the EAS
   environment used by the build. Use `preview` for internal testing and
   `production` for a release build.
3. Use a publicly reachable HTTPS API URL for installed builds. A LAN address
   or `localhost` URL is only suitable for local development.
4. Review the Android application ID in `app.json` (`com.localscope.app`).
   Replace it with an ID unique to your organization before publishing; the
   application ID should remain stable after the first Play Store release.

The Supabase anon key is a client-side public key, not a server secret. Never
add a Supabase service-role key to EAS app variables.

## Build commands (not run)

Build an internally installable APK:

```powershell
npx eas-cli@latest build --platform android --profile preview
```

Build a Play Store AAB:

```powershell
npx eas-cli@latest build --platform android --profile production
```

These commands submit builds to EAS and may require Android signing credentials.
They are documented for the user to run; no build was started for this task.
EAS provides completed build artifacts and logs in the Expo dashboard.

## Existing Flutter project

The pre-existing Flutter project is under `Source-Code/` and is separate from
the Expo/EAS Android build profiles above.
