# Impact Climat

Experimental Next.js prototype for exploring climate-related map layers over France. The interface uses the French Government Design System (DSFR) and MapLibre GL.

This is not the official DRIAS portal. Several pages are placeholders.

## What works today

- Homepage with links to the three thematic spaces
- Interactive map at `/visualiser`
  - Toggle WMS and WMTS layers, and set opacity on active layers
  - CMIP6 temperature and precipitation anomaly layers from the World Bank Climate Change Knowledge Portal, with P10 / P50 / P90 percentile selection
  - Sea-level rise layers from BRGM
  - Flood and geological risk layers from Géorisques and BRGM
  - ZNIEFF protected areas (INPN/MNHN), forest inventory and land cover (IGN), hydrography (Sandre)
  - Department, region, and national boundaries
  - Click the map to show coordinates
- `/donnees` explains planned download formats; download and STAC access are marked as under development
- `/accompagnement` lists guidance topics and a short FAQ; linked subpages are not implemented

Selector components for RCP scenarios, time periods, and climate indicators exist under `src/components/data/`, but they are not mounted on the current pages. The map is driven by the layer list in `src/lib/climate/layers.ts`.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts: `npm run build`, `npm start`, `npm run lint`.

## Pages

| Route | Role |
|-------|------|
| `/` | Homepage |
| `/visualiser` | Interactive map |
| `/donnees` | Data page (placeholder) |
| `/accompagnement` | Guidance page (index only) |

The header and footer also link to routes that are not implemented yet (`/compte`, `/accompagnement/guide`, legal pages).

## Project structure

```
impact-climat/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── page.tsx            # Homepage
│   │   ├── visualiser/         # Map page
│   │   ├── donnees/            # Data page
│   │   ├── accompagnement/     # Guidance page
│   │   └── api/wms/            # WMS proxy for hosts that need CORS or reprojection
│   ├── components/
│   │   ├── layout/             # Header, Footer
│   │   ├── map/                # ClimateMap, Legend, MapSidebar
│   │   └── data/               # Layer controls (and unused selector components)
│   ├── lib/climate/            # Layer and indicator configuration
│   ├── stores/                 # Zustand map state
│   └── types/                  # TypeScript types
└── public/                     # Static assets
```

## Map layers

Layer definitions live in `src/lib/climate/layers.ts`. Categories used by the sidebar are `climate`, `risk`, `reference`, `environment`, and `exposure`.

Sources currently configured:

- World Bank CCKP / THREDDS WMS for CMIP6 temperature and precipitation anomalies
- BRGM for sea-level rise and underground cavities
- Géorisques for flood zones and clay shrink-swell risk
- IGN Geoplateforme for forest inventory, agricultural parcels, and OCS GE land cover
- INPN / Carmen Carto for ZNIEFF
- Sandre for watercourses
- GeoJSON administrative boundaries loaded from `gregoiredavid/france-geojson`

Some WMS hosts are requested through `/api/wms` because they do not send CORS headers or only support EPSG:4326. The proxy allowlist is in `src/app/api/wms/route.ts`.

IGN WMS layers are rate-limited and can load slowly.

## Adding a WMS layer

Add an entry to the matching array in `src/lib/climate/layers.ts`, for example:

```typescript
{
  id: "unique-layer-id",
  name: "Layer display name",
  url: "https://wms-service-url/wms",
  layers: "layer_name",
  version: "1.3.0",
  format: "image/png",
  transparent: true,
  attribution: "© Data Provider",
  opacity: 0.7,
  visible: false,
  category: "climate", // climate | risk | reference | environment | exposure
  needsProxy: true,    // if the host blocks browser CORS
  crs: "EPSG:4326",    // if the server does not support Web Mercator
}
```

If the host is proxied, add it to `ALLOWED_WMS_HOSTS` in `src/app/api/wms/route.ts`.

## Technology stack

- Next.js 14 (App Router) and React 18
- TypeScript
- DSFR (`@codegouvfr/react-dsfr`)
- MapLibre GL and `react-map-gl`
- Zustand
- Tailwind utilities

## License

MIT
