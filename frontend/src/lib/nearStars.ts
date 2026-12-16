// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { t } from '../i18n'
import { num } from '../i18n/units'
import { NEAR_STARS, type Star } from './spaceData'
import { photoLink } from './photoLinks'

const LY_PER_PC = 3.26156
const SUN_ABS = 4.83

export const STARS: (Star & { id: string })[] = NEAR_STARS.filter(
  (s): s is Star & { id: string } => !!s.id,
)
export const STAR = new Map(STARS.map((s) => [s.id, s]))

export function absMag(mag: number, ly: number): number {
  return mag + 5 - 5 * Math.log10(ly / LY_PER_PC)
}

export function visLum(mag: number, ly: number): number {
  return 10 ** ((SUN_ABS - absMag(mag, ly)) / 2.5)
}

export function starSize(mag: number | undefined, ly: number): number {
  if (mag === undefined) return 8
  const s = 9 + (SUN_ABS - absMag(mag, ly)) * 1.4
  return Math.min(22, Math.max(4, s))
}

export function kindOf(spec: string): string {
  if (spec.includes('III')) return spec.startsWith('K') ? '橙巨星' : '巨星'
  const c = spec[0]
  if (c === 'M') return '紅矮星'
  if (c === 'K') return '橙矮星'
  if (c === 'G') return '黃矮星'
  if (c === 'F') return '黃白色的恆星'
  if (c === 'A') return '白色的恆星'
  return spec
}

export function lumLabel(l: number): string {
  if (l >= 1.5) return t('太陽的 {n} 倍', { n: l >= 10 ? num(Math.round(l)) : num(l, 1) })
  if (l > 0.67) return t('和太陽差不多')
  const n = 1 / l
  const r =
    n >= 1000 ? Math.round(n / 100) * 100 : n >= 100 ? Math.round(n / 10) * 10 : Math.round(n)
  return t('太陽的 {n} 分之一', { n: num(r) })
}

