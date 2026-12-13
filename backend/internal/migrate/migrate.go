// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package migrate

import (
	"context"
	"database/sql"
	"fmt"
	"io/fs"
	"sort"
	"strconv"
	"strings"

	"space-map/backend/migrations"
)

type File struct {
	Version int
	Name    string
	SQL     string
}

func Files(fsys fs.FS) ([]File, error) {
	names, err := fs.Glob(fsys, "*.sql")
	if err != nil {
		return nil, err
	}
	var out []File
	seen := map[int]string{}
	for _, n := range names {
		prefix, _, ok := strings.Cut(n, "_")
		v, err := strconv.Atoi(prefix)
		if !ok || err != nil || v <= 0 {
			return nil, fmt.Errorf("migration 檔名要以版本號開頭：%s", n)
		}
		if other, dup := seen[v]; dup {
			return nil, fmt.Errorf("migration 版本重複：%s 和 %s", other, n)
		}
		seen[v] = n
		b, err := fs.ReadFile(fsys, n)
		if err != nil {
			return nil, err
		}
		out = append(out, File{Version: v, Name: n, SQL: string(b)})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Version < out[j].Version })
	return out, nil
}

// Up 在同一個交易裡套用所有還沒套用的 migration
func Up(ctx context.Context, db *sql.DB) ([]string, error) {
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	applied, err := Apply(ctx, tx)
	if err != nil {
		return nil, err
	}
	return applied, tx.Commit()
}

func Apply(ctx context.Context, tx *sql.Tx) ([]string, error) {
	files, err := Files(migrations.FS)
	if err != nil {
		return nil, err
	}
	if _, err := tx.ExecContext(ctx, `SELECT pg_advisory_xact_lock(hashtext('space-map migrate'))`); err != nil {
		return nil, err
	}
	if _, err := tx.ExecContext(ctx, `CREATE SCHEMA IF NOT EXISTS data;
		CREATE TABLE IF NOT EXISTS data.schema_migration (
			version    integer PRIMARY KEY,
			name       text NOT NULL,
			applied_at timestamptz NOT NULL DEFAULT now()
		)`); err != nil {
		return nil, fmt.Errorf("建立版本表：%w", err)
	}
	done := map[int]bool{}
	rows, err := tx.QueryContext(ctx, `SELECT version FROM data.schema_migration`)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var v int
		if err := rows.Scan(&v); err != nil {
			rows.Close()
			return nil, err
		}
		done[v] = true
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}
	var applied []string
	for _, f := range files {
		if done[f.Version] {
			continue
		}
		if _, err := tx.ExecContext(ctx, f.SQL); err != nil {
			return nil, fmt.Errorf("%s：%w", f.Name, err)
		}
		if _, err := tx.ExecContext(ctx, `INSERT INTO data.schema_migration (version, name) VALUES ($1, $2)`, f.Version, f.Name); err != nil {
			return nil, err
		}
		applied = append(applied, f.Name)
	}
	return applied, nil
}
