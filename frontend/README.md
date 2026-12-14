# SpaceFlyover frontend

English · [繁體中文](README.zh-TW.md)

The website. Vue 3, TypeScript, Vite and three.js.

## Development

You need Node.js.

```bash
npm ci
npm run dev
```

Open http://127.0.0.1:5190 .

`/api` is proxied to the local backend at `http://127.0.0.1:3100`. If your backend runs elsewhere, set `SPACEMAP_API_URL`:

```bash
SPACEMAP_API_URL=http://127.0.0.1:3200 npm run dev
```

`VITE_SITE_URL` in `.env` is the site URL used in share previews.

## Commands

| Command | Use |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Type check, then build to `dist/` |
| `npm run preview` | Preview the build |
| `npm run typecheck` | Type check |
| `npm run lint` | ESLint |
| `npm run format` | Format with Prettier |
| `npm test` | Vitest |
| `node scripts/i18n-check.mjs` | Find missing translations |

## Pages

| URL | File | Content |
|---|---|---|
| `/` | `src/views/SatellitesView.vue` | Satellite map and all scales |
| `/?scale=solar` | same | Open a scale directly |
| `/stats` | `src/views/SatelliteStatsView.vue` | Satellite stats and catalog |
| `/about`, `/privacy`, `/terms` | `src/views/DocView.vue` | About, privacy policy, terms of use |

Add `?lang=en`, `?lang=tw` or `?lang=cn` to any URL.

## Scales

| `scale` | Scale | Scene |
|---|---|---|
| none | Earth | `src/lib/satGlobe.ts` |
| `sky` | Traditional sky | `src/lib/spaceScene.ts`, sky chart in `src/lib/skyChart.ts` |
| `solar` | Solar System | `src/lib/solarScene.ts`, `src/lib/spaceBodies.ts` |
| `stars` | Nearby stars | `src/lib/spaceScene.ts`, `src/lib/nearStars.ts` |
| `galaxy` | Milky Way | `src/lib/spaceScene.ts`, `src/lib/milkyWay.ts` |
| `group` | Local Group | `src/lib/spaceScene.ts`, `src/lib/groupObjects.ts` |
| `lani` | Laniakea | `src/lib/laniScene.ts` |
| `web` | Observable universe | `src/lib/webScene.ts` |

Continuous zoom between scales lives in `src/lib/scaleFlight.ts`. Each scale has its own place on a log-distance axis. Two neighboring scales are drawn together at the hand-off, and the same object is the same size in both.

## Code layout

```
src/
  views/                  pages
  components/             shared parts: language switch, footer, logo
  components/satellites/  menus, panels, timeline and search on the map
  components/charts/      charts and number animations
  lib/
    satellites.ts         loads orbital elements and hands them to a Web Worker
    satellites.worker.ts  SGP4 positions, ground tracks and passes
    satGlobe.ts           Earth, satellites and 3D models
    spaceData.ts          planet elements, nearby stars and the Local Group
    blackHole.ts          black hole ray tracing
    formation.ts          nebula, star cluster and galaxy collision animations
  i18n/                   dictionaries and page text
  assets/                 textures, models, star catalogs, photos
```

Satellite positions are computed in a Web Worker. Each frame only interpolates between two precomputed positions, so the main thread stays free.

3D models and large data files load on demand when you enter that scale.

## Translations

The source text is Traditional Chinese, with Simplified Chinese and English translations. See [src/i18n/README.md](src/i18n/README.md).

## Before you send a pull request

```bash
npx prettier --write src/
npm run lint
npm run typecheck
node scripts/i18n-check.mjs
npm test
npm run build
```
