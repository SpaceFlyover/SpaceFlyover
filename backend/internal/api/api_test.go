// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package api

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestGet(t *testing.T) {
	h := recoverer(get(func(context.Context) ([]byte, error) { return []byte(`{"rows":[]}`), nil }))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/v1/satellites", nil))
	if rec.Code != 200 || rec.Body.String() != `{"rows":[]}` || rec.Header().Get("Cache-Control") != cacheSatellites ||
		rec.Header().Get("Content-Type") != "application/json; charset=utf-8" {
		t.Fatalf("%d %v %s", rec.Code, rec.Header(), rec.Body)
	}
	etag := rec.Header().Get("ETag")
	req := httptest.NewRequest(http.MethodGet, "/api/v1/satellites", nil)
	req.Header.Set("If-None-Match", etag)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusNotModified || rec.Body.Len() != 0 {
		t.Fatalf("etag %d", rec.Code)
	}
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/v1/satellites?x=1", nil))
	if rec.Code != 400 || rec.Body.String() != `{"error":{"code":"unknown_parameter","message":"Unknown parameter: x"}}` ||
		rec.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("%d %s", rec.Code, rec.Body)
	}
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/api/v1/satellites", nil))
	if rec.Code != 404 {
		t.Fatalf("post %d", rec.Code)
	}
}

func TestGetError(t *testing.T) {
	h := get(func(context.Context) ([]byte, error) { return nil, errors.New("db down") })
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/v1/satellites", nil))
	if rec.Code != 500 || rec.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("%d %v", rec.Code, rec.Header())
	}
}

func TestRoutes(t *testing.T) {
	h := New(nil, nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/v1/nope", nil))
	if rec.Code != 404 || rec.Body.String() != `{"error":{"code":"not_found","message":"Not found"}}` {
		t.Fatalf("%d %s", rec.Code, rec.Body)
	}
}
