# Guardianes del Territorio

Offline-first Progressive Web App for collaborative environmental observation mapping. Users record geolocated experiences with nature — wildlife encounters, environmental changes, care practices, threats, and special moments — which are displayed on an interactive map.

Originally built for environmental research in Chilean coastal territories (wetlands, beaches, ocean).

## Tech stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TypeScript, Vite |
| **Mapping** | Leaflet, react-leaflet, marker clustering |
| **State** | Zustand, Immer |
| **Offline storage** | Dexie.js (IndexedDB), sync queue |
| **Backend** | Supabase (PostgreSQL, Auth, Storage, Edge Functions) |
| **AI synthesis** | Anthropic Claude API via Supabase Edge Functions |
| **UI components** | Radix UI (Dialog, Select, Slider, Toast) |
| **PWA** | vite-plugin-pwa, Workbox service worker |
| **Validation** | Zod |
| **i18n** | Spanish / English |

## Key features

- **Experience capture** — Record observations with geolocation, photos (client-side compressed), emotional state, and temporal reference
- **Offline-first** — Full IndexedDB persistence with automatic sync when online. Works in areas with no connectivity
- **Interactive map** — Leaflet with custom color-coded markers by category, clustering, and animated connections
- **AI area synthesis** — Summarizes observations in a geographic area using Claude API (rate-limited, server-side)
- **PWA** — Installable, with service worker caching for map tiles (30-day), photos (7-day), and API responses (5-min)
- **Multilingual** — Spanish and English support

## Architecture

```
src/
├── pages/            # Home, Map, NewExperience, Settings
├── components/
│   ├── map/          # MapContainer, markers, ripples, connections
│   └── experience/   # LocationPicker, form components
├── services/
│   ├── offline/      # Dexie DB, sync manager, sync queue
│   ├── supabase/     # Auth, experiences CRUD, storage
│   └── ai/           # Synthesis API calls
├── context/          # Auth, Online status, Language
├── hooks/            # useExperiences, useGeolocation, useCamera
├── types/            # TypeScript interfaces (Experience, Category, Emotion)
└── config/           # Map config, visual settings
```

## Setup

```bash
# Install dependencies
npm install

# Copy environment config
cp .env.example .env.local
# Edit .env.local with your Supabase project URL and anon key

# Start dev server
npm run dev

# Build for production
npm run build
```

Requires a Supabase project with Auth, Storage, and the Edge Function in `supabase/functions/synthesize/` deployed. The Anthropic API key is configured server-side in Supabase Edge Functions — never exposed to the client.

## Supabase bootstrap

1. Create a new Supabase project.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Apply migrations in order from `supabase/migrations/00001` to `00011`.
4. Migration `00011` creates/updates the public storage bucket `experience-photos` and storage policies.
5. Deploy `supabase/functions/synthesize/` only if you want to validate AI synthesis in this cycle.
6. Configure `ANTHROPIC_API_KEY` in Supabase Edge Function secrets before invoking `synthesize`.

The app assumes an empty Supabase project can be bootstrapped from migrations only, without extra manual SQL setup.

## Public documentation

This repository uses `docs-public/` for curated, publishable documentation.

Working notes, internal review materials, and uncurated process documents stay in the local `docs/` folder and are not intended for the first public push.

## Manual smoke checklist

- `npm run lint`
- `npm run build`
- First launch: choose "solo ver mapa" and verify `/new-experience` redirects back to the map.
- Anonymous flow: set an `apodo`, save offline, reconnect, and confirm the record syncs with `apodo`, `source_type`, and `device_hash`.
- Authenticated flow: save a record with photo, sync it, then edit/sync again without losing H1 fields.
- Sync status: verify `offline`, `pending`, `syncing`, `error`, and `synced` states are understandable and actionable.

## License

MIT
