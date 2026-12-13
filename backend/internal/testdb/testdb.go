// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package testdb

import (
	"context"
	"database/sql"
	"os"
	"testing"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"

	"space-map/backend/internal/migrate"
)

// Tx 回傳已經套用 migration 的交易。測試結束時回滾，不會留下任何東西
func Tx(t *testing.T) *sql.Tx {
	t.Helper()
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL 沒有設定")
	}
	db, err := sql.Open("pgx", url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
	defer cancel()
	var exists bool
	if err := db.QueryRowContext(ctx, `SELECT to_regnamespace('data') IS NOT NULL`).Scan(&exists); err != nil {
		t.Fatal(err)
	}
	if exists {
		t.Skip("測試資料庫已經有 data schema，不在上面跑測試")
	}
	tx, err := db.BeginTx(context.Background(), nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = tx.Rollback() })
	if _, err := tx.ExecContext(ctx, `SET LOCAL lock_timeout = '3min'`); err != nil {
		t.Fatal(err)
	}
	if _, err := migrate.Apply(ctx, tx); err != nil {
		t.Fatal(err)
	}
	return tx
}
