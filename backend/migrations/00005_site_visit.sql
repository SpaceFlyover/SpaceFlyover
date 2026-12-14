-- SpaceFlyover
-- Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
-- SPDX-License-Identifier: AGPL-3.0-only

-- 頁尾的瀏覽人次，只存每天的總數
CREATE TABLE IF NOT EXISTS data.spaceflyover_visit_daily (
    day    date PRIMARY KEY,
    visits bigint NOT NULL DEFAULT 0
);
