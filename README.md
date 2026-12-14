<p align="center">
  <a href="https://spaceflyover.com"><img src="docs/banner.jpg" alt="SpaceFlyover" width="100%"></a>
</p>

<p align="center">English · <a href="README.zh-TW.md">繁體中文</a></p>

<p align="center">Watch satellites circle Earth in real time, then zoom out to the observable universe.</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-orange" alt="License: AGPL-3.0"></a>
  <a href="https://spaceflyover.com"><img src="https://img.shields.io/website?url=https%3A%2F%2Fspaceflyover.com&label=spaceflyover.com" alt="Website"></a>
  <a href="https://discord.gg/gU5gndueZH"><img src="https://img.shields.io/badge/Discord-join-5865f2?logo=discord&logoColor=white" alt="Discord"></a>
  <br>
  <a href="backend/go.mod"><img src="https://img.shields.io/badge/Go-1.27-00add8?logo=go&logoColor=white" alt="Go"></a>
  <a href="frontend/package.json"><img src="https://img.shields.io/badge/Vue-3-42b883?logo=vuedotjs&logoColor=white" alt="Vue 3"></a>
  <a href="frontend/package.json"><img src="https://img.shields.io/badge/three.js-r187-black?logo=threedotjs&logoColor=white" alt="three.js"></a>
  <a href="backend/migrations"><img src="https://img.shields.io/badge/PostgreSQL-16-4169e1?logo=postgresql&logoColor=white" alt="PostgreSQL"></a>
</p>

<p align="center">
  <a href="https://spaceflyover.com/?lang=en">Website</a> ·
  <a href="https://spaceflyover.com/stats?lang=en">Satellite stats</a> ·
  <a href="https://spaceflyover.com/about?lang=en">About</a> ·
  <a href="https://dashboard.tw">Taiwan Dashboard</a> ·
  <a href="https://discord.gg/gU5gndueZH">Discord</a>
</p>

<p align="center">
  <a href="https://spaceflyover.com/?lang=en"><img src="frontend/public/og/earth-en.jpg" alt="SpaceFlyover showing Earth and its satellites" width="720"></a>
</p>

## Contents

