// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package screen

import (
	"context"
	"database/sql"

	"space-map/backend/internal/cache"
)

type Querier interface {
	QueryContext(ctx context.Context, query string, args ...any) (*sql.Rows, error)
}

type Service struct {
	DB         Querier
	satellites *cache.Cache[[]byte]
}

func New(db Querier) *Service {
	return &Service{DB: db, satellites: cache.New[[]byte](3)}
}

// DatasetUpdated 讓用到這個資料集的快取在下次請求時重新查詢
func (s *Service) DatasetUpdated(id string) { s.satellites.Invalidate(id) }

func (s *Service) InvalidateAll() { s.satellites.InvalidateAll() }
