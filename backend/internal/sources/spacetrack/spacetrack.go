// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

// Package spacetrack 讀 Space-Track.org 所有在軌物體的軌道根數，包含火箭殘骸和碎片。
// Space-Track 規定一小時最多抓一次，收到錯誤時不重試。
package spacetrack

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/url"
	"strings"
	"time"

	"space-map/backend/internal/fetch"
)

const (
	DefaultBase = "https://www.space-track.org"
	gpQuery     = "/basicspacedata/query/class/gp/decay_date/null-val/epoch/%3Enow-365/orderby/norad_cat_id/format/json"

	DatasetID = "satellite_objects"
)

type Pipeline struct {
	Base     string
	User     string
	Password string
}

func (p *Pipeline) Dataset() fetch.Dataset {
	return fetch.Dataset{ID: DatasetID, Name: "在軌物體軌道根數", MinGap: time.Hour}
}

func (p *Pipeline) Configured() bool { return p.User != "" && p.Password != "" }

type GP struct {
	Name         string `json:"OBJECT_NAME"`
	ObjectType   string `json:"OBJECT_TYPE"`
	Country      string `json:"COUNTRY_CODE"`
	LaunchDate   string `json:"LAUNCH_DATE"`
	Site         string `json:"SITE"`
	Epoch        string `json:"EPOCH"`
	NoradID      string `json:"NORAD_CAT_ID"`
	MeanMotion   string `json:"MEAN_MOTION"`
	Eccentricity string `json:"ECCENTRICITY"`
	Inclination  string `json:"INCLINATION"`
	RAAN         string `json:"RA_OF_ASC_NODE"`
	ArgPerigee   string `json:"ARG_OF_PERICENTER"`
	MeanAnomaly  string `json:"MEAN_ANOMALY"`
	BStar        string `json:"BSTAR"`
	MeanMotionD  string `json:"MEAN_MOTION_DOT"`
	MeanMotionDD string `json:"MEAN_MOTION_DDOT"`
}

type Row struct {
	NoradID    int
	Name       string
	Type       string
	Country    string
	LaunchDate string
	Site       string
	Epoch      time.Time
	Elements   [9]float64
}

var types = map[string]string{"PAYLOAD": "PAY", "ROCKET BODY": "R/B", "DEBRIS": "DEB", "UNKNOWN": "UNK", "TBA": "UNK"}

// Parse 讀 GP 的 JSON。Space-Track 的數值都是字串
func Parse(body []byte) ([]Row, error) {
	var raw []GP
	if err := json.Unmarshal(body, &raw); err != nil {
		return nil, fmt.Errorf("解析軌道根數：%w", err)
	}
	out := make([]Row, 0, len(raw))
	seen := map[int]bool{}
	for _, g := range raw {
		var r Row
		var bad bool
		num := func(s string) float64 {
			var v float64
			if _, err := fmt.Sscan(strings.TrimSpace(s), &v); err != nil {
				bad = true
			}
			return v
		}
		r.NoradID = int(num(g.NoradID))
		r.Elements = [9]float64{num(g.MeanMotion), num(g.Eccentricity), num(g.Inclination), num(g.RAAN), num(g.ArgPerigee),
			num(g.MeanAnomaly), num(g.BStar), num(g.MeanMotionD), num(g.MeanMotionDD)}
		t, err := time.Parse("2006-01-02T15:04:05.999999", g.Epoch)
		if bad || err != nil || r.NoradID <= 0 || seen[r.NoradID] || r.Elements[0] <= 0 || r.Elements[0] > 20 ||
			r.Elements[1] < 0 || r.Elements[1] >= 1 {
			continue
		}
		seen[r.NoradID] = true
		r.Epoch = t.UTC()
		r.Name = strings.TrimSpace(g.Name)
		r.Type = types[strings.ToUpper(strings.TrimSpace(g.ObjectType))]
		if r.Type == "" {
			r.Type = "UNK"
		}
		r.Country = strings.TrimSpace(g.Country)
		if _, err := time.Parse(time.DateOnly, g.LaunchDate); err == nil {
			r.LaunchDate = g.LaunchDate
		}
		r.Site = strings.TrimSpace(g.Site)
		out = append(out, r)
	}
	if len(out) < 10000 || len(out) < len(raw)*9/10 {
		return nil, fmt.Errorf("可用的軌道根數只有 %d 筆，原始 %d 筆", len(out), len(raw))
	}
	return out, nil
}

