// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { computed, ref, shallowRef } from 'vue'

export type Locale = 'zh-TW' | 'zh-CN' | 'en'

export const LOCALES: { id: Locale; name: string; html: string; intl: string }[] = [
  { id: 'zh-TW', name: '繁體中文', html: 'zh-Hant-TW', intl: 'zh-TW' },
  { id: 'zh-CN', name: '简体中文', html: 'zh-Hans-CN', intl: 'zh-CN' },
  { id: 'en', name: 'English', html: 'en', intl: 'en-US' },
]

type Dict = Record<string, string>

const loaders: Record<Exclude<Locale, 'zh-TW'>, () => Promise<{ default: Dict }>> = {
  'zh-CN': () => import('./zh-CN'),
  en: () => import('./en'),
}

export const locale = ref<Locale>('zh-TW')
const dict = shallowRef<Dict>({})

export const intlLocale = computed(() => LOCALES.find((l) => l.id === locale.value)!.intl)

const TW_ZONES = ['Asia/Taipei']
const CN_ZONES = [
  'Asia/Shanghai',
  'Asia/Chongqing',
  'Asia/Chungking',
  'Asia/Harbin',
  'Asia/Urumqi',
  'Asia/Kashgar',
  'PRC',
]

// 網址上的 lang 參數
export const URL_CODE: Record<Locale, string> = { 'zh-TW': 'tw', 'zh-CN': 'cn', en: 'en' }

// 站內連結帶上目前語言
export const langQuery = computed(() => ({ lang: URL_CODE[locale.value] }))

export function fromUrlCode(v: unknown): Locale | null {
  return (Object.keys(URL_CODE) as Locale[]).find((l) => URL_CODE[l] === v) ?? null
}

export function isLocale(v: unknown): v is Locale {
  return v === 'zh-TW' || v === 'zh-CN' || v === 'en'
}

// 網址沒有 lang 時，依所在地區決定：臺灣用繁體、中國用簡體，其他用英文
export function regionLocale(): Locale {
  let zone = ''
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  } catch {
    return 'en'
  }
  if (TW_ZONES.includes(zone)) return 'zh-TW'
  if (CN_ZONES.includes(zone)) return 'zh-CN'
  return 'en'
}

export async function setLocale(l: Locale) {
  if (l === locale.value && (l === 'zh-TW' || Object.keys(dict.value).length)) return
  dict.value = l === 'zh-TW' ? {} : (await loaders[l]()).default
  locale.value = l
  document.documentElement.lang = LOCALES.find((x) => x.id === l)!.html
}

// t 把繁體中文原文換成目前語言。{name} 會換成 vars 裡的值
// 同一個詞要分開翻譯時在後面加 @情境，例如 '星座@sign'，繁中顯示時會拿掉
export function t(s: string, vars?: Record<string, string | number>): string {
  let out = dict.value[s] ?? s.replace(/@\w+$/, '')
  if (!vars) return out
  if (out.includes(' || ')) {
    const [one, many] = out.split(' || ')
    out = Number(vars.n) === 1 ? one! : many!
  }
  out = out.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m))
  return locale.value === 'en' ? out : out.replace(/([萬億兆万亿]) (?=[一-鿿])/g, '$1')
}
