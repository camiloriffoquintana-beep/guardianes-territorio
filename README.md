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

## License

MIT
