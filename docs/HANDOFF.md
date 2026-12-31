# no-feriepenger 接手紀錄

## 專案定位與地區標記
- **產品名稱**：NO Feriepenger Calculator（中文：挪威 10.2%/12% 假期薪資）
- **Slug / Repo**：`no-feriepenger` / `peterkuo/no-feriepenger`（**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`NO`**（`data-region="NO"`）。
- **語系政策**：Beta 期產品內文 UI 提供雙語 `nb`（Norsk bokmål）+ `en`（其餘首選語系回退 `en`），`#language` 依 R127 收折進「？」彈窗頂端，手機頂列維持 `44px`（≤ 56px）；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並註明挪威地區（摘 `Beta` 轉正前須補齊全 18 語系 UI 與 5 角色 `PERSONA-QA`）。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字低調顯示 `v001 · Beta by TaiOne`）。

## 核心功能與法規常數（`calc.js` / `LAW_META`）
- **`LAW_META`**：`region: 'NO'`, `taxYear: '2025-2026'`, `effectiveFrom: '2025-05-01'`, `reviewDue: '2027-05-01'`, `authority: 'Arbeidstilsynet / Skatteetaten / NAV'`，超過 `reviewDue` 自動顯示低調黃色警示條 `#lawReviewBanner` 且保持開放試算。
- **整數 øre 運算與 `Date.UTC()`**：支援 `2026 → Jun 2027`（`1G = 136,549 NOK`, `6G = 819,294 NOK`）與 `2025 → Jun 2026`（`1G = 130,160 NOK`, `6G = 780,960 NOK`）；比較 `10.2%`（4 週 + 1 天 = 25 virkedager，`+1/26` 六月餘額）與 `12.0%`（5 週集體協約 = 30 virkedager，`−4/26` 六月額外扣薪）、60 歲以上 `+2.3%`（法定 6G 上限，可切換無上限例外）、同年度離職結算 *sluttoppgjør*（全額 *trekkpliktig*）。
- **雙導流與匯出**：
  - `#moreApps` 置於「？」彈窗底部（R110）；`#share` 置於「？」彈窗頂端（R053 個人薪資隱私工具）。
  - 支援複製摘要、潔淨 A4 列印（`@media print` 含 `[hidden]` 覆寫）、UTF-8 BOM + 公式注入跳脫 CSV 匯出、重設配 `popover="manual"` Toast Undo。

## 獨立唯讀「評審團 2.1」實機驗收結果
- **第 1 輪**：`88 / 100`（發現 1 項 P1 `@media print` 漏 `[hidden]` 規則，2 項 P2 手機首屏 `#heroCard` 高度與動態標籤文案）。
- **第 2 輪複驗（修繕後最終結果）**：**`94 / 100`（放行，0 P0 / 0 P1）**，所有底線燈號全數 Pass（R105 / R110 / R099 / R053 / R127 / R130 / R132 / R170 / R203）。
  - 實測視口指標：`1280×800` `shRatio = 1.0`、`headerH = 44px`；`390×844` Tab 1 `shRatio = 1.07`、`headerH = 44px`；Tab 2 `shRatio = 1.0`；0 水平溢位。

## 硬防線驗收指令與結果
- `node tools/icons.mjs`：PASS（產出 180 / 192 / 512 挪威雲杉綠 `%` 日曆 PNG 圖示）
- `node tools/prepare-preview.mjs`：PASS（`v001`，建置 `offline.html`）
- `node --test tools/verify.mjs`：**20 / 20 PASS**（含 `LAW_META`、整數 øre 與 6G/25-26/30-26 邊界、`nb`/`en` 語系回退、R127 檢查、18 語 `directory-names.json`、A4 `[hidden]` 列印檢查、離線白名單與 SW 一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs . --strict`：**PASS（0 error, 0 warn）**
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs no-feriepenger`：**PASS（8 / 8 gates）**

