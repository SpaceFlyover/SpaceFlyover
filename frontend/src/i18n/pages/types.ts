// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

export type Block =
  | { h: string }
  | { p: string }
  | { site: { label: string; name: string; desc: string; href: string } }
  | { ul: string[] }
  | { dl: [string, string][] }
  | { mail: string }

export interface Doc {
  title: string
  updated?: string
  blocks: Block[]
}

export interface Pages {
  about: Doc
  privacy: Doc
  terms: Doc
  nav: { about: string; privacy: string; terms: string; map: string; stats: string }
}

export const MAIL = 'support@spaceflyover.com'
export const REPO = 'https://github.com/SpaceFlyover/SpaceFlyover'
