// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package fetch

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sync"
	"time"
)

// DatasetChannel 是資料更新後通知 serve 清快取的頻道
const DatasetChannel = "dataset_updated"

const RunTimeout = 15 * time.Minute

type DBTX interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

type TooSoonError struct {
	Job  string
	Last time.Time
	Gap  time.Duration
}

func (e *TooSoonError) Error() string {
	return fmt.Sprintf("%s 上次抓取在 %s，要隔 %s 才能再抓", e.Job, e.Last.In(Taipei).Format(time.DateTime), e.Gap)
}

// Claim 記下這次抓取的時間。距離上次抓取不到 gap 時不記，回傳 false
func Claim(ctx context.Context, db DBTX, job string, gap time.Duration) (bool, time.Time, error) {
	var ok bool
	var last sql.NullTime
	err := db.QueryRowContext(ctx, `
		WITH prev AS (SELECT last_attempt FROM data.fetch_state WHERE job = $1),
		ins AS (
			INSERT INTO data.fetch_state (job, last_attempt) VALUES ($1, now())
			ON CONFLICT (job) DO UPDATE SET last_attempt = now()
			WHERE data.fetch_state.last_attempt <= now() - make_interval(secs => $2)
			RETURNING 1)
		SELECT EXISTS (SELECT 1 FROM ins), (SELECT last_attempt FROM prev)`, job, gap.Seconds()).Scan(&ok, &last)
	return ok, last.Time, err
}

func LastSuccess(ctx context.Context, db DBTX, job string) (time.Time, error) {
	var t sql.NullTime
	err := db.QueryRowContext(ctx, `SELECT last_success FROM data.fetch_state WHERE job = $1`, job).Scan(&t)
	if errors.Is(err, sql.ErrNoRows) {
		return time.Time{}, nil
	}
	return t.Time, err
}

func finish(ctx context.Context, db DBTX, job string, res Result, runErr error) error {
	if runErr != nil {
		msg := runErr.Error()
		if len(msg) > 1000 {
			msg = msg[:1000]
		}
		_, err := db.ExecContext(ctx, `UPDATE data.fetch_state SET last_error = $2 WHERE job = $1`, job, msg)
		return err
	}
	var observed any
	if !res.LastObservedAt.IsZero() {
		observed = res.LastObservedAt
	}
	_, err := db.ExecContext(ctx, `
		WITH u AS (
			UPDATE data.fetch_state SET last_success = now(), last_error = NULL, rows_fetched = $2, rows_inserted = $3,
			       last_observed_at = coalesce($4, last_observed_at)
			WHERE job = $1 RETURNING job)
		SELECT pg_notify($5, job) FROM u`, job, res.RowsFetched, res.RowsInserted, observed, DatasetChannel)
	return err
}

// Run 跑一次抓取。距離上次抓取太近時回傳 TooSoonError，不會連線到來源
func Run(ctx context.Context, env Env, p Pipeline) (Result, error) {
	d := p.Dataset()
	ok, last, err := Claim(ctx, env.DB, d.ID, d.MinGap)
	if err != nil {
		return Result{}, fmt.Errorf("記錄抓取時間：%w", err)
	}
	if !ok {
		return Result{}, &TooSoonError{Job: d.ID, Last: last, Gap: d.MinGap}
	}
	runCtx, cancel := context.WithTimeout(ctx, RunTimeout)
	res, runErr := p.Run(runCtx, env)
	cancel()
	err = finish(context.WithoutCancel(ctx), env.DB, d.ID, res, runErr)
	if runErr != nil {
		return res, runErr
	}
	return res, err
}

type Job struct {
	Pipeline Pipeline
	Schedule Schedule
}

// Worker 照排程跑工作，一次只跑一個。啟動時上一個時段沒有成功過的工作會先補跑
type Worker struct {
	Env  Env
	Jobs []Job
	mu   sync.Mutex
}

func (w *Worker) Start(ctx context.Context) {
	var wg sync.WaitGroup
	for _, j := range w.Jobs {
		wg.Go(func() { w.loop(ctx, j) })
	}
	wg.Wait()
}

func (w *Worker) loop(ctx context.Context, j Job) {
	id := j.Pipeline.Dataset().ID
	last, err := LastSuccess(ctx, w.Env.DB, id)
	switch {
	case err != nil:
		w.Env.Logger.Error("讀取上次抓取時間失敗", "job", id, "error", err)
	case last.Before(j.Schedule.Prev(w.Env.Now())):
		w.run(ctx, j)
	}
	for {
		next := j.Schedule.Next(w.Env.Now())
		timer := time.NewTimer(time.Until(next))
		select {
		case <-ctx.Done():
			timer.Stop()
			return
		case <-timer.C:
		}
		w.run(ctx, j)
	}
}

func (w *Worker) run(ctx context.Context, j Job) {
	w.mu.Lock()
	defer w.mu.Unlock()
	if ctx.Err() != nil {
		return
	}
	id := j.Pipeline.Dataset().ID
	start := time.Now()
	res, err := Run(ctx, w.Env, j.Pipeline)
	var soon *TooSoonError
	switch {
	case errors.As(err, &soon):
		w.Env.Logger.Info("略過，距離上次抓取太近", "job", id, "last", soon.Last)
	case err != nil:
		w.Env.Logger.Error("抓取失敗", "job", id, "error", err, "took", time.Since(start).Round(time.Second))
	default:
		w.Env.Logger.Info("抓取完成", "job", id, "fetched", res.RowsFetched, "changed", res.RowsInserted,
			"took", time.Since(start).Round(time.Second))
	}
}