const photos = import.meta.glob('../assets/stars/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

type Photo = { file: string; credit: string; caption: string }

const HST = 'ESA/Hubble & NASA'
const TWOMASS = '2MASS，經 CDS hips2fits'
const SKY = '2MASS 巡天的近紅外線影像。正中間就是這顆星。'

const PHOTOS: Record<string, Photo[]> = {
  trappist1: [
    {
      file: 'trappist1',
      credit: 'NASA/JPL-Caltech',
      caption: '想像圖。七顆行星都沒有被直接拍到過。',
    },
  ],
  sirius: [
    {
      file: 'sirius',
      credit: 'NASA, ESA, H. Bond (STScI), and M. Barstow (University of Leicester)',
      caption: '哈伯太空望遠鏡拍的天狼星。左下角的小點是白矮星天狼星 B。',
    },
  ],
  lalande21185: [{ file: 'lalande21185-2mass', credit: TWOMASS, caption: SKY }],
  'uv-ceti': [{ file: 'uv-ceti-2mass', credit: TWOMASS, caption: SKY }],
  ross154: [{ file: 'ross154-2mass', credit: TWOMASS, caption: SKY }],
  ross248: [{ file: 'ross248-2mass', credit: TWOMASS, caption: SKY }],
  'eps-eri': [{ file: 'eps-eri-2mass', credit: TWOMASS, caption: SKY }],
  lacaille9352: [{ file: 'lacaille9352-2mass', credit: TWOMASS, caption: SKY }],
  'ez-aqr': [{ file: 'ez-aqr-2mass', credit: TWOMASS, caption: SKY }],
  struve2398: [{ file: 'struve2398-2mass', credit: TWOMASS, caption: SKY }],
  groombridge34: [{ file: 'groombridge34-2mass', credit: TWOMASS, caption: SKY }],
  'dx-cnc': [{ file: 'dx-cnc-2mass', credit: TWOMASS, caption: SKY }],
  'tau-ceti': [{ file: 'tau-ceti-2mass', credit: TWOMASS, caption: SKY }],
  pollux: [{ file: 'pollux-2mass', credit: TWOMASS, caption: SKY }],
  proxima: [
    { file: 'proxima', credit: HST, caption: '哈伯太空望遠鏡拍的比鄰星。' },
    { file: 'proxima-2', credit: 'ESO', caption: '歐洲南方天文台拍的比鄰星。' },
  ],
  'alpha-cen': [
    { file: 'alpha-cen', credit: HST, caption: '哈伯太空望遠鏡拍的南門二 A 和 B。' },
    {
      file: 'alpha-cen-2',
      credit: 'Y. Beletsky (LCO)/ESO',
      caption: '智利的超大望遠鏡和南天的星空。',
    },
  ],
  barnard: [
    {
      file: 'barnard',
      credit: 'ESO/Digitized Sky Survey 2, Davide De Martin',
      caption: '巴納德星附近的天空。它在畫面中央。',
    },
  ],
  wolf359: [
    {
      file: 'wolf359',
      credit: 'Klaus Hohmann',
      caption: '沃夫 359 附近的天空。它很暗，肉眼看不到。',
    },
  ],
  procyon: [
    {
      file: 'procyon',
      credit: 'Giuseppe Donatiello',
      caption: '南河三和它的白矮星伴星南河三 B。',
    },
  ],
  '61-cyg': [
    {
      file: '61-cyg',
      credit: 'Гоша0102, CC BY-SA 4.0',
      caption: '天鵝座 61 的兩顆星靠得很近。',
    },
  ],
  'eps-ind': [
    {
      file: 'eps-ind',
      credit: 'ESA/Webb, NASA, CSA, STScI, E. Matthews (Max Planck Institute for Astronomy)',
      caption: '韋伯太空望遠鏡拍到的行星。左邊的亮點是行星，星號是恆星的位置。',
    },
    {
      file: 'eps-ind-2',
      credit: 'ESO/R.-D. Scholz et al. (AIP)',
      caption: '圓圈裡是棕矮星印第安座 ε B。右邊的亮星是印第安座 ε A。',
    },
  ],
  ross128: [
    {
      file: 'ross128',
      credit: 'ESO/Digitized Sky Survey 2, Davide De Martin',
      caption: '羅斯 128 附近的天空。它在畫面中央。',
    },
  ],
  altair: [{ file: 'altair', credit: 'Mike Durkin, CC BY-SA 2.0', caption: '從地面拍的河鼓二。' }],
  vega: [
    {
      file: 'vega',
      credit: 'Giuseppe Donatiello, CC0',
      caption: '從地面用望遠鏡拍的織女一。',
    },
  ],
  fomalhaut: [
    {
      file: 'fomalhaut',
      credit: 'NASA, ESA, CSA, A. Pagan (STScI), A. Gáspár (University of Arizona)',
      caption: '韋伯太空望遠鏡拍的北落師門塵埃帶。中間的星被遮住了。',
    },
    {
      file: 'fomalhaut-2',
      credit: 'NASA, ESA, P. Kalas (University of California, Berkeley)',
      caption: '哈伯太空望遠鏡拍的北落師門塵埃環。',
    },
    {
      file: 'fomalhaut-3',
      credit: 'NASA/JPL-Caltech/K. Stapelfeldt (JPL), James Clerk Maxwell Telescope',
      caption: '史匹哲太空望遠鏡用紅外線拍的塵埃盤。',
    },
  ],
  arcturus: [
    {
      file: 'arcturus',
      credit: 'Mikulski Archive for Space Telescopes (MAST), STScI, NASA',
      caption: '巡天影像裡的大角星。',
    },
  ],
}

export function starPhotos(
  id: string,
): { url: string; credit: string; caption: string; link?: string }[] {
  return (PHOTOS[id] ?? []).flatMap((p) => {
    const url = photos[`../assets/stars/photo-${p.file}.webp`]
    return url
      ? [{ url, credit: p.credit, caption: p.caption, link: photoLink('stars', p.file) }]
      : []
  })
}
