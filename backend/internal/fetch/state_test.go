// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package fetch_test

import (
	"context"
	"testing"
	"time"

	"space-map/backend/internal/fetch"
	"space-map/backend/internal/testdb"
)

func TestClaimRespectsGap(t *testing.T) {
	tx := testdb.Tx(t)
	ctx := context.Background()
	ok, _, err := fetch.Claim(ctx, tx, "satellite_objects", time.Hour)
	if err != nil || !ok {
		t.Fatalf("first claim %v %v", ok, err)
	}
	ok, last, err := fetch.Claim(ctx, tx, "satellite_objects", time.Hour)
	if err != nil || ok || last.IsZero() {
		t.Fatalf("second claim within the gap should be refused: %v %v %v", ok, last, err)
	}
	if ok, _, err := fetch.Claim(ctx, tx, "satellite_gp", time.Hour); err != nil || !ok {
		t.Fatalf("other job %v %v", ok, err)
	}
	if _, err := tx.ExecContext(ctx, `UPDATE data.fetch_state SET last_attempt = now() - interval '61 minutes' WHERE job = 'satellite_objects'`); err != nil {
		t.Fatal(err)
	}
	if ok, _, err := fetch.Claim(ctx, tx, "satellite_objects", time.Hour); err != nil || !ok {
		t.Fatalf("claim after the gap %v %v", ok, err)
	}
	if got, err := fetch.LastSuccess(ctx, tx, "satellite_objects"); err != nil || !got.IsZero() {
		t.Fatalf("last success %v %v", got, err)
	}
	if got, err := fetch.LastSuccess(ctx, tx, "none"); err != nil || !got.IsZero() {
		t.Fatalf("missing job %v %v", got, err)
	}
}
