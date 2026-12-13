// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package fetch

import "time"

var Taipei = time.FixedZone("Asia/Taipei", 8*60*60)

// Schedule 從臺北時間零時加 Offset 起算，每 Every 跑一次。Every 不可超過一天
type Schedule struct {
	Every  time.Duration
	Offset time.Duration
}

func (s Schedule) Next(now time.Time) time.Time {
	local := now.In(Taipei)
	midnight := time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, Taipei)
	elapsed := local.Sub(midnight) - s.Offset
	slots := elapsed / s.Every
	if elapsed < 0 {
		slots = -1
	}
	next := midnight.Add(s.Offset + (slots+1)*s.Every)
	for !next.After(now) {
		next = next.Add(s.Every)
	}
	return next
}

func (s Schedule) Prev(now time.Time) time.Time {
	return s.Next(now).Add(-s.Every)
}
