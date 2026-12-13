// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package screen

import (
	"context"
	"strings"
	"testing"

	"space-map/backend/internal/testdb"
)

func TestSatelliteQueries(t *testing.T) {
	tx := testdb.Tx(t)
	ctx := context.Background()
	exec := func(q string) {
		t.Helper()
		if _, err := tx.ExecContext(ctx, q); err != nil {
			t.Fatal(err)
		}
	}
	exec(`INSERT INTO data.satellite_gp VALUES
		(25544, 'ISS (ZARYA)', '1998-067A', '2026-12-12T10:11:12.123456Z', 15.5, 0.0007, 51.6, 10, 20, 30, 0.0001, 0.00001, 0, '2026-12-13T01:02:03Z')`)
	exec(`INSERT INTO data.satellite_cat (norad_id, name, object_id, object_type, ops_status, owner, launch_date, launch_site,
		period_min, inclination, apogee_km, perigee_km, decay_date, ingested_at) VALUES
		(25544, 'ISS (ZARYA)', '1998-067A', 'PAY', '+', 'ISS', '1998-11-20', 'TYMSC', 92.88, 51.64, 420, 415, NULL, '2026-12-13T00:00:00Z'),
		(1, 'SL-1 R/B', '1957-001A', 'R/B', 'D', 'CIS', '1957-10-04', 'TYMSC', 96.19, 65.1, 938, 214, '1957-12-01', '2026-12-13T00:00:00Z'),
		(9, 'NO DATE', NULL, 'DEB', NULL, 'US', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-13T00:00:00Z')`)
	exec(`INSERT INTO data.satellite_object VALUES
		(25544, 'ISS', 'PAY', 'ISS', '1998-11-20', 'TYMSC', '2026-12-12T00:00:00Z', 15.5, 0.0007, 51.6, 10, 20, 30, 0.0001, 0.00001, 0, '2026-12-13T00:00:00Z'),
		(50000, 'DEB 1', 'DEB', 'PRC', '1999-05-10', 'TAISC', '2026-12-12T00:00:00.5Z', 14.2, 0.001, 98.5, 1, 2, 3, 0.0002, 0, 0, '2026-12-13T05:00:00Z')`)

	s := New(tx)
	b, err := s.Satellites(ctx)
	if err != nil {
		t.Fatal(err)
	}
	want := `{"fields":["norad_id","name","epoch","mean_motion","eccentricity","inclination","raan","arg_perigee","mean_anomaly","bstar","mean_motion_dot","mean_motion_ddot","owner","launch_date","launch_site"],"rows":[[25544,"ISS (ZARYA)","2026-12-12T10:11:12.123456",15.5,0.0007,51.6,10,20,30,0.0001,0.00001,0,"ISS","1998-11-20","TYMSC"]],"updated_at":"2026-12-13T01:02:03Z"}`
	if string(b) != want {
		t.Fatalf("satellites\n got %s\nwant %s", b, want)
	}

	b, err = s.SatelliteHistory(ctx)
	if err != nil {
		t.Fatal(err)
	}
	want = `{"fields":["norad_id","name","type","owner","launch_date","decay_date","launch_site","period_min","inclination","apogee_km","perigee_km"],"rows":[[1,"SL-1 R/B","R","CIS","1957-10-04","1957-12-01","TYMSC",96.2,65.1,938,214],[25544,"ISS (ZARYA)","P","ISS","1998-11-20","","TYMSC",92.9,51.6,420,415]],"updated_at":"2026-12-13T00:00:00Z"}`
	if string(b) != want {
		t.Fatalf("history\n got %s\nwant %s", b, want)
	}

	b, err = s.SatelliteObjects(ctx)
	if err != nil {
		t.Fatal(err)
	}
	want = `{"fields":["norad_id","name","epoch","mean_motion","eccentricity","inclination","raan","arg_perigee","mean_anomaly","bstar","mean_motion_dot","mean_motion_ddot","owner","launch_date","launch_site","type"],"rows":[[50000,"DEB 1","2026-12-12T00:00:00.500000",14.2,0.001,98.5,1,2,3,0.0002,0,0,"PRC","1999-05-10","TAISC","D"]],"updated_at":"2026-12-13T05:00:00Z"}`
	if string(b) != want {
		t.Fatalf("objects\n got %s\nwant %s", b, want)
	}

	exec(`DELETE FROM data.satellite_gp`)
	if b, _ := s.Satellites(ctx); !strings.Contains(string(b), "25544") {
		t.Fatal("cached response should stay until invalidated")
	}
	s.DatasetUpdated("satellite_gp")
	b, err = s.Satellites(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(b), `"rows":[],"updated_at":null`) {
		t.Fatalf("after invalidate %s", b)
	}
}
