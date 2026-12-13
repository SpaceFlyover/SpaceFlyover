// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package fetch

import (
	"context"
	"database/sql"
	"fmt"
	"strconv"
	"strings"
)

const BatchRows = 500

type Execer interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
}

func InsertRows(ctx context.Context, tx Execer, head string, rows [][]any, tail string) (int, error) {
	n := 0
	for start := 0; start < len(rows); start += BatchRows {
		batch := rows[start:min(start+BatchRows, len(rows))]
		var b strings.Builder
		b.WriteString(head)
		var args []any
		for i, r := range batch {
			if i > 0 {
				b.WriteString(",")
			}
			b.WriteString(" (")
			for j, v := range r {
				if j > 0 {
					b.WriteString(", ")
				}
				args = append(args, v)
				fmt.Fprintf(&b, "$%d", len(args))
			}
			b.WriteString(")")
		}
		b.WriteString(" ")
		b.WriteString(tail)
		res, err := tx.ExecContext(ctx, b.String(), args...)
		if err != nil {
			return n, err
		}
		affected, _ := res.RowsAffected()
		n += int(affected)
	}
	return n, nil
}

// Int64Array 轉成 PostgreSQL 陣列文字，不依賴特定驅動的陣列型別
func Int64Array(ids []int64) string {
	var b strings.Builder
	b.WriteByte('{')
	for i, id := range ids {
		if i > 0 {
			b.WriteByte(',')
		}
		b.WriteString(strconv.FormatInt(id, 10))
	}
	b.WriteByte('}')
	return b.String()
}

func Nullable(s string) any {
	if s == "" {
		return nil
	}
	return s
}
