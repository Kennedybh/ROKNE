---
title: Kinetic Guardian crash detection
---
# Kinetic Guardian Crash Detection

## What & Why

Implement ROKNE's core safety feature — a real-time crash detection engine that monitors device sensors (GPS velocity + accelerometer G-force) and, on impact, triggers a full-screen emergency overlay with a 20-second countdown before automatically alerting all ICE contacts via SMS and initiating a responsiveness call to the user.

## Done looks like

- A `useKineticGuardian` sensor hook runs continuously in the background once a user is logged in, watching GPS speed and device motion. Sensor monitoring only activates when speed exceeds 25 km/h.
- When the accelerometer reports a peak G-force above 18G, a full-screen `CrashOverlay` component immediately appears on top of all other content, regardless of what page the user is on.
- The overlay has a frosted-glass surface, a slow pulsating orange border animation, and a countdown from 20 seconds with the text "Impact Detected. Notifying Emergency Contacts in [X] seconds."
- A single large "HALT — I AM SAFE" button requires a continuous 1.5-second long-press (with visible hold-progress indicator) to dismiss without triggering alerts.
- If the countdown reaches zero without cancellation, the app calls `POST /api/crash-alert` with the user's ID and last known GPS coordinates.
- The backend fetches the user's ICE contacts and name, then uses Twilio to send an SMS to each contact in the format: "ROKNE ALERT: [User Name] has been in a high-impact event. Location: https://maps.google.com/?q=[lat],[lon]"
- The backend also uses Twilio to initiate an outbound call to the user's phone to check responsiveness.
- A Twilio integration is set up with credentials stored as environment variables (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`).

## Out of scope

- Native iOS/Android permissions for device motion (web DeviceMotionEvent used instead)
- Real-time server push or WebSockets for status updates
- Crash event history/logging to the database
- Emergency services (911) dispatch

## Tasks

1. **Sensor hook (`useKineticGuardian`)** — Create a React hook that uses the browser Geolocation API (`watchPosition`) to track GPS velocity and `window.addEventListener('devicemotion')` to read accelerometer magnitude. The hook exposes a `triggered` boolean that turns true when speed > 25 km/h AND G-force exceeds 18G. It also tracks `lastKnownPosition` (lat/lng).

2. **Crash overlay component (`CrashOverlay`)** — Build a full-screen React component that renders above everything when `triggered` is true. It uses Framer Motion for a pulsating orange border (slow breathe animation). The countdown runs from 20 to 0. The "HALT — I AM SAFE" button uses `onPointerDown`/`onPointerUp` to detect a 1.5-second sustained hold, showing a circular progress ring while held. On successful hold, dismiss the overlay and reset the hook. On countdown reaching 0, POST to `/api/crash-alert`.

3. **App-level overlay mount** — Mount `CrashOverlay` inside `App.tsx` within `AuthProvider` but outside the router, so it appears over all routes. Pass `userId` and `lastKnownPosition` from the sensor hook.

4. **OpenAPI spec update + codegen** — Add `POST /api/crash-alert` to `lib/api-spec/openapi.yaml` with a request body of `{ userId, lat, lon }` and a simple response. Run codegen to generate the hook and Zod schema.

5. **Backend crash-alert route** — Add `POST /api/crash-alert` handler in `artifacts/api-server/src/routes/`. It looks up the user (name + decrypted phone) and their ICE contacts from the database, then calls Twilio to send SMS to each ICE contact and initiate a call to the user's phone. Install `twilio` npm package in `artifacts/api-server`.

6. **Twilio credentials setup** — Request `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_NUMBER` as environment secrets. The route reads these from `process.env` and fails gracefully if missing (logs error, returns 503).

## Relevant files

- `artifacts/rokne/src/App.tsx`
- `artifacts/rokne/src/store/auth-context.tsx`
- `artifacts/rokne/src/pages/Dashboard.tsx`
- `artifacts/rokne/src/components/ui/glass-card.tsx`
- `artifacts/api-server/src/routes/users.ts`
- `artifacts/api-server/src/routes/index.ts`
- `artifacts/api-server/package.json`
- `lib/api-spec/openapi.yaml`
- `lib/db/src/schema/users.ts`
- `lib/db/src/schema/emergency-contacts.ts`