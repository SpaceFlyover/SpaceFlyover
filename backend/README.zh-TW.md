# SpaceFlyover 後端

[English](README.md) · 繁體中文

衛星 API、網頁伺服器和資料抓取程式。同一個 Go 程式，用指令切換。

## 需要

- Go 1.27.5 或更新的版本
- PostgreSQL 16.16 或更新的版本

## 環境變數

| 名稱 | 說明 |
|---|---|
| `DATABASE_URL` | PostgreSQL 連線字串。必填。 |
| `ADDR` | API 監聽位址。預設 `127.0.0.1:3100`。 |
| `SPACETRACK_USER` | Space-Track 帳號。沒有設定時不抓 Space-Track。 |
| `SPACETRACK_PASSWORD` | Space-Track 密碼。 |
| `USER_AGENT` | 抓資料時送出的 User-Agent。預設 `space-map-worker`。 |
| `WEB_DIR` | 前端建置後的 `dist` 資料夾。有設定時 `serve` 也會提供網頁，並依 `?lang=` 輸出對應語言的分享資訊。 |
| `SITE_URL` | 網站網址，用在分享資訊。預設 `https://spaceflyover.com`。 |

## 指令

先建立資料表：

```
go run ./cmd/spacemap migrate
```

啟動 API：

```
go run ./cmd/spacemap serve
```

照排程抓資料：

```
go run ./cmd/spacemap worker
```

手動抓一次：

```
go run ./cmd/spacemap fetch gp
go run ./cmd/spacemap fetch cat
go run ./cmd/spacemap fetch spacetrack
```

## API

- `GET /api/v1/satellites`：運作中的衛星
- `GET /api/v1/satellites/history`：所有繞地球的物體，包含已經墜落的
- `GET /api/v1/satellites/objects`：火箭殘骸、碎片和停用的衛星

## 程式結構

```
cmd/spacemap/            指令進入點
internal/api/            衛星 API，回應加上 ETag 和快取標頭
internal/cache/          記憶體快取，資料更新時清掉
internal/config/         環境變數
internal/fetch/          抓取、排程和最短間隔
internal/migrate/        資料表遷移
internal/screen/         從資料庫組出 API 回應
internal/sources/        CelesTrak 和 Space-Track 的資料管線
internal/web/            網頁和每頁的分享資訊
migrations/              SQL
```

`worker` 抓完資料會用 PostgreSQL 的 NOTIFY 通知 `serve` 清快取。

## 排程

| 工作 | 來源 | 頻率 | 起算時間 | 最短間隔 |
|---|---|---|---|---|
| `gp` | CelesTrak | 每 6 小時 | 01:07 | 2 小時 |
| `cat` | CelesTrak | 每 24 小時 | 03:43 | 12 小時 |
| `spacetrack` | Space-Track | 每 6 小時 | 02:17 | 1 小時 |

時間是臺北時間。

抓取失敗時不重試，等下一次排程。
還沒到最短間隔時，排程和手動抓取都會略過。

CelesTrak 的同一個檔案在更新前重抓會被擋。Space-Track 的 GP 資料一小時最多抓一次。

## 測試

```
gofmt -l .
go vet ./...
go test ./...
```

有設定 `TEST_DATABASE_URL` 時會跑資料庫測試。
測試都在交易裡進行，結束時回滾。