## 公開清單 18 語一句話自然簡介草稿（R040，供 GH 發布員投遞 `directory-queue`）
- `en`: Calculate Norway Ferieloven 10.2%/12% holiday pay, age 60+ +2.3% (6G cap), and June trekkfri salary adjustment offline (Norway only).
- `zh-TW`: 離線試算挪威 Ferieloven 10.2%/12% 假期薪資、60歲以上 +2.3%（6G 上限）與六月免預扣發放及扣薪調整（僅適用挪威）。
- `zh-CN`: 离线试算挪威 Ferieloven 10.2%/12% 假期薪资、60岁以上 +2.3%（6G 上限）与六月免预扣发放及扣薪调整（仅适用挪威）。
- `ja`: ノルウェー休暇法（10.2%／12%、60歳以上+2.3%・6G上限）と6月控除精算をオフラインで試算（ノルウェー専用）。
- `ko`: 노르웨이 휴가법(10.2%/12%, 60세+ 2.3% 6G 상한)과 6월 비과세 지급·급여 공제를 오프라인으로 계산합니다(노르웨이 전용).
- `es`: Calcula sin conexión las vacaciones Ferieloven en Noruega (10,2%/12%, +2,3% ≥60 años con tope 6G) y el ajuste salarial de junio.
- `pt`: Calcule offline o Feriepenger da Noruega (10,2%/12%, +2,3% para ≥60 anos com teto 6G) e o ajuste salarial de junho (apenas Noruega).
- `fr`: Calculez hors ligne les congés norvégiens Ferieloven (10,2%/12%, +2,3% dès 60 ans plafonné à 6G) et la retenue de juin (Norvège).
- `de`: Berechnen Sie norwegisches Feriepenger (10,2%/12%, +2,3% ab 60 mit 6G-Deckel) und den Juni-Gehaltsabzug offline (nur Norwegen).
- `it`: Calcola offline le ferie norvegesi Ferieloven (10,2%/12%, +2,3% over 60 con tetto 6G) e la trattenuta di giugno (solo Norvegia).
- `ru`: Офлайн-расчёт норвежских отпускных Ferieloven (10,2%/12%, +2,3% от 60 лет с лимитом 6G) и июньского удержания (Норвегия).
- `tr`: Norveç Ferieloven tatil ücretini (%10,2/%12, 60+ yaş +%2,3 6G sınırı) ve haziran maaş kesintisini çevrimdışı hesaplayın (yalnızca Norveç).
- `ar`: احسب بدل الإجازة النرويجي Ferieloven (%10.2/%12 و+%2.3 لسن 60+ بحد 6G) وتسوية راتب يونيو دون إنترنت (للنرويج فقط).
- `hi`: नॉर्वे Ferieloven अवकाश वेतन (10.2%/12%, 60+ आयु +2.3% 6G सीमा) और जून वेतन कटौती की ऑफलाइन गणना करें (केवल नॉर्वे)।
- `bn`: নরওয়ে Ferieloven ছুটির বেতন (10.2%/12%, ৬০+ +2.3% 6G সীমা) ও জুনের বেতন সমন্বয় অফলাইনে হিসাব করুন (শুধু নরওয়ে)।
- `id`: Hitung uang cuti Norwegia Ferieloven (10,2%/12%, +2,3% usia 60+ batas 6G) dan penyesuaian gaji Juni secara offline (khusus Norwegia).
- `vi`: Tính tiền nghỉ phép Na Uy Ferieloven (10,2%/12%, +2,3% từ 60 tuổi trần 6G) và khấu trừ lương tháng 6 ngoại tuyến (chỉ Na Uy).
- `th`: คำนวณค่าพักร้อนนอร์เวย์ Ferieloven (10.2%/12%, อายุ 60+ +2.3% เพดาน 6G) และรายการหักเงินเดือนมิถุนายนแบบออฟไลน์ (เฉพาะนอร์เวย์)

## GitHub 儲存庫、Pages 與發布狀態
- **本機 Git**：已完成 `main` 分支乾淨提交（`v001 · Beta`）。
- **待辦（GH 單線解耦）**：**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（標註 `data-region="NO"`、`Beta` 標籤）。
- **Local 清單**：已透過 `catalog.mjs --add no-feriepenger "NO Feriepenger Calculator"` 登記。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T15:23:50.471Z
- **GitHub 儲存庫**：https://github.com/peterkuo/no-feriepenger（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/no-feriepenger/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs no-feriepenger --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002 本機候選增量

