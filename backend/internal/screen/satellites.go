// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package screen

import (
	"context"
	"database/sql"
	"encoding/json"
	"math"
	"time"
)

const satellitesTTL = time.Hour

// SatelliteFields 是 Satellites 每一列的欄位順序
var SatelliteFields = []string{"norad_id", "name", "epoch", "mean_motion", "eccentricity", "inclination", "raan",
	"arg_perigee", "mean_anomaly", "bstar", "mean_motion_dot", "mean_motion_ddot", "owner", "launch_date", "launch_site"}

// Satellites 回傳所有運作中衛星的軌道根數。位置由瀏覽器計算
func (s *Service) Satellites(ctx context.Context) ([]byte, error) {
	b, _, err := s.satellites.Get(ctx, "all", []string{"satellite_gp", "satellite_cat"}, satellitesTTL, func(ctx context.Context) ([]byte, error) {
		rows, err := s.DB.QueryContext(ctx, `
			SELECT g.norad_id, g.name, g.epoch, g.mean_motion, g.eccentricity, g.inclination, g.raan, g.arg_perigee,
			       g.mean_anomaly, g.bstar, g.mean_motion_dot, g.mean_motion_ddot, coalesce(c.owner, ''),
			       coalesce(to_char(c.launch_date, 'YYYY-MM-DD'), ''), coalesce(c.launch_site, ''), g.ingested_at
			FROM data.satellite_gp g
			LEFT JOIN data.satellite_cat c USING (norad_id)
			ORDER BY g.norad_id`)
		if err != nil {
			return nil, err
		}
		defer rows.Close()
		data := [][]any{}
		var updated time.Time
		for rows.Next() {
			var id int
			var name, owner, launch, site string
			var epoch, ingested time.Time
			var mm, ecc, inc, raan, argp, ma, bstar, mmd, mmdd float64
			if err := rows.Scan(&id, &name, &epoch, &mm, &ecc, &inc, &raan, &argp, &ma, &bstar, &mmd, &mmdd, &owner, &launch, &site, &ingested); err != nil {
				return nil, err
			}
			if ingested.After(updated) {
				updated = ingested
			}
			data = append(data, []any{id, name, epoch.UTC().Format("2006-01-02T15:04:05.000000"), mm, ecc, inc, raan, argp, ma,
				bstar, mmd, mmdd, owner, launch, site})
		}
		if err := rows.Err(); err != nil {
			return nil, err
		}
		var up any
		if !updated.IsZero() {
			up = updated.UTC().Format(time.RFC3339)
		}
		return json.Marshal(map[string]any{"fields": SatelliteFields, "updated_at": up, "rows": data})
	})
	return b, err
}

// SatelliteHistoryFields 是 SatelliteHistory 每一列的欄位順序
var SatelliteHistoryFields = []string{"norad_id", "name", "type", "owner", "launch_date", "decay_date", "launch_site",
	"period_min", "inclination", "apogee_km", "perigee_km"}

// SatelliteHistory 回傳衛星目錄裡所有繞地球的物體，包含已經墜落的
func (s *Service) SatelliteHistory(ctx context.Context) ([]byte, error) {
	b, _, err := s.satellites.Get(ctx, "history", []string{"satellite_cat"}, satellitesTTL, func(ctx context.Context) ([]byte, error) {
		rows, err := s.DB.QueryContext(ctx, `
			SELECT norad_id, name, object_type, owner, coalesce(to_char(launch_date, 'YYYY-MM-DD'), ''),
			       coalesce(to_char(decay_date, 'YYYY-MM-DD'), ''), coalesce(launch_site, ''),
			       period_min, inclination, apogee_km, perigee_km, ingested_at
			FROM data.satellite_cat
			WHERE launch_date IS NOT NULL
			ORDER BY launch_date, norad_id`)
		if err != nil {
			return nil, err
		}
		defer rows.Close()
		data := [][]any{}
		var updated time.Time
		for rows.Next() {
			var id int
			var name, typ, owner, launch, decay, site string
			var period, incl sql.NullFloat64
			var apogee, perigee sql.NullInt64
			var ingested time.Time
			if err := rows.Scan(&id, &name, &typ, &owner, &launch, &decay, &site, &period, &incl, &apogee, &perigee, &ingested); err != nil {
				return nil, err
			}
			if ingested.After(updated) {
				updated = ingested
			}
			data = append(data, []any{id, name, objectType(typ), owner, launch, decay, site, nullFloat(period, 1),
				nullFloat(incl, 1), nullInt(apogee), nullInt(perigee)})
		}
		if err := rows.Err(); err != nil {
			return nil, err
		}
		var up any
		if !updated.IsZero() {
			up = updated.UTC().Format(time.RFC3339)
		}
		return json.Marshal(map[string]any{"fields": SatelliteHistoryFields, "updated_at": up, "rows": data})
	})
	return b, err
}

