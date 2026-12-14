# 多語系

網站原文是繁體中文（臺灣）。另外支援簡體中文（中國）和英文。

## 寫法

- 原文就是翻譯的鍵。程式和資料檔都照常寫繁體中文。
- 畫面要顯示的字一律經過 `t()`：

  ```ts
  import { t } from '../i18n'
  t('點天體可以看介紹。')
  t('{n} 光年', { n: bigNum(ly) })
  ```

- 模板裡：`{{ t('統計') }}`、`:aria-label="t('關閉')"`。
- 資料檔（天體、恆星、星系…）的字串不用改，在元件顯示時包一層：`{{ t(body.name) }}`。
- 帶變數的字串不要用樣板字串，改成 `t('…{x}…', { x })`。佔位符名稱只用英文字母。
- 數字用 `src/i18n/units.ts` 的 `num()`、`bigNum()`。日期時間用 `intlLocale.value` 當 `Intl` 的語系。
- 程式邏輯用到的中文值（例如 `kind === '衛星'`）照舊，只在顯示時 `t()`。

## 字典

- `src/i18n/en/*.ts`、`src/i18n/zh-CN/*.ts`，每個檔案 `export default { '原文': '譯文' }`。
- 同一句原文在不同檔案要譯得一樣。

## 檢查

```
node scripts/i18n-check.mjs            # 全部
node scripts/i18n-check.mjs src/lib/spaceBodies.ts   # 只看指定檔案
```

會列出缺少的翻譯，和還沒改成 `t()` 的地方。
