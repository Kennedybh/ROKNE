# Workspace

## Overview

pnpm workspace monorepo using TypeScript. ROKNE — Vehicle Privacy & Active Safety platform.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Auth**: Replit Auth (OpenID Connect + PKCE, `openid-client` v6, cookie-based sessions)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, Tailwind CSS, shadcn/ui, Framer Motion, Lucide Icons
- **Phone**: libphonenumber-js (E.164 formatting, country code picker)
- **QR**: qrcode.react

## ROKNE Features

### Authentication (Replit Auth)
- OIDC + PKCE flow via `openid-client` v6 (`client.discovery()`, not class-based)
- Sessions stored in PostgreSQL `sessions` table (cookie `sid`)
- `GET /api/auth/user` returns ROKNE user with `crashSecret` (used by crash dispatch)
- `GET /api/login?returnTo=/` → redirects to Replit OIDC → `/api/callback` → session cookie
- `GET /api/logout` → clears session → Replit OIDC end-session
- Users auto-created on first login via `upsertUser` (conflict on `replit_id`)
- Frontend: `auth-context.tsx` fetches `/api/auth/user` on mount; `login()`/`logout()` are page redirects

### Onboarding Flow (after first login)
1. **ICE Network** — 3 Emergency Contacts with country code phone pickers
2. **Vehicle Node** — Plate Number, Make, Model, Color, Year; auto-generates ROKNE-ID (UUID)
3. **Medical ID** — Blood Type, Allergies, Critical Info (encrypted at rest via base64 + DB)
4. **Sensor Modules** — Permissions: Location (Always), Motion/Accelerometer, Notifications, Microphone

### Dashboard
- Shield system status with pulse animation
- Vehicle Node card (Plate, Make/Model, Color/Year, ROKNE-ID)
- **ROKNE Tag** — collapsible QR code section pointing to `/v/[ROKNE-ID]`; copy link button
- **System Logs** — collapsible dev-mode simulated message log panel
- Medical ID card (blood type visible, critical info redacted)
- ICE Network contacts list
- Sensor Modules permissions status with animated indicators

### Kinetic Guardian (Crash Detection)
- `useKineticGuardian` hook: GPS velocity (>25 km/h) + DeviceMotion (>18G) threshold
- `CrashOverlay` component: glassmorphic overlay with orange pulse border, 20-second countdown
- Hold-to-dismiss button (1.5s long press) — ring SVG progress indicator
- On countdown=0: POST `/api/crash-alert` → dev mode simulated SMS/call + toast notifications

### Bystander Portal (`/v/:rokneId`)
- Zero-app page — no login required, accessible by anyone who scans the QR
- **Header**: Plate number, vehicle info (never exposes owner PII)
- **Secure Contact**: masked message/call (hides both parties' numbers)
- **Vehicle Status**: Blocked Exit / Lights On / Window Open buttons → notify owner via simulated SMS
- **Emergency Scan**: reveals Medical ID + ICE contacts + one-tap emergency services call

### Dev Mode Messaging (no Twilio needed)
- When `TWILIO_ACCOUNT_SID` is absent, all SMS/calls are simulated
- Logged to `system_logs` PostgreSQL table
- Crash overlay shows toast: "Simulated SMS sent to [number]: [message]"
- Dashboard System Logs panel shows all historical logs
- All copy centralized in `artifacts/api-server/src/lib/templates.ts`

### Order Physical Tag (`/settings/order-tag`)
- Decal preview SVG + perks list
- Quantity selector (1/2/3 tags) with dynamic pricing
- POSTs order to `POST /api/users/:userId/tag-orders` → saved in `tag_orders` table
- Confirmation screen with animation

### Admin Command Center (`/admin`)
- Only accessible to users with `is_admin = true` OR matching `ADMIN_EMAIL` env var
- Dark slate sidebar with 3 tabs: Fulfillment / Nodes / Active Alerts
- **Stats**: total users, vehicles, pending orders
- **Fulfillment**: orders table with status dropdown (pending/shipped/cancelled), CSV export
- **Nodes**: all registered users with role indicator
- **Active Alerts**: recent crash events from `system_logs`
- `GET /api/admin/check` → `{ isAdmin: boolean }` (no auth guard, used by Dashboard)
- Dashboard shows "Admin Command Center" pill button only when `isAdmin = true`
- `POST /api/admin/promote` → toggle any user's admin status

## Architecture

```
artifacts/
  api-server/      — Express API (port 8080, proxied at /api)
    src/lib/messaging.ts  — Dev/prod SMS switching
    src/routes/
      crash-alert.ts      — POST /api/crash-alert
      bystander.ts        — GET/POST /api/v/:rokneId
      system-logs.ts      — GET /api/system-logs
      users.ts            — All user/vehicle/medical/permissions routes
  rokne/           — React+Vite frontend (port from $PORT, at /)
    src/pages/
      Register.tsx        — 5-step onboarding
      Dashboard.tsx       — Main dashboard with QR + logs
      BystanderPortal.tsx — Zero-app bystander portal
    src/components/
      CrashOverlay.tsx    — SOS overlay
      ui/phone-input.tsx  — Country code picker + E.164 formatter
    src/hooks/
      useKineticGuardian.ts — GPS + accelerometer crash detection
lib/
  api-spec/        — OpenAPI 3.1 spec (source of truth)
  api-client-react/ — Generated React Query hooks (via Orval)
  api-zod/         — Generated Zod validators
  db/              — Drizzle ORM schema + migrations
```

## Database Tables
- `sessions` — sid (PK), sess (jsonb), expire — Replit Auth sessions
- `users` — id (UUID PK), replit_id (varchar unique), name, email, phone_encrypted (base64), first_name, last_name, profile_image_url, crash_secret (UUID), **is_admin (boolean, default false)**, created_at, updated_at
- `emergency_contacts` — id, user_id, name, relation, phone, order
- `vehicles` — id, user_id, rokne_id (UUID), plate_number, make, model, color, year
- `medical_id` — id, user_id, blood_type, allergies, critical_info_encrypted
- `permissions` — id, user_id, location/motion/notifications/microphone (enum)
- `system_logs` — id, type, to, message, meta (jsonb), created_at
- `tag_orders` — id (UUID PK), user_id (FK), vehicle_id (nullable FK), serial_id, qty, shipping_address, status ('pending'|'shipped'|'cancelled'), created_at, updated_at

## Environment Variables
- `DATABASE_URL` — PostgreSQL connection string (auto-provided)
- `TWILIO_ACCOUNT_SID` — Optional. Without it, dev mode simulated messaging is active
- `TWILIO_AUTH_TOKEN` — Optional Twilio auth
- `TWILIO_FROM_NUMBER` — Optional Twilio sender number (E.164)
- `ADMIN_EMAIL` — Optional. Email to auto-grant admin access (bypasses `is_admin` DB flag)

## Key Design Decisions
- Phone numbers stored in E.164 format, base64-encoded (not truly encrypted — upgrade to AES if needed)
- ROKNE-ID is the vehicle's public identifier; never exposes user UUID or phone to bystanders
- QR code in dashboard points to `[origin]/v/[ROKNE-ID]` — safe for printing on vehicle
- Simulated messaging always logs to DB for verifiability even without Twilio
