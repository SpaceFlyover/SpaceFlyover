# SpaceFlyover backend

English · [繁體中文](README.zh-TW.md)

The satellite API, web server and data fetcher. One Go program with several commands.

## Requirements

- Go 1.27.5 or later
- PostgreSQL 16.16 or later

## Environment variables

| Name | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string. Required. |
| `ADDR` | API listen address. Default `127.0.0.1:3100`. |
| `SPACETRACK_USER` | Space-Track username. Space-Track is skipped when unset. |
| `SPACETRACK_PASSWORD` | Space-Track password. |
| `USER_AGENT` | User-Agent sent when fetching data. Default `space-map-worker`. |
| `WEB_DIR` | The frontend `dist` folder. When set, `serve` also serves the website with share previews for each `?lang=`. |
| `SITE_URL` | Site URL used in share previews. Default `https://spaceflyover.com`. |

## Commands

Create the tables first:

```
go run ./cmd/spacemap migrate
```

Start the API:

```
go run ./cmd/spacemap serve
```

Fetch data on a schedule:

```
go run ./cmd/spacemap worker
```

Fetch once by hand:

```
go run ./cmd/spacemap fetch gp
go run ./cmd/spacemap fetch cat
go run ./cmd/spacemap fetch spacetrack
```

## API

- `GET /api/v1/satellites`: active satellites
- `GET /api/v1/satellites/history`: every object that has orbited Earth, including decayed ones
- `GET /api/v1/satellites/objects`: rocket bodies, debris and inactive satellites

## Code layout

```
cmd/spacemap/            command entry point
internal/api/            satellite API with ETag and cache headers
internal/cache/          in-memory cache, cleared when data changes
internal/config/         environment variables
internal/fetch/          fetching, schedule and minimum gaps
internal/migrate/        database migrations
internal/screen/         builds API responses from the database
internal/sources/        CelesTrak and Space-Track pipelines
internal/web/            web pages and per-page share previews
migrations/              SQL
```

After a fetch, `worker` uses PostgreSQL NOTIFY to tell `serve` to clear its cache.

## Schedule

| Job | Source | Every | Starts at | Minimum gap |
|---|---|---|---|---|
| `gp` | CelesTrak | 6 hours | 01:07 | 2 hours |
| `cat` | CelesTrak | 24 hours | 03:43 | 12 hours |
| `spacetrack` | Space-Track | 6 hours | 02:17 | 1 hour |

Times are Taipei time (UTC+8).

Failed fetches are not retried. The next scheduled run tries again.
Both scheduled and manual fetches are skipped until the minimum gap has passed.

CelesTrak blocks repeated downloads of the same file before it updates. Space-Track allows GP data at most once an hour.

## Tests

```
gofmt -l .
go vet ./...
go test ./...
```

Database tests run when `TEST_DATABASE_URL` is set.
Each test runs in a transaction that is rolled back at the end.
