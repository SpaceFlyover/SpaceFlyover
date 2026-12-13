// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

// Package celestrak 抓 CelesTrak 的運作中衛星軌道根數與衛星目錄。
// CelesTrak 每 2 小時更新一次，同一個檔案在更新前重抓會被擋。收到錯誤時不重試。
package celestrak

import (
	"bytes"
	"context"
	"encoding/csv"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"strconv"
	"strings"
	"time"

	"space-map/backend/internal/fetch"
)

const (
	DefaultGPURL  = "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=json"
	DefaultCatURL = "https://celestrak.org/pub/satcat.csv"

	GPDatasetID  = "satellite_gp"
	CatDatasetID = "satellite_cat"
)

// once 只抓一次。收到任何錯誤都直接回報，等下一次排程
func once(env fetch.Env) *fetch.Fetcher {
	f := *env.Fetch
	f.Retries = 0
	f.MaxBytes = 80 << 20
	return &f
}

type GPPipeline struct {
	URL string
}

func (p *GPPipeline) Dataset() fetch.Dataset {
	return fetch.Dataset{ID: GPDatasetID, Name: "運作中衛星軌道根數", MinGap: 2 * time.Hour}
}

type GP struct {
	Name         string  `json:"OBJECT_NAME"`
	ObjectID     string  `json:"OBJECT_ID"`
	Epoch        string  `json:"EPOCH"`
	MeanMotion   float64 `json:"MEAN_MOTION"`
	Eccentricity float64 `json:"ECCENTRICITY"`
	Inclination  float64 `json:"INCLINATION"`
	RAAN         float64 `json:"RA_OF_ASC_NODE"`
	ArgPerigee   float64 `json:"ARG_OF_PERICENTER"`
	MeanAnomaly  float64 `json:"MEAN_ANOMALY"`
	NoradID      int     `json:"NORAD_CAT_ID"`
	BStar        float64 `json:"BSTAR"`
	MeanMotionD  float64 `json:"MEAN_MOTION_DOT"`
	MeanMotionDD float64 `json:"MEAN_MOTION_DDOT"`

	epoch time.Time
}

// ParseGP 讀 OMM JSON。缺欄位或數值不合理的筆數太多時視為格式改變
func ParseGP(body []byte) ([]GP, error) {
	var raw []GP
	if err := json.Unmarshal(body, &raw); err != nil {
		return nil, fmt.Errorf("解析軌道根數：%w", err)
	}
	out := make([]GP, 0, len(raw))
	seen := map[int]bool{}
	for _, g := range raw {
		t, err := time.Parse("2006-01-02T15:04:05.999999", g.Epoch)
		if err != nil || g.NoradID <= 0 || seen[g.NoradID] || g.MeanMotion <= 0 || g.MeanMotion > 20 ||
			g.Eccentricity < 0 || g.Eccentricity >= 1 || strings.TrimSpace(g.Name) == "" {
			continue
		}
		seen[g.NoradID] = true
		g.epoch = t.UTC()
		g.Name = strings.TrimSpace(g.Name)
		out = append(out, g)
	}
	if len(out) < 1000 || len(out) < len(raw)*9/10 {
		return nil, fmt.Errorf("可用的軌道根數只有 %d 筆，原始 %d 筆", len(out), len(raw))
	}
	return out, nil
}

func (p *GPPipeline) Run(ctx context.Context, env fetch.Env) (fetch.Result, error) {
	var res fetch.Result
	url := p.URL
	if url == "" {
		url = DefaultGPURL
	}
	body, err := once(env).Get(ctx, url, url)
	if err != nil {
		return res, err
	}
	list, err := ParseGP(body)
	if err != nil {
		return res, err
	}
	res.RowsFetched = len(list)
	data := make([][]any, 0, len(list))
	ids := make([]int64, 0, len(list))
	var latest time.Time
	for _, g := range list {
		if g.epoch.After(latest) {
			latest = g.epoch
		}
		ids = append(ids, int64(g.NoradID))
		data = append(data, []any{g.NoradID, g.Name, fetch.Nullable(g.ObjectID), g.epoch, g.MeanMotion, g.Eccentricity,
			g.Inclination, g.RAAN, g.ArgPerigee, g.MeanAnomaly, g.BStar, g.MeanMotionD, g.MeanMotionDD})
	}
	res.ObserveTime(latest)
	tx, err := env.DB.BeginTx(ctx, nil)
	if err != nil {
		return res, err
	}
	defer tx.Rollback()
	n, err := saveGP(ctx, tx, data, ids)
	if err != nil {
		return res, err
	}
	res.RowsInserted = n
	return res, tx.Commit()
}

