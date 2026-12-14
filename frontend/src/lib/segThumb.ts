// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import type { Directive } from 'vue'

type State = { thumb: HTMLSpanElement; ro: ResizeObserver; styled: boolean; shown: boolean }

const states = new WeakMap<HTMLElement, State>()

const ACTIVE = ':scope > [aria-pressed="true"], :scope > label:has(input:checked)'

function place(el: HTMLElement) {
  const st = states.get(el)
  if (!st) return
  const on = el.querySelector<HTMLElement>(ACTIVE)
  if (!on || !el.offsetWidth) {
    st.thumb.style.opacity = '0'
    st.shown = false
    return
  }
  if (!st.styled) {
    const cs = getComputedStyle(on)
    st.thumb.style.background = cs.backgroundColor
    st.thumb.style.boxShadow = cs.boxShadow === 'none' ? '' : cs.boxShadow
    st.thumb.style.borderRadius = cs.borderRadius
    st.styled = true
    el.classList.add('seg-thumbed')
  }
  const t = st.thumb
  const instant = !st.shown
  if (instant) t.style.transition = 'none'
  t.style.width = `${on.offsetWidth}px`
  t.style.height = `${on.offsetHeight}px`
  t.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`
  t.style.opacity = '1'
  if (instant) {
    void t.offsetWidth
    t.style.transition = ''
  }
  st.shown = true
}

export const vSeg: Directive<HTMLElement> = {
  mounted(el) {
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative'
    const thumb = document.createElement('span')
    thumb.className = 'seg-thumb'
    thumb.setAttribute('aria-hidden', 'true')
    el.prepend(thumb)
    const ro = new ResizeObserver(() => {
      const st = states.get(el)
      if (st) st.shown = false
      place(el)
    })
    ro.observe(el)
    states.set(el, { thumb, ro, styled: false, shown: false })
    el.addEventListener('change', () => place(el))
    place(el)
  },
  updated(el) {
    place(el)
  },
  unmounted(el) {
    states.get(el)?.ro.disconnect()
    states.delete(el)
  },
}