- [About](#about)
- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture](#architecture)
- [Astronomy](#astronomy)
- [Getting started](#getting-started)
- [Project layout](#project-layout)
- [Contributing](#contributing)
- [Credits](#credits)
- [License](#license)

## About

SpaceFlyover is a free 3D map of space.

It is an extension of the [Taiwan Dashboard](https://dashboard.tw) team and a sister site of Taiwan Dashboard. It is made and run by [CLOUDXACT STUDIO](https://cloudxact.com/). It is not affiliated with any government or space agency.

Start at Earth and see the live positions of thousands of satellites. Zoom out through the Solar System, the nearest stars, the Milky Way, the Local Group and the Laniakea Supercluster, all the way to the observable universe.

The site is available in English, Traditional Chinese and Simplified Chinese.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="frontend/public/og/solar-en.jpg" alt="Solar System"><br><sub>Solar System</sub></td>
    <td width="50%"><img src="frontend/public/og/stars-en.jpg" alt="Nearby stars"><br><sub>Nearby stars</sub></td>
  </tr>
  <tr>
    <td><img src="frontend/public/og/galaxy-en.jpg" alt="Milky Way"><br><sub>Milky Way</sub></td>
    <td><img src="frontend/public/og/group-en.jpg" alt="Local Group"><br><sub>Local Group</sub></td>
  </tr>
  <tr>
    <td><img src="frontend/public/og/lani-en.jpg" alt="Laniakea Supercluster"><br><sub>Laniakea Supercluster</sub></td>
    <td><img src="frontend/public/og/web-en.jpg" alt="Observable universe"><br><sub>Observable universe</sub></td>
  </tr>
</table>

## Features

- Satellite map: active satellites, rocket bodies and debris. Search by name or NORAD ID
- Satellite details: orbit, ground track and passes over Taiwan. Space stations and well-known satellites have 3D models
- Timeline: move three days forward or back, or see how many objects were in orbit each year
- Sky view from the ground: constellations, the 28 lunar mansions, the zodiac and a sky chart
- Eight scales: Earth, traditional sky, Solar System, nearby stars, Milky Way, Local Group, Laniakea and the observable universe, with continuous zoom between them
- Solar System: planets, dwarf planets, moons and comets move along their orbits. Switch to true scale
- Milky Way: spiral arms placed from measurements. Black holes, nebulae and star clusters show how they formed
- Local Group: a simulation of the Milky Way and Andromeda colliding
- Satellite stats: satellites by country, orbit types, objects in orbit by year and a searchable satellite catalog
- Sharing: every scale and language has its own preview image

## Architecture

```mermaid
flowchart LR
  ct[CelesTrak] --> worker[Fetch worker]
  st[Space-Track] --> worker
  worker --> db[(PostgreSQL)]
  db --> serve[API server serve]
  serve --> web[Website Vue 3 + three.js]
  web --> calc[Web Worker computes satellite positions]
```

The backend is one Go program. `worker` fetches orbit data on a schedule. `serve` serves the API and the website.

The server only sends orbital elements. Satellite positions are computed in the browser with SGP4, so the server never pushes position updates.

Everything beyond the satellites is static data shipped with the website.

| Part | Built with |
|---|---|
| Backend | Go standard library, pgx |
| Database | PostgreSQL 16 |
| Frontend | Vue 3, TypeScript, Vite, three.js, satellite.js |
| Charts | ApexCharts |

## Astronomy

| What | Method | Source |
|---|---|---|
| Satellite positions | SGP4/SDP4 propagation | GP elements from CelesTrak and Space-Track, [satellite.js](https://github.com/shashwatak/satellite-js) |
| Satellites with stale elements | Keplerian motion from mean elements | |
| Sunlit or in shadow | Cylindrical Earth shadow | |
| Earth rotation | Greenwich mean sidereal time | |
| Sun and Moon | Low-precision solar and lunar position formulas | |
| Planets | Keplerian elements and their rates per century | E. M. Standish, Keplerian Elements for Approximate Positions of the Major Planets, JPL |
| Dwarf planets and Halley's Comet | Keplerian elements | JPL Small-Body Database |
| Voyager probes | Interpolated heliocentric ecliptic positions | JPL Horizons |
| Sky chart | Ascendant, midheaven and Placidus houses | Tested against JPL Horizons longitudes |
| Nearby star motion | Proper motion and radial velocity | HYG Database v4.1 |
| The Sun's motion in the Milky Way | Solar peculiar motion and epicycle approximation | Schönrich 2010, Bovy 2017, McKee 2015, Bennett & Bovy 2019 |
| Spiral arms and bar | Log spirals fitted to measured positions | Reid 2019, Wegg 2015, Dias 2019, GRAVITY |
| Black holes | Ray tracing in the Schwarzschild metric | Flare position from GRAVITY 2018 |
| Local Group | Galaxy positions, shapes and inclinations | McConnachie 2012 and others |
| Milky Way and Andromeda collision | The two galaxy centers attract each other. Stars feel only the centers | |
| Laniakea | Distances from redshift, streamlines from the velocity field | 2MASS Redshift Survey, Cosmicflows-4 |
| Observable universe | Comoving distance in flat ΛCDM, H0 = 70, Ωm = 0.3 | DESI DR1, Quaia, WMAP |
| Zoom between scales | One continuous camera path in log distance | |

Sources and licenses for all data, images and models are listed in [NOTICE](NOTICE).

## Getting started

You need Go 1.27.5+, Node.js and PostgreSQL 16.16+.

```bash
git clone https://github.com/SpaceFlyover/SpaceFlyover.git
cd SpaceFlyover
```

```bash
# Backend, on http://127.0.0.1:3100 by default
cd backend
export DATABASE_URL="postgres://postgres:postgres@localhost:5432/spaceflyover?sslmode=disable"
go run ./cmd/spacemap migrate
go run ./cmd/spacemap fetch gp
go run ./cmd/spacemap serve
```

```bash
# Frontend, open http://127.0.0.1:5190
cd frontend
npm ci
npm run dev
```

`fetch gp` downloads the orbital elements of active satellites from CelesTrak once. CelesTrak updates every two hours, so please don't fetch it repeatedly.

More details:

- [Backend](backend/README.md): commands, environment variables, API and schedule
- [Frontend](frontend/README.md): development, code layout, scales and translations

## Project layout

```
backend/
  cmd/spacemap/         entry point: serve, worker, migrate, fetch
  internal/api/         satellite API
  internal/sources/     CelesTrak and Space-Track pipelines
  internal/web/         web pages and per-page share previews
  migrations/           database tables
frontend/
  src/views/            pages
  src/components/       menus, panels and UI components
  src/lib/              3D scenes, object data and astronomy
  src/i18n/             English, Traditional and Simplified Chinese
  src/assets/           textures, models, star catalogs and photos
docs/                   images for this README
```

## Contributing

- Report problems on [GitHub Issues](https://github.com/SpaceFlyover/SpaceFlyover/issues) or [Discord](https://discord.gg/gU5gndueZH)
- Send code or data changes as a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md)
- Report security issues privately. See [SECURITY.md](SECURITY.md)
- Follow the [Code of Conduct](CODE_OF_CONDUCT.md)

Issues and pull requests are welcome in English or Chinese.

## Credits

- Satellite orbits from [CelesTrak](https://celestrak.org) and [Space-Track.org](https://www.space-track.org)
- Most Earth imagery, Solar System textures and spacecraft models are from NASA
- Star, galaxy and large-scale structure data and photos come from ESA, ESO, DESI and other teams
- The full list is in [NOTICE](NOTICE)

## License

The code is licensed under [AGPL-3.0](LICENSE). If you run a modified version as a service, you must publish your changes.

Images, models and data keep their own licenses. See [NOTICE](NOTICE).

The stats page uses ApexCharts and vue3-apexcharts. They are not open source and are not included in this repository. If you host your own copy, check the [ApexCharts license](https://apexcharts.com/license) first.

---

<p align="center">
  <sub>CLOUDXACT STUDIO · <a href="mailto:support@spaceflyover.com">support@spaceflyover.com</a></sub>
</p>
