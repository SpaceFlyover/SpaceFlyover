// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package migrate_test

import (
	"context"
	"testing"
	"testing/fstest"

	"space-map/backend/internal/migrate"
	"space-map/backend/internal/testdb"
	"space-map/backend/migrations"
)

func TestFiles(t *testing.T) {
	files, err := migrate.Files(migrations.FS)
	if err != nil {
		t.Fatal(err)
	}
	if len(files) < 4 || files[0].Version != 1 {
		t.Fatalf("files %+v", files)
	}
	if _, err := migrate.Files(fstest.MapFS{"a.sql": {}}); err == nil {
		t.Fatal("name without version should fail")
	}
	if _, err := migrate.Files(fstest.MapFS{"1_a.sql": {}, "0001_b.sql": {}}); err == nil {
		t.Fatal("duplicate version should fail")
	}
}

func TestApplyIsIdempotent(t *testing.T) {
	tx := testdb.Tx(t)
	again, err := migrate.Apply(context.Background(), tx)
	if err != nil {
		t.Fatal(err)
	}
	if len(again) != 0 {
		t.Fatalf("applied twice: %v", again)
	}
	var cols int
	if err := tx.QueryRowContext(context.Background(), `SELECT count(*) FROM information_schema.columns
		WHERE table_schema = 'data' AND table_name IN ('satellite_gp', 'satellite_cat', 'satellite_object')`).Scan(&cols); err != nil {
		t.Fatal(err)
	}
	if cols != 14+14+17 {
		t.Fatalf("columns %d", cols)
	}
}