func objectType(t string) string {
	switch t {
	case "PAY":
		return "P"
	case "R/B":
		return "R"
	case "DEB":
		return "D"
	}
	return "U"
}

func nullFloat(v sql.NullFloat64, digits int) any {
	if !v.Valid {
		return nil
	}
	p := math.Pow10(digits)
	return math.Round(v.Float64*p) / p
}

func nullInt(v sql.NullInt64) any {
	if !v.Valid {
		return nil
	}
	return v.Int64
}

// SatelliteObjectFields 是 SatelliteObjects 每一列的欄位順序，前面和 SatelliteFields 一樣
var SatelliteObjectFields = append(append([]string{}, SatelliteFields...), "type")

// SatelliteObjects 回傳運作中衛星以外的在軌物體，例如火箭殘骸、碎片和停用的衛星
func (s *Service) SatelliteObjects(ctx context.Context) ([]byte, error) {
	b, _, err := s.satellites.Get(ctx, "objects", []string{"satellite_objects", "satellite_gp"}, satellitesTTL, func(ctx context.Context) ([]byte, error) {
		rows, err := s.DB.QueryContext(ctx, `
			SELECT o.norad_id, o.name, o.epoch, o.mean_motion, o.eccentricity, o.inclination, o.raan, o.arg_perigee,
			       o.mean_anomaly, o.bstar, o.mean_motion_dot, o.mean_motion_ddot, coalesce(c.owner, o.country, ''),
			       coalesce(to_char(coalesce(c.launch_date, o.launch_date), 'YYYY-MM-DD'), ''),
			       coalesce(c.launch_site, o.launch_site, ''), o.object_type, o.ingested_at
			FROM data.satellite_object o
			LEFT JOIN data.satellite_cat c USING (norad_id)
			WHERE NOT EXISTS (SELECT 1 FROM data.satellite_gp g WHERE g.norad_id = o.norad_id)
			ORDER BY o.norad_id`)
		if err != nil {
			return nil, err
		}
		defer rows.Close()
		data := [][]any{}
		var updated time.Time
		for rows.Next() {
			var id int
			var name, owner, launch, site, typ string
			var epoch, ingested time.Time
			var mm, ecc, inc, raan, argp, ma, bstar, mmd, mmdd float64
			if err := rows.Scan(&id, &name, &epoch, &mm, &ecc, &inc, &raan, &argp, &ma, &bstar, &mmd, &mmdd, &owner, &launch,
				&site, &typ, &ingested); err != nil {
				return nil, err
			}
			if ingested.After(updated) {
				updated = ingested
			}
			data = append(data, []any{id, name, epoch.UTC().Format("2006-01-02T15:04:05.000000"), mm, ecc, inc, raan, argp, ma,
				bstar, mmd, mmdd, owner, launch, site, objectType(typ)})
		}
		if err := rows.Err(); err != nil {
			return nil, err
		}
		var up any
		if !updated.IsZero() {
			up = updated.UTC().Format(time.RFC3339)
		}
		return json.Marshal(map[string]any{"fields": SatelliteObjectFields, "updated_at": up, "rows": data})
	})
	return b, err
}
