# Karachi Pulse

A responsive Next.js App Router dashboard for Karachi. It maps the University Road works from published reports, helps residents send a complaint to the right authority and the Mayor, and collects daily Karachi headlines. No account or API key is needed.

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

- **Overview** at `/` shows the University Road closure, the pipeline deadline, today's headline count, your open reports, the city map, tracked projects and the news.
- **University Road** at `/university-road` maps both carriageways from Numaish to Safoora. Red dashes are closed, purple carries traffic both ways, amber is open beside construction and green is new and open. Select a stretch or pin for diversions, the builder, the deadline and sources. Tap anywhere else to drop a pin and report a problem there. **Check my trip** lists the works between two landmarks for your direction. Each entry has its own link, such as `/university-road#hassan-nipa`.
- **Projects** at `/projects` searches all project areas. University Road and the Green Line extension are sourced. The rest are marked Sample and are made up.
- **Traffic & News** at `/traffic` groups the last seven days of headlines by day, with topic filters, search, a University Road filter, and today's weather and air quality. Speeds for other roads are samples.
- **Leadership** at `/leadership` lists dated milestones with a link to each report.
- **Complaints** at `/complaints` lists your reports and some samples. **Report Issue** takes a category, place, severity, description and optional photo. The next screen offers the responsible authority and the Mayor by email, WhatsApp, phone or official form, with the message already written.

## Files

| Path | Responsibility |
| --- | --- |
| `app/` | Root layout, overview, five section routes, the `api/news` route, loading UI, icon and global styling |
| `components/shell.tsx`, `context.ts` | Navigation, live ticker, theme, state, storage synchronization, dialogs |
| `components/city-map.tsx`, `map-surface.tsx` | Layer controls, interactive projected lines, markers, MapLibre and fallback |
| `components/university-road.tsx`, `corridor-map.tsx` | University Road page, carriageway lines, pins and landmarks |
| `components/overview.tsx`, `analytics.tsx`, `news.tsx`, `use-news.ts` | Dashboard, charts, tracker, headlines and refresh |
| `components/sections.tsx`, `inspection.tsx` | Directory, traffic, initiatives and project details |
| `components/complaints.tsx`, `send-report.tsx`, `ui.tsx` | Reporting, sending to authorities, GPS, images, tickets, filters and shared controls |
| `data/corridor.ts`, `corridor-geometry.ts` | University Road works with sources, and road lines from OpenStreetMap |
| `data/authorities.ts` | Published contact details and which authority gets which report |
| `data/projects.ts` | Typed projects and coordinates, derived GeoJSON FeatureCollection named roads |
| `data/feed.ts` | TrafficProvider interface, sample speeds, monthly data, initiatives and milestones |
| `data/complaints.ts` | Categories, sample tickets, message text, ID generator and validation |
| `lib/` | News feeds and sorting, distance along a road, camera projection, map styles |
| `public/` | Local maps, building GeoJSON, photos, skyline and credits |
| `scripts/` | Optional map regeneration and responsive screenshot helper |
| `tests/` | Node unit tests and Playwright browser checks |

## Map data and imagery

The camera starts over Karachi at 48°. The city overview uses locally rendered [OpenFreeMap](https://openfreemap.org/) vector data with building and corridor extrusions. At zoom 13 and above the browser requests additional keyless road and building tiles. Users without WebGL get a pan-and-zoom perspective map with projected, clickable routes and markers. Extra online detail and building extrusions require WebGL. See [map credits](public/map/README.md) for OpenStreetMap data and licensing. The local assets are already built. To refresh from the online source run `node scripts/map.mjs` after clearing the ignored .karachi-cache directory. The script uses a fixed Karachi bounding box.

The optional `NEXT_PUBLIC_MAPBOX_TOKEN` in .env.local enables a satellite underlay at high zoom. Use a public, URL-restricted token suitable for browser use. Rebuild after changing it. Without a token the app uses OpenFreeMap alone. Any Mapbox usage is subject to that provider’s terms.

[The Sindh PPP Unit](https://pppunitsindh.gov.pk/malir-expressway-project/) describes Malir Expressway and Shahrah-e-Bhutto as one route. They are separately switchable western and eastern work packages here. Completion is the arithmetic mean across the segments being displayed. The comparison slider uses conceptual imagery. [Image-generation prompt and assets](public/images/README.md).

## What is real and what is not

- **From published reports:** University Road, the Green Line extension and the milestones. Every entry shows its source and date. Nothing updates these automatically. To change one, edit `data/corridor.ts` or `data/projects.ts`, set `reported` and add the source.
- **Live:** headlines come from publishers' own RSS feeds, and weather and air quality from [Open-Meteo](https://open-meteo.com/). The server checks them at most every ten minutes. Only headlines and links are shown. Check each publisher's RSS terms, and Open-Meteo's non-commercial limit, before a commercial launch.
- **Samples:** all other projects, speeds, budgets and complaints. They carry a Sample label or a dashed pin.

There is no live traffic speed. That needs a provider with an API key, connected through `TrafficProvider` in `data/feed.ts`.

Reports are never sent by the app. The reader sends them from their own email, phone or the official form, and the app only records which option they opened. We found no public API for sending them automatically. Contact details were checked on 24 December 2026, except the KMC address, because KMC's site could not be opened.

The browser stores tickets, resized photos and votes under `kp-records-v1`, the last headlines under `kp-news-v1` and the theme under `kp-theme`. Clearing site data removes them. There is no account, sync or central database, so residents cannot see each other's reports. A public deployment that shares reports needs a ticket service, photo storage, moderation and privacy controls. English is the only published language.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

For browser checks, run the development or production server and have Google Chrome installed. Run `npm run test:e2e` in a second terminal. Set PREVIEW_URL to override the default http://localhost:3000. The test browser uses isolated storage, simulated GPS and a sample photo. No agency receives test data.
