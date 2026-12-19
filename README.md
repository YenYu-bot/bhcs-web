# 百宏文教機構官網

正式站：https://www.bhcs.com.tw/ 。GitHub Pages 從 `main` 發布靜態檔案。修改應以 PR 交付，等 CI 通過再合併，部署後確認正式網址。

## 來源與產出

- 主站頁面：根目錄 HTML；共用樣式 `assets/style.css`，選單與預約流程 `assets/site.js`。
- 研究站：`scripts/science/` 為教材與互動來源，`assets/researcher-lab.*` 為共用研究員介面。修改來源後執行 `build_science.mjs`，不要只改產出頁。
- 頁首、頁尾、聯絡列與營業時間：單一來源在 `scripts/site/`（`header.html`、`footer.html`、`dock.html`、`site.json`）。`build_shell.py` 以 `<!-- site-header:start -->` 等標記注入主站各頁與文章頁，並同步各頁 JSON-LD 的 `openingHoursSpecification`；改導覽或營業時間只改來源，不要直接改頁面。
- 教育觀點：文章正文及閱讀版面保留在 `wenzhang/*.html`。`build_site.mjs` 套用文章頁的樣式與腳本；品牌覆蓋樣式在 `assets/article-site.css`。新增或由外部流程產生文章後，也要執行這個步驟。
- `build_site.mjs` 同時更新主站資源版本；共用 CSS／JS 改動時更新該腳本的 `version`。
- 學習資源頁的所有數字（總數、分類膠囊、各區塊與單元列計數、「顯示全部 N 項」）由 `build_resources.py` 依頁面實際連結計算：`.res-sec` 內 `.tpills` 的直接子連結與 `.science-category li` 內的連結各算一項，同一單元列有幾個按鈕就算幾項。`check_resources.py` 檢查本地 href 存在、`?topic=` 對得到引擎的 topic key，並列出重複 href 與同名不同 href。
- 數學單檔工具保留自身的出題與列印版面；來源及驗收說明見 `scripts/README.md`。
- 英文文法填空練習：頁面 `tools/english-grammar.html`，出題引擎在 `assets/english-grammar/`（`core.js` 共用、`lexicon.js` 詞庫、`topics/` 各主題、`topics.js` 列出已公開主題）。字表 `scripts/english-grammar/wordlist-2000.json` 來自百宏「英文單字 2000」。`scripts/test_english_grammar.mjs` 以獨立規則重算每題答案並檢查字彙範圍。新主題先只在本機或 PR 產生樣本卷審題，審過才加入 `topics.js`，並在學習資源頁加上 `?topic=<id>` 連結（`check_resources.py` 會核對 id）。可選「整句翻譯」5 或 10 題放在卷末：由 `core.js` 的 `fullSentence()` 從同主題、同句型新出的題目還原完整英文句（去掉提示，對話題取問句），教用版印參考答案；加入翻譯不會改變前面的填充題，卷號以 `-T5`／`-T10` 結尾；選「只出翻譯」則整張卷子都是翻譯題（題數同設定），卷號以 `-TO` 結尾。主題可用 `noTranslate` 把對答式句型（如 So do I）排除在翻譯之外。總複習混合卷 `tools/english-grammar-mix.html` 用 `core.js` 的 `buildMixSheet()`：勾選多個主題，題數平均分配，每個主題各成一大題（每 5 題多用一種預設句型，由種子決定），卷號 `MIX-2M-BE.SIM.PST-F1-30-48213-T5` 可還原。主詞池除了代名詞、家人、人名，還有所有格主詞（`lexicon.js` 的 `extraSubjects`）：Tom's mother、共同所有 Tom and Amy's mother（單數）、分別所有 Tom's and Amy's mothers（複數），測試以被擁有的名詞判斷單複數。
- 英文單字練習卷：頁面 `tools/english-vocab.html`，引擎 `assets/english-vocab/core.js`（中翻英、英翻中、缺字母、詞性、字母重組；卷號 `V-115-1-KB1-…` 含學期）。課本字表每學期一檔（`assets/english-vocab/115-1.js`：康軒、南一、翰林七上／八上／九上），由出版社單字講義擷取單字、詞性、中文與課次，**不收例句**；新學期另存新檔並在 `terms.js` 登記，舊學期保留以便還原舊卷號。`w2000.js` 由 `scripts/build_english_vocab.py` 從英文單字 2000 產生。`scripts/test_english_vocab.mjs` 檢查字表標註（版本、冊次、學期、來源、更新日期）、不含例句，並以獨立規則重算答案；字表超過一學期未更新會印出警告。
- P1 數學螢幕配色由 `scripts/build_math_brand.mjs` 內嵌至 39 個單檔（88 個入口），不增加外部依賴；原始列印規則不改，教用答案統一品牌紅。後續 P2 或教材項目若刻意修改出題邏輯，須更新 `check_math_brand.cjs` 的 P1 基準與對應回歸測試，不能停用數學檢查。

