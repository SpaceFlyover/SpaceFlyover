// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package api

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"space-map/backend/internal/testdb"
)

func TestTouch(t *testing.T) {
	now := time.Date(2026, 12, 14, 12, 0, 0, 0, time.UTC)
	p := &presence{now: func() time.Time { return now }}
	if n, c := p.touch("aaaaaaaa", "ip1", true); n != 1 || !c {
		t.Fatalf("first %d %v", n, c)
	}
	if n, c := p.touch("aaaaaaaa", "ip1", true); n != 1 || c {
		t.Fatalf("repeat %d %v", n, c)
	}
	if n, c := p.touch("bbbbbbbb", "ip1", false); n != 2 || c {
		t.Fatalf("beat %d %v", n, c)
	}
	now = now.Add(6 * time.Minute)
	if n, _ := p.touch("cccccccc", "ip2", false); n != 1 {
		t.Fatalf("sweep %d", n)
	}
	for i := range visitorsPerIP + 5 {
		p.touch(strings.Repeat(string(rune('a'+i%26)), 8)+string(rune('A'+i)), "ip3", true)
	}
	if p.perIP["ip3"] != visitorsPerIP {
		t.Fatalf("per ip %d", p.perIP["ip3"])
	}
}

func TestPresence(t *testing.T) {
	tx := testdb.Tx(t)
	h := newPresence(tx)
	post := func(body string) *httptest.ResponseRecorder {
		rec := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodPost, "/api/v1/presence", strings.NewReader(body))
		h.ServeHTTP(rec, req.WithContext(context.Background()))
		return rec
	}
	if rec := post(`{"id":"abcdefgh12","new":true}`); rec.Code != 200 || rec.Body.String() != `{"data":{"online":1,"visits":1}}` {
		t.Fatalf("%d %s", rec.Code, rec.Body)
	}
	if rec := post(`{"id":"abcdefgh12","new":true}`); rec.Body.String() != `{"data":{"online":1,"visits":1}}` {
		t.Fatalf("repeat %s", rec.Body)
	}
	if rec := post(`{"id":"x","new":true}`); rec.Code != 400 {
		t.Fatalf("bad id %d", rec.Code)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/v1/presence", nil))
	if rec.Code != 405 {
		t.Fatalf("get %d", rec.Code)
	}
}
