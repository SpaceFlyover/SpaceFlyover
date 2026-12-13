-- SpaceFlyover
-- Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
-- SPDX-License-Identifier: AGPL-3.0-only

CREATE TABLE IF NOT EXISTS data.fetch_state (
    job              text PRIMARY KEY,
    last_attempt     timestamptz NOT NULL,
    last_success     timestamptz,
    last_error       text,
    rows_fetched     integer,
    rows_inserted    integer,
    last_observed_at timestamptz
);
