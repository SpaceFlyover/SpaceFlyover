// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

// 用法：node scripts/i18n-check.mjs [檔案路徑...]
// 列出沒翻譯的字串，和要改成 t() 的地方

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { parse } from '@vue/compiler-sfc'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'src')
const CJK = /[㐀-鿿]/
const LOCALES = ['en', 'zh-CN']

const only = process.argv.slice(2).map((p) => path.resolve(p))

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) return p === path.join(src, 'i18n') ? [] : files(p)
    if (p === path.join(src, 'i18n', 'units.ts')) return []
    return /\.(ts|vue)$/.test(e.name) && !/\.test\.ts$/.test(e.name) ? [p] : []
  })
}

const keys = new Map()
const problems = []

function addKey(k, where) {
  if (!keys.has(k)) keys.set(k, where)
}

function scanCode(code, file, lineBase, asExpr) {
  const sf = ts.createSourceFile(
    'x.ts',
    asExpr ? `(${code})` : code,
    ts.ScriptTarget.Latest,
    true,
  )
  const visit = (n) => {
    if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && CJK.test(n.text)) {
      const line = lineBase + sf.getLineAndCharacterOfPosition(n.getStart()).line
      addKey(n.text, `${file}:${line}`)
    }
    if (ts.isTemplateExpression(n) && CJK.test(n.getText())) {
      const line = lineBase + sf.getLineAndCharacterOfPosition(n.getStart()).line
      problems.push(`${file}:${line} 帶變數的中文字串要改成 t('…{x}…', { x })：${n.getText().slice(0, 60)}`)
      return
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
}

function scanTemplate(node, file) {
  for (const c of node.children ?? []) {
    const line = c.loc?.start.line ?? 0
    if (c.type === 2 && CJK.test(c.content)) {
      problems.push(`${file}:${line} 模板裡的中文要用 {{ t('…') }}：${c.content.trim().slice(0, 40)}`)
    }
    if (c.type === 5) scanCode(c.content.content, file, line, true)
    if (c.type === 1) {
      for (const p of c.props) {
        if (p.type === 6 && p.value && CJK.test(p.value.content)) {
          problems.push(`${file}:${p.loc.start.line} 屬性 ${p.name} 要改成 :${p.name}="t('…')"`)
        }
        if (p.type === 7 && p.exp?.content) {
          const exp = p.exp.content
          if (p.name === 'for') {
            const m = exp.match(/\s(?:in|of)\s([\s\S]*)$/)
            if (m) scanCode(m[1], file, p.loc.start.line, true)
          } else if (p.name === 'on' || p.name === 'slot') {
            if (CJK.test(exp)) scanCode(exp.includes('=>') ? exp : `()=>{${exp}}`, file, p.loc.start.line, true)
          } else scanCode(exp, file, p.loc.start.line, true)
        }
      }
      scanTemplate(c, file)
    }
    if (c.type === 9 || c.type === 10 || c.type === 11) scanTemplate(c, file)
  }
}

for (const f of files(src)) {
  const rel = path.relative(root, f).replaceAll('\\', '/')
  const code = fs.readFileSync(f, 'utf8')
  if (f.endsWith('.ts')) {
    scanCode(code, rel, 1, false)
    continue
  }
  const { descriptor: d } = parse(code)
  for (const s of [d.script, d.scriptSetup]) {
    if (s) scanCode(s.content, rel, s.loc.start.line, false)
  }
  if (d.template?.ast) scanTemplate(d.template.ast, rel)
}

async function loadDict(loc) {
  const dir = path.join(src, 'i18n', loc)
  const out = {}
  if (!fs.existsSync(dir)) return out
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith('.ts'))) {
    const code = fs.readFileSync(path.join(dir, name), 'utf8')
    const js = ts.transpileModule(code, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText
    const mod = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`)
    for (const [k, v] of Object.entries(mod.default)) {
      if (k in out && out[k] !== v) problems.push(`i18n/${loc}/${name} 重複的鍵譯法不同：${k.slice(0, 40)}`)
      out[k] = v
    }
  }
  return out
}

const inScope = (where) =>
  !only.length || only.some((o) => path.resolve(root, where.split(':')[0]) === o)

let missing = 0
for (const loc of LOCALES) {
  const dict = await loadDict(loc)
  for (const [k, where] of keys) {
    if (!(k in dict) && inScope(where)) {
      missing++
      console.log(`[${loc}] 缺翻譯 ${where}  ${JSON.stringify(k)}`)
    }
  }
}
const shown = problems.filter((p) => inScope(p))
for (const p of shown) console.log(p)
console.log(`\n共 ${keys.size} 個字串，缺翻譯 ${missing} 筆，要修改 ${shown.length} 處`)
process.exit(missing || shown.length ? 1 : 0)

