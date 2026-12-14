// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package api

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"log/slog"
	"net"
	"net/http"
	"regexp"
	"sync"
	"time"
)

// 頁尾的瀏覽人次與在線人數。
// 瀏覽人次存在資料庫。在線人數只放在記憶體，5 分鐘內有回報的算在線。
// IP 只以加鹽雜湊暫存在記憶體，用來限制灌數字。

const (
	onlineWindow   = 5 * time.Minute
	sweepEvery     = 30 * time.Second
	maxVisitors    = 50000
	visitorsPerIP  = 20
	newVisitsPerIP = 30
)

var visitorIDRe = regexp.MustCompile(`^[A-Za-z0-9_-]{8,40}$`)

type visitor struct {
	at time.Time
	ip string
}

type visitStore interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

type presence struct {
	db       visitStore
	now      func() time.Time
	mu       sync.Mutex
	seen     map[string]visitor
	perIP    map[string]int
	newByIP  map[string]int
	swept    time.Time
	newReset time.Time
	salt     []byte
}

func newPresence(db visitStore) *presence {
	salt := make([]byte, 16)
	_, _ = rand.Read(salt)
	return &presence{db: db, now: time.Now, salt: salt}
}

func (p *presence) ipKey(ip string) string {
	sum := sha256.Sum256(append(append([]byte{}, p.salt...), ip...))
	return hex.EncodeToString(sum[:8])
}

func (p *presence) touch(id, ip string, isNew bool) (online int, count bool) {
	p.mu.Lock()
	defer p.mu.Unlock()
	now := p.now()
	if p.seen == nil {
		p.seen, p.perIP, p.newByIP = map[string]visitor{}, map[string]int{}, map[string]int{}
	}
	if now.Sub(p.swept) >= sweepEvery {
		for k, v := range p.seen {
			if now.Sub(v.at) > onlineWindow {
				delete(p.seen, k)
				if p.perIP[v.ip] <= 1 {
					delete(p.perIP, v.ip)
				} else {
					p.perIP[v.ip]--
				}
			}
		}
		p.swept = now
	}
	if now.Sub(p.newReset) >= time.Hour {
		p.newByIP = map[string]int{}
		p.newReset = now
	}
	v, known := p.seen[id]
	switch {
	case known:
		ip = v.ip
	case len(p.seen) >= maxVisitors || p.perIP[ip] >= visitorsPerIP:
		return len(p.seen), false
	default:
		p.perIP[ip]++
	}
	p.seen[id] = visitor{at: now, ip: ip}
	count = isNew && !known && p.newByIP[ip] < newVisitsPerIP
	if count {
		p.newByIP[ip]++
	}
	return len(p.seen), count
}

func clientIP(r *http.Request) string {
	if ip := r.Header.Get("CF-Connecting-IP"); ip != "" {
		return ip
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

func (p *presence) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method_not_allowed", "Method not allowed")
		return
	}
	var in struct {
		ID  string `json:"id"`
		New bool   `json:"new"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&in); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_body", "Invalid request body")
		return
	}
	if !visitorIDRe.MatchString(in.ID) {
		writeError(w, http.StatusBadRequest, "invalid_id", "Invalid visitor id")
		return
	}
	online, count := p.touch(in.ID, p.ipKey(clientIP(r)), in.New)
	ctx := r.Context()
	if count {
		if _, err := p.db.ExecContext(ctx, `
			INSERT INTO data.spaceflyover_visit_daily AS v (day, visits)
			VALUES ((now() AT TIME ZONE 'Asia/Taipei')::date, 1)
			ON CONFLICT (day) DO UPDATE SET visits = v.visits + 1`); err != nil {
			slog.Error("count site visit", "error", err)
		}
	}
	var visits int64
	if err := p.db.QueryRowContext(ctx, `SELECT coalesce(sum(visits), 0) FROM data.spaceflyover_visit_daily`).Scan(&visits); err != nil {
		slog.Error("read site visits", "error", err)
	}
	b, _ := json.Marshal(map[string]any{"data": map[string]int64{"visits": visits, "online": int64(online)}})
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	_, _ = w.Write(b)
}
