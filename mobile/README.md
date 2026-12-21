# Care & Back Mobile (`mobile/`)

Android and cross-platform Expo mobile application for **Care & Back** — Private Medical Travel Concierge for Delhi NCR, India.

## Stack

- React Native + Expo SDK 58
- TypeScript (strict)
- Expo Router (`app/`)
- Supabase (`@supabase/supabase-js`) with `expo-secure-store` session persistence

## Folder Structure

- `app/` — Expo Router screens and navigation (`index`, `(public)`, `(auth)`, `(client)`)
- `components/` — Reusable UI primitives (`BrandHeader`, `Button`, `ScreenContainer`, `StatusNotice`, `SurfaceCard`, `TextField`, `EmptyStateCard`)
- `features/` — Domain modules (`authentication/`, `clients/`, `services/`)
- `hooks/` — Shared hooks (`useAuth`, `useAppTheme`)
- `lib/` — Mobile env config, chunked SecureStore adapter, and Supabase client
- `constants/` — Care & Back design tokens and brand constants
- `assets/` — Brand images and app icons
- `types/` — Shared TypeScript types

## Environment Setup

Copy `mobile/.env.example` to `mobile/.env.local` and set:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-or-anon-key
EXPO_PUBLIC_AUTH_REDIRECT_URL=carenback://auth/callback
```

## Commands

Run inside `mobile/`:

```bash
npm install
npm run typecheck
npm run lint
npx expo start
```
