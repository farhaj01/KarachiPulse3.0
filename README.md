# Karachi Pulse

A responsive Next.js App Router demonstration of a Karachi civic dashboard. The default map, fonts and images are included. No account or API key is needed.

![Karachi Pulse dashboard](docs/overview.webp)

## Start locally

Use Node.js 22.18+ or 24+ and npm. Run these commands from the project directory.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For a production build, stop the development server on that port and run the following.

```sh
npm run build
npm start
```

The app uses TypeScript, React, Tailwind CSS, Inter, Plus Jakarta Sans, Lucide, Framer Motion, MapLibre GL JS and Recharts. Deployment requires a Next.js compatible Node server. Serve over HTTPS for browser geolocation outside localhost.

## Try the portal

- **Overview** at `/` shows current simulated metrics, the map, priority projects, district completion, monthly spending and progress, stormwater readiness, and city advisories. The two map buttons marked + and − zoom. Drag to pan, switch between 3D and overhead, and use the target button to reset. Road lines and markers open project details. Zoom in to see individual segment markers.
- **Projects** at `/projects` searches the ten project areas and twenty segments by name, project code or agency. Each drawer includes progress, a phase timeline, simulated traffic and diversions, an ETA, responsible organizations, and an illustrative before/after slider. Report a problem directly from a segment.
- **Traffic & News** at `/traffic` provides simulated speeds every 15 seconds, congestion filters and timestamped, category-filtered notices. The header ticker can be paused.
- **Leadership** at `/leadership` links Sindh programs and KMC milestones to the relevant work zones.
- **Complaints** at `/complaints` supports ticket ID, keyword, stage, category and severity filters. Choose **Report Issue**, select an area or GPS location, refine the pin, choose severity, enter a description, and optionally attach a JPEG, PNG or WebP up to 8 MB. The demo assigns an authority and generates a Karachi-year tracking ID. Open the ticket or search for the ID to review it. **I see this too** toggles one vote per browser profile.

## Files

| Path | Responsibility |
| --- | --- |
| `app/` | Root layout, overview, four pre-rendered section routes, loading UI, icon and global styling |
| `components/shell.tsx`, `context.ts` | Navigation, live ticker, theme, state, storage synchronization, dialogs |
| `components/city-map.tsx`, `map-surface.tsx` | Layer controls, interactive projected lines, markers, MapLibre and fallback |
| `components/overview.tsx`, `analytics.tsx`, `news.tsx` | Dashboard, charts, tracker and advisories |
| `components/sections.tsx`, `inspection.tsx` | Directory, traffic, initiatives and project details |
| `components/complaints.tsx`, `ui.tsx` | Reporting, GPS, images, tickets, filters and shared controls |
| `data/projects.ts` | Typed projects and coordinates, derived GeoJSON FeatureCollection named roads |
| `data/feed.ts` | TrafficProvider interface, simulated samples, notices, monthly data, initiatives and milestones |
| `data/complaints.ts` | Categories, authority routing, sample tickets, ID generator and validation |
| `lib/` | Camera projection, map styles and raised corridor polygons |
| `public/` | Local maps, building GeoJSON, photos, skyline and credits |
| `scripts/` | Optional map regeneration and responsive screenshot helper |
| `tests/` | Node unit tests and Playwright browser checks |

## Map data and imagery

The camera starts over Karachi at 48°. The city overview uses locally rendered [OpenFreeMap](https://openfreemap.org/) vector data with building and corridor extrusions. At zoom 13 and above the browser requests additional keyless road and building tiles. Users without WebGL get a pan-and-zoom perspective map with projected, clickable routes and markers. Extra online detail and building extrusions require WebGL. See [map credits](public/map/README.md) for OpenStreetMap data and licensing. The local assets are already built. To refresh from the online source run `node scripts/map.mjs` after clearing the ignored .karachi-cache directory. The script uses a fixed Karachi bounding box.

The optional `NEXT_PUBLIC_MAPBOX_TOKEN` in .env.local enables a satellite underlay at high zoom. Use a public, URL-restricted token suitable for browser use. Rebuild after changing it. Without a token the app uses OpenFreeMap alone. Any Mapbox usage is subject to that provider’s terms.

[The Sindh PPP Unit](https://pppunitsindh.gov.pk/malir-expressway-project/) describes Malir Expressway and Shahrah-e-Bhutto as one route. They are separately switchable western and eastern work packages here. Completion is the arithmetic mean across the segments being displayed. The comparison slider uses conceptual imagery. [Image-generation prompt and assets](public/images/README.md).

## Demo boundaries

Only the base geography is sourced map data. Program milestones, contractor labels, measurements, budgets, alerts and sample complaints are fictitious examples. Do not rely on these for journeys or official information. No complaint or photo is sent to a public authority. The authority badge is a category lookup, and newly submitted tickets remain at Submitted. The seed records illustrate all four states. No backend credentials are needed.

The current browser stores tickets, resized photos and votes under `kp-records-v1` and the theme under `kp-theme`. Clearing site data removes them. There is no account, cross-device sync or central database. A storage quota error raises a visible warning. The language menu includes the requested Urdu placeholder. English is the only published translation.

For a public deployment, replace the traffic provider with verified data and connect a persistent ticket service with authenticated status updates, agency integrations, photo storage, consent, moderation and privacy controls. Keep sensitive ticket details separate from the public feed.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

For browser checks, run the development or production server and have Google Chrome installed. Run `npm run test:e2e` in a second terminal. Set PREVIEW_URL to override the default http://127.0.0.1:3000. The test browser uses isolated storage, simulated GPS and a sample photo. No agency receives test data.
