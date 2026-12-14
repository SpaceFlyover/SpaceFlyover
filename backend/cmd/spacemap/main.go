// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5"
	_ "github.com/jackc/pgx/v5/stdlib"

	"space-map/backend/internal/api"
	"space-map/backend/internal/config"
	"space-map/backend/internal/fetch"
	"space-map/backend/internal/migrate"
	"space-map/backend/internal/screen"
	"space-map/backend/internal/sources/celestrak"
	"space-map/backend/internal/sources/spacetrack"
	"space-map/backend/internal/web"
)

const usage = `用法：spacemap <指令>

  serve                     啟動 HTTP API
  worker                    照排程抓資料
  migrate                   套用資料庫 migration
  fetch <gp|cat|spacetrack> 手動抓一次
`

func main() {
	slog.SetDefault(slog.New(slog.NewTextHandler(os.Stderr, nil)))
	if len(os.Args) < 2 {
		fmt.Fprint(os.Stderr, usage)
		os.Exit(2)
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	cfg := config.Load()
	var err error
	switch os.Args[1] {
	case "serve":
		err = serve(ctx, cfg)
	case "worker":
		err = worker(ctx, cfg)
	case "migrate":
		err = runMigrate(ctx, cfg)
	case "fetch":
		err = runFetch(ctx, cfg, os.Args[2:])
	case "help", "-h", "--help":
		fmt.Print(usage)
		return
	default:
		fmt.Fprint(os.Stderr, usage)
		os.Exit(2)
	}
	if err != nil {
		slog.Error(err.Error())
		os.Exit(1)
	}
}

func openDB(ctx context.Context, cfg config.Config) (*sql.DB, error) {
	if err := cfg.RequireDB(); err != nil {
		return nil, err
	}
	db, err := sql.Open("pgx", cfg.DatabaseURL)
	if err != nil {
		return nil, errors.New("DATABASE_URL 格式不正確")
	}
	db.SetMaxOpenConns(8)
	db.SetConnMaxIdleTime(5 * time.Minute)
	pingCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	if err := db.PingContext(pingCtx); err != nil {
		db.Close()
		return nil, fmt.Errorf("連不上資料庫：%w", err)
	}
	return db, nil
}

func newEnv(db *sql.DB, cfg config.Config) fetch.Env {
	return fetch.Env{DB: db, Fetch: fetch.NewFetcher(cfg.UserAgent), Now: time.Now, Logger: slog.Default()}
}

func jobs(cfg config.Config) []fetch.Job {
	const h, m = time.Hour, time.Minute
	return []fetch.Job{
		{Pipeline: &celestrak.GPPipeline{URL: celestrak.DefaultGPURL}, Schedule: fetch.Schedule{Every: 6 * h, Offset: 1*h + 7*m}},
		{Pipeline: &celestrak.CatPipeline{URL: celestrak.DefaultCatURL}, Schedule: fetch.Schedule{Every: 24 * h, Offset: 3*h + 43*m}},
		{Pipeline: &spacetrack.Pipeline{User: cfg.SpaceTrackUser, Password: cfg.SpaceTrackPassword},
			Schedule: fetch.Schedule{Every: 6 * h, Offset: 2*h + 17*m}},
	}
}

const noSpaceTrack = "沒有設定 SPACETRACK_USER 和 SPACETRACK_PASSWORD，略過 Space-Track"

func worker(ctx context.Context, cfg config.Config) error {
	db, err := openDB(ctx, cfg)
	if err != nil {
		return err
	}
	defer db.Close()
	w := &fetch.Worker{Env: newEnv(db, cfg)}
	for _, j := range jobs(cfg) {
		if st, ok := j.Pipeline.(*spacetrack.Pipeline); ok && !st.Configured() {
			slog.Info(noSpaceTrack)
			continue
		}
		w.Jobs = append(w.Jobs, j)
	}
	slog.Info("worker 啟動", "jobs", len(w.Jobs))
	w.Start(ctx)
	return nil
}

func runFetch(ctx context.Context, cfg config.Config, args []string) error {
	names := map[string]int{"gp": 0, "cat": 1, "spacetrack": 2}
	if len(args) != 1 {
		return errors.New("用法：spacemap fetch <gp|cat|spacetrack>")
	}
	i, ok := names[strings.ToLower(args[0])]
	if !ok {
		return fmt.Errorf("不認得 %q，可以用 gp、cat、spacetrack", args[0])
	}
	p := jobs(cfg)[i].Pipeline
	if st, ok := p.(*spacetrack.Pipeline); ok && !st.Configured() {
		return errors.New(noSpaceTrack)
	}
	db, err := openDB(ctx, cfg)
	if err != nil {
		return err
	}
	defer db.Close()
	start := time.Now()
	res, err := fetch.Run(ctx, newEnv(db, cfg), p)
	if err != nil {
		return err
	}
	slog.Info("抓取完成", "job", p.Dataset().ID, "fetched", res.RowsFetched, "changed", res.RowsInserted,
		"took", time.Since(start).Round(time.Second))
	return nil
}

func runMigrate(ctx context.Context, cfg config.Config) error {
	db, err := openDB(ctx, cfg)
	if err != nil {
		return err
	}
	defer db.Close()
	applied, err := migrate.Up(ctx, db)
	if err != nil {
		return err
	}
	if len(applied) == 0 {
		slog.Info("沒有要套用的 migration")
	}
	for _, n := range applied {
		slog.Info("已套用", "migration", n)
	}
	return nil
}

func serve(ctx context.Context, cfg config.Config) error {
	db, err := openDB(ctx, cfg)
	if err != nil {
		return err
	}
	defer db.Close()
	svc := screen.New(db)
	go listen(ctx, cfg.DatabaseURL, svc)

	var handler http.Handler = api.New(svc, db)
	if cfg.WebDir != "" {
		site, err := web.New(cfg.WebDir, cfg.SiteURL)
		if err != nil {
			return err
		}
		mux := http.NewServeMux()
		mux.Handle("/api/", handler)
		mux.Handle("/", site)
		handler = mux
	}
	srv := &http.Server{
		Addr:              cfg.Addr,
		Handler:           secure(handler),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      2 * time.Minute,
		IdleTimeout:       2 * time.Minute,
		MaxHeaderBytes:    64 << 10,
	}
	errCh := make(chan error, 1)
	go func() {
		slog.Info("server listening", "addr", cfg.Addr)
		errCh <- srv.ListenAndServe()
	}()
	select {
	case err := <-errCh:
		return err
	case <-ctx.Done():
	}
	slog.Info("shutting down")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		return err
	}
	if err := <-errCh; !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}

// listen 收到 worker 的資料更新通知就清掉對應的快取。斷線重連後全部清掉
func listen(ctx context.Context, url string, svc *screen.Service) {
	reconnect := false
	for ctx.Err() == nil {
		err := listenOnce(ctx, url, svc, reconnect)
		if ctx.Err() != nil {
			return
		}
		slog.Warn("資料更新通知中斷，5 秒後重連", "error", err)
		reconnect = true
		select {
		case <-ctx.Done():
			return
		case <-time.After(5 * time.Second):
		}
	}
}

func listenOnce(ctx context.Context, url string, svc *screen.Service, reconnect bool) error {
	conn, err := pgx.Connect(ctx, url)
	if err != nil {
		return err
	}
	defer conn.Close(context.WithoutCancel(ctx))
	if _, err := conn.Exec(ctx, "LISTEN "+fetch.DatasetChannel); err != nil {
		return err
	}
	if reconnect {
		svc.InvalidateAll()
	}
	for {
		n, err := conn.WaitForNotification(ctx)
		if err != nil {
			return err
		}
		svc.DatasetUpdated(n.Payload)
	}
}

func secure(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
		h.Set("X-Frame-Options", "SAMEORIGIN")
		next.ServeHTTP(w, r)
	})
}