## 建置與檢查

```sh
npm ci --prefix scripts
node scripts/build_science.mjs
node scripts/build_site.mjs
python3 scripts/build_shell.py
python3 scripts/build_resources.py
node scripts/build_math_brand.mjs
python3 scripts/check_resources.py
npm test --prefix scripts
node scripts/check_science_integration.cjs
```

產出納入 Git 後，再重跑建置應沒有差異。CI 另跑 researcher batch 1–5、真實 Chromium 全站及預約流程、研究站構圖、顯微鏡拖曳與全站操作。瀏覽器檢查需要 Playwright 與 Chromium，輸出截圖會上傳為 Actions artifacts。JSDOM 通過不等於真實畫面已驗收。

CI 定義在 `.github/workflows/ci.yml`，每個 PR 與每次 main 更新都跑全部檢查，並拆成可同時執行的工作：`core`（建置一致性、資源連結、單元測試、研究站 batch）、`site`、`science-layout`、`science-stations`、`science-guided`、`math-browser`、`math-regression`（四組平行）、`math-diversity`，以及 `specific-heat`、`solubility`、`metal-activity` 獨立實驗桌瀏覽器驗收（共 11 類必要工作）。合併只看最後的 **CI Gate**：上述每一項都必須成功，略過或取消都算不通過。同一 PR 重推會取消舊的執行；main 的每個 commit 都會完整跑完。CI 結構本身由 `scripts/test_ci_workflow.mjs` 鎖住（列在 `npm test`），改 `ci.yml` 時要同步更新這支測試。

## 預約流程與資料

目前採 LINE 預約，沒有啟用直接收件的後端。填寫資料後會另開百宏官方 LINE；家長必須在 LINE 按「傳送」，百宏才會收到。網站提供內容預覽、複製備援與清除按鈕。

草稿只保存在該瀏覽器分頁的 sessionStorage，最多 2 小時；儲存被封鎖時會顯示備援提示。不把姓名、電話或預約訊息寫入網站分析事件或可被分析追蹤的外連 href。未設定收件端點前，不得把畫面改成「已收到預約」。

若要改為直接收件，先提供實際可用的端點、收件目的地及成功／失敗回應契約，再串接與驗證。Google 評論、實景照片、費用方式、班級人數需以實際資料補充。

正式站驗收可加 `?noga=1`，避免測試流量進入網站分析。驗收 LINE 流程應攔截外部開啟，不向官方帳號發送測試訊息。

## Analytics

GA4: `G-GHN2GDS2RQ`。主站唯一的 loader 在 `assets/site.js`（所有載入 `site.js` 的頁面共用，HTML 內不再內嵌 GA）；自然研究站由 `assets/science-events.js` 自行載入同一個 ID，兩者都會先檢查 `window.gtag` 是否已存在，避免重複插入。

Internal traffic exclusion: open any main-site page once with `?noga=1`. This persists `bhcs_noga=1` in localStorage, and that browser is excluded from then on. Browsers sending Do Not Track or Global Privacy Control are excluded automatically. No cookie banner or consent UI is added by the site.

Legacy tool pages under `tools/` that are not part of the science station set also load `assets/site.js` for privacy-aware GA page views only (no `science_*` events); `build_site.mjs` keeps their `site.js` cache version in sync.

Conversion events (`cta_trial`, `cta_line`, `cta_phone`, `cta_map`, `trial_form_start`, `trial_line_open`, `trial_copy`) carry only the fixed `page_group` and `cta_location` categories. Conversion events never include form field values or free text.

- `cta_line` records taps/clicks on direct LINE contact links (`line.me` or `lin.ee`); the appointment form continues to record `trial_line_open` separately. Neither proves a message was sent.
- `cta_phone` records activation of a `tel:` link, not whether a call connected. Neither event sends the destination phone number, full link, or prefilled appointment message as a custom parameter.
- To report by page or placement, create event-scoped custom dimensions for `page_group` and `cta_location` in the existing GA4 property if not already configured. The winter camp reports as `winter_camp`, with `hero` and `direct` for its two main contact areas. For inquiry goals, optionally mark `cta_line` and `cta_phone` as key events. Verify with GA4 Realtime or DebugView from an analytics-enabled test profile; `?noga=1` intentionally suppresses collection.

## 已完成自然實驗桌入口

比熱、溶解度與金屬置換實驗桌和舊版自由探究在自然總覽及資源頁依主題並列；新舊頁面互相連結。自然總覽為 63 項，資源頁共 257 個有效入口。舊版功能與紀錄不會轉移或刪除。移植來源、驗證範圍與限制見 `docs/science-desk-entry-integration.md`。
