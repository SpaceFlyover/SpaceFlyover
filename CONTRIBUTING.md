# 參與開發

謝謝你願意參與 SpaceFlyover。回報問題、修正天體資料、改進翻譯或程式都很歡迎。

## 目錄

- [回報問題](#回報問題)
- [送出修改](#送出修改)
- [送出前的檢查](#送出前的檢查)
- [慣例](#慣例)
- [授權](#授權)

## 回報問題

問題一律在 [GitHub Issues](https://github.com/SpaceFlyover/SpaceFlyover/issues) 或 [Discord](https://discord.gg/gU5gndueZH) 回報。送出前先搜尋一下，看看有沒有人回報過。

| 類型 | 請附上 |
|---|---|
| 天體資料有誤 | 網頁連結、看到的數值、正確數值和出處 |
| 網站問題 | 網頁連結、操作步驟、瀏覽器與裝置、截圖 |
| 翻譯問題 | 網頁連結、目前的文字、建議的文字 |
| 資安問題 | 不要公開回報，請見[資安政策](SECURITY.md) |

## 送出修改

所有修改一律用 Pull Request 送出。

1. Fork 這個倉庫，從 `main` 開新分支
2. 修改程式。新功能與修正問題盡量附上測試
3. 跑過[送出前的檢查](#送出前的檢查)
4. 開 Pull Request，寫下改了什麼、為什麼要改、怎麼測試
5. 畫面有改的話，附上修改前後的截圖

一個 Pull Request 只做一件事。大的修改請先開 issue 討論。

開發環境的設定見 [README 的快速開始](README.md#快速開始)。

## 送出前的檢查

前端在 `frontend/`：

```bash
npm ci
npx prettier --write src/
npm run lint
npm run typecheck
node scripts/i18n-check.mjs
npm test
npm run build
```

後端在 `backend/`：

```bash
gofmt -l .
go vet ./...
go test ./...
```

`gofmt -l .` 沒有輸出才算通過。資料庫測試需要 `TEST_DATABASE_URL`，沒有設定時會略過。

## 慣例

- 網站文字的原文用繁體中文，句子簡短。新增的字串要補上簡體中文和英文
- 天體數值要附出處，寫在程式註解或 NOTICE
- 新增圖片、模型或資料檔時，在 NOTICE 寫上來源和授權。只收能公開散布的素材
- 測試不要連到外部網站
- 不要把金鑰、密碼、主機位址或個人資料放進程式、文件或測試資料
- 每個程式檔開頭都要有授權檔頭，照現有檔案的格式

## 授權

送出的程式碼會以 [AGPL-3.0](LICENSE) 授權。

參與時請遵守[行為準則](CODE_OF_CONDUCT.md)。
