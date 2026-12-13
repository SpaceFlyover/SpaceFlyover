-- SpaceFlyover
-- Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
-- SPDX-License-Identifier: AGPL-3.0-only

CREATE SCHEMA IF NOT EXISTS data;

CREATE TABLE IF NOT EXISTS data.satellite_gp (
    norad_id         integer PRIMARY KEY,
    name             text NOT NULL,
    object_id        text,
    epoch            timestamptz NOT NULL,
    mean_motion      double precision NOT NULL,
    eccentricity     double precision NOT NULL,
    inclination      double precision NOT NULL,
    raan             double precision NOT NULL,
    arg_perigee      double precision NOT NULL,
    mean_anomaly     double precision NOT NULL,
    bstar            double precision NOT NULL,
    mean_motion_dot  double precision NOT NULL,
    mean_motion_ddot double precision NOT NULL,
    ingested_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS data.satellite_cat (
    norad_id    integer PRIMARY KEY,
    name        text NOT NULL,
    object_id   text,
    object_type text NOT NULL,
    ops_status  text,
    owner       text NOT NULL,
    launch_date date,
    launch_site text,
    period_min  real,
    inclination real,
    apogee_km   integer,
    perigee_km  integer,
    ingested_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS satellite_cat_owner_idx ON data.satellite_cat (owner);
