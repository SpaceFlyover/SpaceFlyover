// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

const parts = import.meta.glob('./zh-CN/*.ts', { eager: true, import: 'default' }) as Record<
  string,
  Record<string, string>
>

export default Object.assign({}, ...Object.values(parts)) as Record<string, string>