func saveGP(ctx context.Context, tx fetch.Execer, data [][]any, ids []int64) (int, error) {
	n, err := fetch.InsertRows(ctx, tx, `INSERT INTO data.satellite_gp (norad_id, name, object_id, epoch, mean_motion,
		eccentricity, inclination, raan, arg_perigee, mean_anomaly, bstar, mean_motion_dot, mean_motion_ddot) VALUES`, data,
		`ON CONFLICT (norad_id) DO UPDATE SET name = EXCLUDED.name, object_id = EXCLUDED.object_id, epoch = EXCLUDED.epoch,
		mean_motion = EXCLUDED.mean_motion, eccentricity = EXCLUDED.eccentricity, inclination = EXCLUDED.inclination,
		raan = EXCLUDED.raan, arg_perigee = EXCLUDED.arg_perigee, mean_anomaly = EXCLUDED.mean_anomaly, bstar = EXCLUDED.bstar,
		mean_motion_dot = EXCLUDED.mean_motion_dot, mean_motion_ddot = EXCLUDED.mean_motion_ddot, ingested_at = now()
		WHERE (data.satellite_gp.epoch, data.satellite_gp.name) IS DISTINCT FROM (EXCLUDED.epoch, EXCLUDED.name)`)
	if err != nil {
		return n, fmt.Errorf("insert satellite_gp: %w", err)
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM data.satellite_gp WHERE NOT (norad_id = ANY($1::bigint[]))`, fetch.Int64Array(ids)); err != nil {
		return n, fmt.Errorf("prune satellite_gp: %w", err)
	}
	return n, nil
}

type CatPipeline struct {
	URL string
}

func (p *CatPipeline) Dataset() fetch.Dataset {
	return fetch.Dataset{ID: CatDatasetID, Name: "人造物體目錄", MinGap: 12 * time.Hour}
}

type Cat struct {
	NoradID    int
	Name       string
	ObjectID   string
	ObjectType string
	OpsStatus  string
	Owner      string
	LaunchDate string
	LaunchSite string
	DecayDate  string
	Period     *float64
	Incl       *float64
	Apogee     *int
	Perigee    *int
}

// ParseCat 讀 satcat.csv，留下繞地球的物體，包含已經墜落的
func ParseCat(body []byte) ([]Cat, error) {
	r := csv.NewReader(bytes.NewReader(body))
	head, err := r.Read()
	if err != nil {
		return nil, fmt.Errorf("讀衛星目錄表頭：%w", err)
	}
	col := map[string]int{}
	for i, h := range head {
		col[strings.TrimSpace(h)] = i
	}
	for _, k := range []string{"OBJECT_NAME", "OBJECT_ID", "NORAD_CAT_ID", "OBJECT_TYPE", "OPS_STATUS_CODE", "OWNER",
		"LAUNCH_DATE", "LAUNCH_SITE", "DECAY_DATE", "PERIOD", "INCLINATION", "APOGEE", "PERIGEE", "ORBIT_CENTER"} {
		if _, ok := col[k]; !ok {
			return nil, fmt.Errorf("衛星目錄少了 %s 欄", k)
		}
	}
	get := func(rec []string, k string) string { return strings.TrimSpace(rec[col[k]]) }
	var out []Cat
	inOrbit := 0
	for {
		rec, err := r.Read()
		if err != nil {
			if errors.Is(err, io.EOF) {
				break
			}
			return nil, fmt.Errorf("讀衛星目錄：%w", err)
		}
		if len(rec) != len(head) || get(rec, "ORBIT_CENTER") != "EA" {
			continue
		}
		id, err := strconv.Atoi(get(rec, "NORAD_CAT_ID"))
		if err != nil || id <= 0 || get(rec, "OWNER") == "" || get(rec, "OBJECT_TYPE") == "" {
			continue
		}
		c := Cat{NoradID: id, Name: get(rec, "OBJECT_NAME"), ObjectID: get(rec, "OBJECT_ID"), ObjectType: get(rec, "OBJECT_TYPE"),
			OpsStatus: get(rec, "OPS_STATUS_CODE"), Owner: get(rec, "OWNER"), LaunchSite: get(rec, "LAUNCH_SITE"),
			Period: float(get(rec, "PERIOD")), Incl: float(get(rec, "INCLINATION")), Apogee: integer(get(rec, "APOGEE")),
			Perigee: integer(get(rec, "PERIGEE"))}
		if d := get(rec, "LAUNCH_DATE"); d != "" {
			if _, err := time.Parse(time.DateOnly, d); err == nil {
				c.LaunchDate = d
			}
		}
		if d := get(rec, "DECAY_DATE"); d != "" {
			if _, err := time.Parse(time.DateOnly, d); err != nil {
				continue
			}
			c.DecayDate = d
		} else {
			inOrbit++
		}
		out = append(out, c)
	}
	if inOrbit < 5000 {
		return nil, fmt.Errorf("在軌物體只有 %d 筆", inOrbit)
	}
	return out, nil
}

func (p *CatPipeline) Run(ctx context.Context, env fetch.Env) (fetch.Result, error) {
	var res fetch.Result
	url := p.URL
	if url == "" {
		url = DefaultCatURL
	}
	body, err := once(env).Get(ctx, url, url)
	if err != nil {
		return res, err
	}
	list, err := ParseCat(body)
	if err != nil {
		return res, err
	}
	res.RowsFetched = len(list)
	res.ObserveTime(env.Now())
	data := make([][]any, 0, len(list))
	ids := make([]int64, 0, len(list))
	for _, c := range list {
		ids = append(ids, int64(c.NoradID))
		data = append(data, []any{c.NoradID, c.Name, fetch.Nullable(c.ObjectID), c.ObjectType, fetch.Nullable(c.OpsStatus), c.Owner,
			fetch.Nullable(c.LaunchDate), fetch.Nullable(c.LaunchSite), c.Period, c.Incl, c.Apogee, c.Perigee, fetch.Nullable(c.DecayDate)})
	}
	tx, err := env.DB.BeginTx(ctx, nil)
	if err != nil {
		return res, err
	}
	defer tx.Rollback()
	n, err := saveCat(ctx, tx, data, ids)
	if err != nil {
		return res, err
	}
	res.RowsInserted = n
	return res, tx.Commit()
}

func saveCat(ctx context.Context, tx fetch.Execer, data [][]any, ids []int64) (int, error) {
	n, err := fetch.InsertRows(ctx, tx, `INSERT INTO data.satellite_cat (norad_id, name, object_id, object_type, ops_status,
		owner, launch_date, launch_site, period_min, inclination, apogee_km, perigee_km, decay_date) VALUES`, data,
		`ON CONFLICT (norad_id) DO UPDATE SET name = EXCLUDED.name, object_id = EXCLUDED.object_id, object_type = EXCLUDED.object_type,
		ops_status = EXCLUDED.ops_status, owner = EXCLUDED.owner, launch_date = EXCLUDED.launch_date, launch_site = EXCLUDED.launch_site,
		period_min = EXCLUDED.period_min, inclination = EXCLUDED.inclination, apogee_km = EXCLUDED.apogee_km,
		perigee_km = EXCLUDED.perigee_km, decay_date = EXCLUDED.decay_date, ingested_at = now()
		WHERE (data.satellite_cat.name, data.satellite_cat.ops_status, data.satellite_cat.owner, data.satellite_cat.apogee_km,
		       data.satellite_cat.perigee_km, data.satellite_cat.object_type, data.satellite_cat.decay_date)
		      IS DISTINCT FROM (EXCLUDED.name, EXCLUDED.ops_status, EXCLUDED.owner, EXCLUDED.apogee_km, EXCLUDED.perigee_km,
		                        EXCLUDED.object_type, EXCLUDED.decay_date)`)
	if err != nil {
		return n, fmt.Errorf("insert satellite_cat: %w", err)
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM data.satellite_cat WHERE NOT (norad_id = ANY($1::bigint[]))`, fetch.Int64Array(ids)); err != nil {
		return n, fmt.Errorf("prune satellite_cat: %w", err)
	}
	return n, nil
}

func float(s string) *float64 {
	v, err := strconv.ParseFloat(s, 64)
	if err != nil {
		return nil
	}
	return &v
}

func integer(s string) *int {
	v, err := strconv.Atoi(s)
	if err != nil {
		return nil
	}
	return &v
}