// fetch 登入後抓一次 GP，最後登出。帳號密碼不會出現在錯誤訊息裡
func (p *Pipeline) fetch(ctx context.Context, env fetch.Env) ([]byte, error) {
	if p.User == "" || p.Password == "" {
		return nil, errors.New("SPACETRACK_USER 或 SPACETRACK_PASSWORD 沒有設定")
	}
	base := p.Base
	if base == "" {
		base = DefaultBase
	}
	jar, _ := cookiejar.New(nil)
	client := &http.Client{Timeout: 3 * time.Minute, Jar: jar}
	if env.Fetch != nil && env.Fetch.Client != nil {
		client.Transport = env.Fetch.Client.Transport
	}
	ua := fetch.DefaultUserAgent
	if env.Fetch != nil && env.Fetch.UserAgent != "" {
		ua = env.Fetch.UserAgent
	}
	do := func(req *http.Request, label string, limit int64) ([]byte, error) {
		req.Header.Set("User-Agent", ua)
		resp, err := client.Do(req)
		if err != nil {
			return nil, fmt.Errorf("%s：連線失敗", label)
		}
		defer resp.Body.Close()
		body, err := io.ReadAll(io.LimitReader(resp.Body, limit+1))
		if err != nil {
			return nil, fmt.Errorf("%s：讀取失敗", label)
		}
		if resp.StatusCode < 200 || resp.StatusCode > 299 {
			return nil, &fetch.HTTPError{URL: base + " " + label, Status: resp.StatusCode}
		}
		if int64(len(body)) > limit {
			return nil, fmt.Errorf("%s：回應超過 %d bytes", label, limit)
		}
		return body, nil
	}
	form := url.Values{"identity": {p.User}, "password": {p.Password}}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, base+"/ajaxauth/login", strings.NewReader(form.Encode()))
	if err != nil {
		return nil, errors.New("登入：建立請求失敗")
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	login, err := do(req, "登入", 1<<16)
	if err != nil {
		return nil, err
	}
	if strings.Contains(strings.ToLower(string(login)), "failed") {
		return nil, errors.New("登入：帳號或密碼錯誤")
	}
	defer func() {
		if r, err := http.NewRequestWithContext(context.WithoutCancel(ctx), http.MethodGet, base+"/ajaxauth/logout", nil); err == nil {
			_, _ = do(r, "登出", 1<<16)
		}
	}()
	req, err = http.NewRequestWithContext(ctx, http.MethodGet, base+gpQuery, nil)
	if err != nil {
		return nil, errors.New("軌道根數：建立請求失敗")
	}
	req.Header.Set("Accept", "application/json")
	return do(req, "軌道根數", 200<<20)
}

func (p *Pipeline) Run(ctx context.Context, env fetch.Env) (fetch.Result, error) {
	var res fetch.Result
	body, err := p.fetch(ctx, env)
	if err != nil {
		return res, err
	}
	list, err := Parse(body)
	if err != nil {
		return res, err
	}
	res.RowsFetched = len(list)
	data := make([][]any, 0, len(list))
	ids := make([]int64, 0, len(list))
	var latest time.Time
	for _, r := range list {
		if r.Epoch.After(latest) && r.Epoch.Before(time.Now().Add(24*time.Hour)) {
			latest = r.Epoch
		}
		ids = append(ids, int64(r.NoradID))
		e := r.Elements
		data = append(data, []any{r.NoradID, r.Name, r.Type, fetch.Nullable(r.Country), fetch.Nullable(r.LaunchDate), fetch.Nullable(r.Site),
			r.Epoch, e[0], e[1], e[2], e[3], e[4], e[5], e[6], e[7], e[8]})
	}
	res.ObserveTime(latest)
	tx, err := env.DB.BeginTx(ctx, nil)
	if err != nil {
		return res, err
	}
	defer tx.Rollback()
	n, err := save(ctx, tx, data, ids)
	if err != nil {
		return res, err
	}
	res.RowsInserted = n
	return res, tx.Commit()
}

func save(ctx context.Context, tx fetch.Execer, data [][]any, ids []int64) (int, error) {
	n, err := fetch.InsertRows(ctx, tx, `INSERT INTO data.satellite_object (norad_id, name, object_type, country,
		launch_date, launch_site, epoch, mean_motion, eccentricity, inclination, raan, arg_perigee, mean_anomaly, bstar,
		mean_motion_dot, mean_motion_ddot) VALUES`, data,
		`ON CONFLICT (norad_id) DO UPDATE SET name = EXCLUDED.name, object_type = EXCLUDED.object_type,
		country = EXCLUDED.country, launch_date = EXCLUDED.launch_date, launch_site = EXCLUDED.launch_site,
		epoch = EXCLUDED.epoch, mean_motion = EXCLUDED.mean_motion, eccentricity = EXCLUDED.eccentricity,
		inclination = EXCLUDED.inclination, raan = EXCLUDED.raan, arg_perigee = EXCLUDED.arg_perigee,
		mean_anomaly = EXCLUDED.mean_anomaly, bstar = EXCLUDED.bstar, mean_motion_dot = EXCLUDED.mean_motion_dot,
		mean_motion_ddot = EXCLUDED.mean_motion_ddot, ingested_at = now()
		WHERE (data.satellite_object.epoch, data.satellite_object.name, data.satellite_object.object_type)
		      IS DISTINCT FROM (EXCLUDED.epoch, EXCLUDED.name, EXCLUDED.object_type)`)
	if err != nil {
		return n, fmt.Errorf("insert satellite_object: %w", err)
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM data.satellite_object WHERE NOT (norad_id = ANY($1::bigint[]))`,
		fetch.Int64Array(ids)); err != nil {
		return n, fmt.Errorf("prune satellite_object: %w", err)
	}
	return n, nil
}
