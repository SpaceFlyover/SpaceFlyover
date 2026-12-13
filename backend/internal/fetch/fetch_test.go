// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package fetch

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestScheduleNext(t *testing.T) {
	s := Schedule{Every: 6 * time.Hour, Offset: time.Hour + 7*time.Minute}
	now := time.Date(2026, 12, 14, 8, 0, 0, 0, Taipei)
	if got, want := s.Next(now), time.Date(2026, 12, 14, 13, 7, 0, 0, Taipei); !got.Equal(want) {
		t.Fatalf("next %v want %v", got, want)
	}
	if got, want := s.Prev(now), time.Date(2026, 12, 14, 7, 7, 0, 0, Taipei); !got.Equal(want) {
		t.Fatalf("prev %v want %v", got, want)
	}
	early := time.Date(2026, 12, 14, 0, 30, 0, 0, Taipei)
	if got, want := s.Next(early), time.Date(2026, 12, 14, 1, 7, 0, 0, Taipei); !got.Equal(want) {
		t.Fatalf("early next %v want %v", got, want)
	}
	d := Schedule{Every: 24 * time.Hour, Offset: 3*time.Hour + 43*time.Minute}
	if got, want := d.Next(now), time.Date(2026, 12, 15, 3, 43, 0, 0, Taipei); !got.Equal(want) {
		t.Fatalf("daily next %v want %v", got, want)
	}
}

func TestGetRetries(t *testing.T) {
	hits := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		hits++
		if hits < 3 {
			w.WriteHeader(http.StatusBadGateway)
			return
		}
		_, _ = w.Write([]byte("\xef\xbb\xbfok"))
	}))
	defer srv.Close()
	f := NewFetcher("")
	f.Backoff = time.Millisecond
	b, err := f.Get(context.Background(), srv.URL, srv.URL)
	if err != nil || string(b) != "ok" || hits != 3 {
		t.Fatalf("body %q err %v hits %d", b, err, hits)
	}
	hits = 0
	f.Retries = 0
	_, err = f.Get(context.Background(), srv.URL, srv.URL)
	var he *HTTPError
	if !errors.As(err, &he) || hits != 1 {
		t.Fatalf("err %v hits %d", err, hits)
	}
}

func TestInt64Array(t *testing.T) {
	if got := Int64Array([]int64{1, 22, 333}); got != "{1,22,333}" {
		t.Fatal(got)
	}
	if got := Int64Array(nil); got != "{}" {
		t.Fatal(got)
	}
}