phase6 wave5 NO-FERIEPENGER-P2-001 負基數留在欄內但改算零 local_candidate（已併入下方 A 軌 `calculator-kit` v002 同位取代並升級為 `CalculatorKit.parseStrictInputNumber` 嚴格解析與雙語警示）。

## A 軌 `calculator-kit` 同位取代紀錄（`v002 · Beta`）

- **完成日期**：2027-01-01（`batch-17-no-feriepenger`）
- **版號**：`v002 · Beta`（依 `origin/main` `v001` 正常進版；`LAW_META.reviewDue` 維持 `2027-05-01` 不自動順延）
- **法規與 R0 雙核**：`check-law-spec.mjs no-feriepenger --require-r0-verified` **PASS**（`R0-VERIFIED`，2 官方來源，5 手算點檢，2 筆雙核紀錄）。
- **單一引擎架構**：
  - 新增 `tools/calculator-kit/descriptor.json`（含 `no-ferieloven-2025` / `no-ferieloven-2026` 半開區間 `ruleSets`）、`tools/oracles/index.json`（11 組獨立 Oracle 含 `LAW-SPEC.md` 全部 5 筆點檢）、`docs/PARITY-MATRIX.md`（15 項全數 `preserved` / `improved`，零功能閹割）。
  - 由 `regional-calc.mjs --upgrade no-feriepenger` 編譯產出 `calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/calculator-kit.lock.json`、`tools/calculator-kit/runtime/*.mjs`、`tools/batch-profile.json`、`tools/batch-probes.mjs`。
  - `calc.js` 改為薄層 UMD 轉接器（單一引擎由 `CalculatorKit.createCalculatorEngine(CalculatorDescriptor)` 驅動），保留既有公開簽章並新增嚴格 `evaluate()`；`app.js` 解構 `noFeriepengerCalc`、納管 `NO-FERIEPENGER-P2-001`（零元扣薪無負號＋`#basisInput` / `#monthlyInput` 無效草稿攔截與 `.pending-value`＋雙語 `#draftAlert`），並以 `no-feriepenger.state.v1` ↔ `v2` 非破壞性遷移與無損投影保障可回退性。
  - `sw.js` 納管 `./calc-kit.js` 與 `./calc-descriptor.js`；`offline.html` 重建一致並通過 `file://` 與 `history.mjs` `fixedHTML` 驗證；`#toastUndo` 補至 `min-height: 44px`。
- **全套驗收結果**：
  - 三方對拍（舊版 `HEAD:calc.js` × 新 `calculator-kit` 引擎 × 11 組獨立 Oracle）：**2,500 / 2,500 matched**、**11 / 11 Oracle verified**、**10,000 / 10,000 invariants passed**（0 regression / 0 bothWrong / 0 unresolved）。
  - 突變測試：M01–M13 全攔截；M14 對應 `boundary` 探針移除亦成功攔截（`Missing required R230 probe coverage in oracles.r230Probes for: boundary`）。
  - `node --test tools/verify.mjs`：**22 / 22 PASS**（含 1,200 組性質不變量、雙向遷移／回退演練、雙軌 CSV 安全、P2-001 回歸）。
  - `node tools/verify-calc-app.mjs no-feriepenger --require-law-spec --smoke`：**PASS**（11 Oracle、5 R230 checks、`stability-lint --strict` **0 error / 0 warn**、`stability-smoke` **8 / 8 gates**）。
  - 雙端 Chrome CDP 實機截圖與自評（評審團 2.1）：**94 / 100（0 P0 / 0 P1，含 R203 最短路徑）**；`1280×800` `shRatio = 1.0`、`headerH = 44px`；`390×844` Tab 1 `shRatio = 1.07`、`headerH = 44px`、Tab 2 `shRatio = 1.0`；0 console/runtime errors、`offline.html` `file://` 正常。
- **跨專案提案**：已以 `audit.mjs submit` 投遞 **`R320`**（id `3481`），回報 `calculator-kit/runtime/engine.mjs` `logic.if` `originField` 誤將通過條件欄位（`customMonthly`）覆寫失敗分支欄位（`monthlyNok`）之共用母版問題（本案已於 `descriptor.json` 標註 `"errorField": "monthlyNok"` 安全避開）。
