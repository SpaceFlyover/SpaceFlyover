// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

// 觸控螢幕的像素密度已經很高，不開反鋸齒
export const smooth = !(
  typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
)

// 切換尺度的動畫進行中時設成 true，背景工作會等動畫結束
export const motion = { busy: false }

export function idle(f: () => void) {
  const run = () => (motion.busy ? setTimeout(() => idle(f), 500) : f())
  if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 2000 })
  else setTimeout(run, 300)
}
