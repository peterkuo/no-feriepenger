# no-feriepenger Parity Matrix（A 軌 `calculator-kit` 同位取代）

> 基準對照：① 線上版 `origin/main`（`v001`、`d5d73db`）② 本機工作樹（含 `ec03c43` `docs/LAW-SPEC.md` 與未提交之 `v002` `NO-FERIEPENGER-P2-001` 候選修繕）③ `calculator-kit` 同位取代候選版（`v002`）。

| # | 功能 / 賣點 / 法規項目 | 狀態 | 承接與驗證說明 |
|---|---|---|---|
| 1 | 地區與法規常數 `LAW_META`（`region: 'NO'`, `taxYear: '2025-2026'`, `effectiveFrom: '2025-05-01'`, `reviewDue: '2027-05-01'`） | `preserved` | `descriptor.json` 宣告同源 `LAW_META`，由 `calc.js` 轉導出；`#lawReviewBanner` 逾 `reviewDue` 仍顯示低調黃條並保持開放試算。 |
| 2 | 賺取年度切換 `2026 → Jun 2027`（`1G=136,549` / `6G=819,294`）與 `2025 → Jun 2026`（`1G=130,160` / `6G=780,960`） | `preserved` | 拆為 `no-ferieloven-2025` / `no-ferieloven-2026` 半開區間 `ruleSets` 並於 DAG 依 `earningYear` 切換 `6G`，與 `docs/LAW-SPEC.md` 一致。 |
| 3 | 假期薪資基數輸入 `#basisInput` 與 4 個快捷預設（`450k` / `600k` / `750k` / `900k`） | `preserved` | `basisNok` 轉為 `calculator-kit` `money`（2 位小數 = 整數 øre）解析；上限 `100,000,000.00 NOK`。 |
| 4 | 方案切換 `10.2%`（4 週+1 天 = 25 *virkedager*）vs `12.0%`（5 週協約 = 30 *virkedager*） | `preserved` | DAG 以精確 BigInt 計算，零浮點誤差，`HALF_UP` 與舊版非負 `Math.round` 等價。 |
| 5 | 60 歲以上 `+2.3%`（總計 `12.5%` / `14.3%`）與法定 `6G` 上限 + 無上限協約例外開關 `#uncapped6GBtn` | `preserved` | 保留 `extra60EligibleOre`、`extra60Ore`、`extra60UncappedOre`、`extra60CappedBy6G`、`excessOver6GOre` 與 `#sixGCappedNote`。 |
| 6 | 六月固定薪資結算（25/26 vs 30/26 扣薪）、自訂月薪 `#monthlyInput` + `Auto 1/12` | `preserved` | 保留 `includeJuneSettlement`、`customMonthly`、`monthlyNok` 與 `#monthlyAutoBtn`，嚴格維持 `juneSalaryOre - holidayDeductionOre === salaryAdjustmentOre` 零尾差守恆。 |
| 7 | 同年度離職結算 *sluttoppgjør* 開關 `#sameYearBtn`（全額 *trekkpliktig*） | `preserved` | `trekkfriOre + trekkpliktigOre === totalFeriepengerOre` 守恆；未勾選時 `+2.3%` 單獨歸入 *trekkpliktig*。 |
| 8 | `NO-FERIEPENGER-P2-001` 負數／無效草稿攔截與零元無負號修正 | `improved` | 保留 `holidayDeductionOre === 0` 不加負號、`#draftAlert`、禁用 Copy/Print/CSV 與 `.pending-value` 隱藏過期讀數；升級為使用 `CalculatorKit.parseStrictInputNumber` 嚴格解析、支援 `field.validity.badInput`、`nb`/`en` 雙語警示並同步保護自訂 `#monthlyInput`。 |
| 9 | 複製摘要 `#copySummary`、潔淨 A4 列印 `#printBtn`（`@media print` `[hidden]`）、UTF-8 BOM CSV 匯出（公式注入跳脫） | `preserved` | `calc.js` 保留 `escapeCsvCell` / `buildCsvContent` 相容介面，亦可對接 `CalculatorKit.formatCsvCell`。 |
| 10 | 重設與 Toast Undo `#resetBtn`、`popover="manual"` Toast | `preserved` | 維持 4 秒 Undo 與 `44×44px` 觸控熱區（`#toastUndo` 補至 `min-height: 44px`）。 |
| 11 | 雙語 `[nb, en]` 與非支援語系回退 `en`、`#language` 收進「？」頂端（R127）、`#share` 收進「？」頂端（R053）、`#moreApps` 只在「？」底部（R110） | `preserved` | 零改動 `<header>` 高度與雙導流位置。 |
| 12 | 狀態儲存鍵無損延續與回退相容（`no-feriepenger.state.v1` ↔ `no-feriepenger.state.v2`） | `improved` | 保留既有 `no-feriepenger.state.v1` 與 `no-feriepenger.language`；首次載入採非破壞性遷移至 `v2` 並同步無損投影回 `v1`，通過升版→修改→回退→舊版修改→再升版雙向演練。 |
| 13 | 單檔離線 `offline.html`、Service Worker 雙快取隔離、歷史封存 `history.mjs` 儲存隔離 | `preserved` | `sw.js` 納管 `./calc-kit.js` 與 `./calc-descriptor.js`；`offline.mjs` 自動內聯並通過 CSP／離線白名單／`fixedHTML` 驗證。 |
| 14 | 單一引擎真相（`calc-kit.js` + `calc-descriptor.js` → 薄層 `calc.js`）與 `verify-calc-app` / R230 / 三方對拍 / 突變測試 | `improved` | 所有計算改由 `CalculatorKit.createCalculatorEngine(CalculatorDescriptor)` 驅動，保留原 `calc.js` 公開函式相容簽章，新增 `evaluate()` 嚴格介面。 |
| 15 | 桌機雙欄一屏 `1280×800` 與手機雙分頁 `390×844` 挪威雲杉綠視覺風格 | `preserved` | 完整保留既有 `94/100` 視覺介面與無外連字體設定。 |
