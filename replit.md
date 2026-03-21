# Workspace

## Overview

pnpm workspace monorepo using TypeScript. ROKNE — Vehicle Privacy & Active Safety platform.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, Tailwind CSS, shadcn/ui, Framer Motion, Lucide Icons

## ROKNE Features

### Registration Flow (5 steps)
1. **Identity Core** — User Profile: Name, Encrypted Phone, Email
2. **ICE Network** — 3 Emergency Contacts (Name, Relation, Phone)
3. **Vehicle Node** — Plate Number, Make, Model, Color, Year; auto-generates ROKNE-ID (UUID)
4. **Medical ID** — Blood Type, Allergies, Critical Info (encrypted at rest via base64 + DB)
5. **Sensor Modules** — Permissions: Location (Always), Motion/Accelerometer, Notifications, Microphone

### Dashboard
- Shield system status indicator
- Vehicle node card with ROKNE-ID
- ICE Network contacts
- Sensor Modules / permissions status
- Medical ID status (shows "[ENCRYPTED]" for critical info)

### Branding
- Background: `#0F172A` (deep charcoal/navy)
- Glassmorphic cards: `backdrop-blur-[15px]`, `border-white/5`
- Accent: cyan (`#06B6D4`) / electric blue
- Font: Inter

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── rokne/              # ROKNE web app (React + Vite, at /)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
```

## Database Schema

- `users` — ID (UUID), name, email, phone_encrypted
- `emergency_contacts` — ID, user_id (FK), name, relation, phone, order (1-3)
- `vehicles` — ID, user_id (FK), rokne_id (UUID auto-gen), plate_number, make, model, color, year
- `medical_id` — ID, user_id (FK), blood_type, allergies, critical_info_encrypted
- `permissions` — ID, user_id (FK), location, motion, notifications, microphone (status enum)

## API Endpoints

All endpoints under `/api`:
- `GET /api/healthz`
- `POST /api/users/register`
- `GET /api/users/:id`
- `GET/POST /api/users/:id/emergency-contacts`
- `GET/POST /api/users/:id/vehicles`
- `GET/PUT /api/users/:id/medical`
- `GET/PUT /api/users/:id/permissions`

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — only emit `.d.ts` files during typecheck
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes

## Packages

### `artifacts/api-server` (`@workspace/api-server`)
Express 5 API server. Routes in `src/routes/`.

### `artifacts/rokne` (`@workspace/rokne`)
ROKNE web app at path `/`. React + Vite with glassmorphic dark theme.

### `lib/db` (`@workspace/db`)
Database layer using Drizzle ORM with PostgreSQL.

### `lib/api-spec` (`@workspace/api-spec`)
OpenAPI 3.1 spec and Orval config.

### `lib/api-zod` (`@workspace/api-zod`)
Generated Zod schemas from the OpenAPI spec.

### `lib/api-client-react` (`@workspace/api-client-react`)
Generated React Query hooks from the OpenAPI spec.
