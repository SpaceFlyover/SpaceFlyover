-- SpaceFlyover
-- Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
-- SPDX-License-Identifier: AGPL-3.0-only

ALTER TABLE data.satellite_cat ADD COLUMN IF NOT EXISTS decay_date date;
CREATE INDEX IF NOT EXISTS satellite_cat_launch_idx ON data.satellite_cat (launch_date);
