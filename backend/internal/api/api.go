// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package api

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"log/slog"
	"net/http"

	"space-map/backend/internal/screen"
)

const cacheSatellites = "public, max-age=1800, stale-while-revalidate=3600, stale-if-error=86400"

func New(svc *screen.Service, db visitStore) http.Handler {
	mux := http.NewServeMux()
	if db != nil {
		mux.Handle("/api/v1/presence", newPresence(db))
	}
	mux.Handle("/api/v1/satellites", get(svc.Satellites))
	mux.Handle("/api/v1/satellites/history", get(svc.SatelliteHistory))
	mux.Handle("/api/v1/satellites/objects", get(svc.SatelliteObjects))
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		writeError(w, http.StatusNotFound, "not_found", "Not found")
	})
	return recoverer(mux)
}

func get(load func(context.Context) ([]byte, error)) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			writeError(w, http.StatusNotFound, "not_found", "Not found")
			return
		}
		for k := range r.URL.Query() {
			w.Header().Set("Cache-Control", "no-store")
			writeError(w, http.StatusBadRequest, "unknown_parameter", "Unknown parameter: "+k)
			return
		}
		b, err := load(r.Context())
		if err != nil {
			slog.Error("satellites api", "path", r.URL.Path, "error", err)
			w.Header().Set("Cache-Control", "no-store")
			writeError(w, http.StatusInternalServerError, "internal_error", "Internal server error")
			return
		}
		respond(w, r, b, cacheSatellites)
	})
}

func respond(w http.ResponseWriter, r *http.Request, body []byte, cacheControl string) {
	sum := sha256.Sum256(body)
	etag := `"` + hex.EncodeToString(sum[:16]) + `"`
	w.Header().Set("Cache-Control", cacheControl)
	w.Header().Set("ETag", etag)
	if match := r.Header.Get("If-None-Match"); match != "" && match == etag {
		w.WriteHeader(http.StatusNotModified)
		return
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(body)
}

type errorBody struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	b, _ := json.Marshal(map[string]errorBody{"error": {Code: code, Message: message}})
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_, _ = w.Write(b)
}

func recoverer(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if v := recover(); v != nil {
				if v == http.ErrAbortHandler {
					panic(v)
				}
				slog.Error("panic", "path", r.URL.Path, "error", v)
				writeError(w, http.StatusInternalServerError, "internal_error", "Internal server error")
			}
		}()
		next.ServeHTTP(w, r)
	})
}
