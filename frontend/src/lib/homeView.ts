// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

export const HOME_LON = 121
export const HOME_LAT = 18
export const FOV = 38

const NEAR_HOME = 7
const MEO_RADIUS = 1.7
const TAN_V = Math.tan((FOV / 2) * (Math.PI / 180))

// homeDistance 是首頁視角的鏡頭距離，直式畫面拉遠到看得到中軌道
export function homeDistance(w: number, h: number) {
  if (!w || !h || w >= h) return NEAR_HOME
  const t = TAN_V * (w / h) * 0.95
  return Math.max(NEAR_HOME, MEO_RADIUS * Math.sqrt(1 + 1 / (t * t)))
}

// earthShare 是地球直徑占畫面高度的比例
export function earthShare(d: number) {
  return 1 / Math.sqrt(d * d - 1) / TAN_V
}
