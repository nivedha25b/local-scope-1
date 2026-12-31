# Testing

## Automated checks

| Check | Result | Command / notes |
| --- | --- | --- |
| TypeScript | PASS | `npm.cmd run typecheck` |
| ESLint | PASS | `npx.cmd expo lint --no-cache` |
| Android bundle export | PASS | `npx.cmd expo export --platform android` |
| FastAPI tests | PASS | `& '.\backend\.venv\Scripts\python.exe' -m unittest discover -s backend -v` — 3 tests passed. Supabase Auth and database calls are mocked; this does not verify a live Supabase project. |

The FastAPI run reports a Starlette deprecation warning about using `httpx` with `TestClient`; the tests pass despite the warning.

## Manual/device checklist

Status: **NOT RUN** — no Android device was attached and no emulator was available in the test environment.

Run these checks on a device or emulator before release:

- [ ] Confirm the two-second LocalScope splash and navigation across Home, Favorites, SOS, and Profile.
- [ ] Confirm service loading, search/category/area filtering, refresh, and recent-call actions.
- [ ] With the API available, confirm refresh fetches services and updates the local cache.
- [ ] Enable airplane mode; confirm cached services remain usable, the offline banner appears, and retry/error UI is recoverable.
- [ ] Add/remove a favorite, restart the app, and verify it persists; confirm removal requires confirmation.
- [ ] Try service calls and SOS calls; confirm the dialer opens and failures show an alert.
- [ ] Add a custom number with a valid phone, reject an invalid phone, edit it, and confirm delete requires confirmation.
- [ ] Verify profile area edits, logout/login behavior, and that cached services remain after logout.
- [ ] With a configured Supabase project, verify favorites and custom-number CRUD against live Auth, database permissions, and RLS.
