// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package spacetrack

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"space-map/backend/internal/fetch"
	"space-map/backend/internal/testdb"
)

func gpJSON(n int) string {
	var b strings.Builder
	b.WriteString("[")
	for i := 1; i <= n; i++ {
		if i > 1 {
			b.WriteString(",")
		}
		typ := "DEBRIS"
		if i%3 == 0 {
			typ = "ROCKET BODY"
		}
		fmt.Fprintf(&b, `{"OBJECT_NAME":"OBJ %d","OBJECT_TYPE":"%s","COUNTRY_CODE":"PRC","LAUNCH_DATE":"1999-05-10","SITE":"TAISC",
"EPOCH":"2026-12-12T10:11:12.123456","NORAD_CAT_ID":"%d","MEAN_MOTION":"14.2","ECCENTRICITY":"0.001","INCLINATION":"98.5",
"RA_OF_ASC_NODE":"10","ARG_OF_PERICENTER":"20","MEAN_ANOMALY":"30","BSTAR":"0.0001","MEAN_MOTION_DOT":"0.00001","MEAN_MOTION_DDOT":"0"}`, i, typ, i)
	}
	b.WriteString(`,{"OBJECT_NAME":"BAD","NORAD_CAT_ID":"x","EPOCH":"y"}]`)
	return b.String()
}

func TestParse(t *testing.T) {
	list, err := Parse([]byte(gpJSON(12000)))
	if err != nil {
		t.Fatal(err)
	}
	if len(list) != 12000 {
		t.Fatalf("got %d rows", len(list))
	}
	if r := list[2]; r.NoradID != 3 || r.Type != "R/B" || r.Country != "PRC" || r.LaunchDate != "1999-05-10" || r.Elements[2] != 98.5 {
		t.Fatalf("unexpected %+v", r)
	}
	if list[0].Type != "DEB" {
		t.Fatal(list[0].Type)
	}
	if _, err := Parse([]byte(gpJSON(10))); err == nil {
		t.Fatal("too few rows should fail")
	}
}

func TestFetchLogsInOnce(t *testing.T) {
	var logins, queries, logouts int
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.URL.Path == "/ajaxauth/login":
			logins++
			_ = r.ParseForm()
			if r.PostForm.Get("identity") != "u" || r.PostForm.Get("password") != "p" {
				_, _ = w.Write([]byte(`{"Login":"Failed"}`))
				return
			}
			http.SetCookie(w, &http.Cookie{Name: "chocolatechip", Value: "ok", Path: "/"})
			_, _ = w.Write([]byte(`""`))
		case r.URL.Path == "/ajaxauth/logout":
			logouts++
		case strings.HasPrefix(r.URL.Path, "/basicspacedata/query/class/gp/"):
			queries++
			if c, err := r.Cookie("chocolatechip"); err != nil || c.Value != "ok" {
				w.WriteHeader(http.StatusUnauthorized)
				return
			}
			_, _ = w.Write([]byte(`[]`))
		}
	}))
	defer srv.Close()
	env := fetch.Env{Fetch: fetch.NewFetcher("test")}
	p := &Pipeline{Base: srv.URL, User: "u", Password: "p"}
	if _, err := p.fetch(context.Background(), env); err != nil {
		t.Fatal(err)
	}
	if logins != 1 || queries != 1 || logouts != 1 {
		t.Fatalf("logins %d queries %d logouts %d", logins, queries, logouts)
	}
	p.Password = "wrong"
	_, err := p.fetch(context.Background(), env)
	if err == nil || strings.Contains(err.Error(), "wrong") {
		t.Fatalf("bad login error %v", err)
	}
	if queries != 1 {
		t.Fatal("should not query after a failed login")
	}
	if _, err := (&Pipeline{}).fetch(context.Background(), env); err == nil {
		t.Fatal("missing credentials should fail")
	}
}

func TestSave(t *testing.T) {
	tx := testdb.Tx(t)
	ctx := context.Background()
	epoch := time.Date(2026, 12, 12, 10, 0, 0, 0, time.UTC)
	row := func(id int) []any {
		return []any{id, "OBJ", "DEB", "PRC", "1999-05-10", nil, epoch, 14.2, 0.001, 98.5, 10.0, 20.0, 30.0, 0.0001, 0.00001, 0.0}
	}
	if n, err := save(ctx, tx, [][]any{row(1), row(2)}, []int64{1, 2}); err != nil || n != 2 {
		t.Fatalf("save %d %v", n, err)
	}
	if n, err := save(ctx, tx, [][]any{row(2)}, []int64{2}); err != nil || n != 0 {
		t.Fatalf("second save %d %v", n, err)
	}
	var count int
	if err := tx.QueryRowContext(ctx, `SELECT count(*) FROM data.satellite_object`).Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count != 1 {
		t.Fatalf("count %d", count)
	}
}
