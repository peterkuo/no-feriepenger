# no-feriepenger 專案規則

此為獨立的 GitHub Pages Web App，屬 **(A) 類硬法規／硬格式地區限定 App**（挪威 Norway，ISO 3166-1 alpha-2：`data-region="NO"`）。先讀全域指示指定的共用庫與 `../webapp-kit/NEW-APP-PLAYBOOK.md`、`../webapp-kit/languages.md`、`../webapp-kit/docs/KNOWLEDGE-CALC-FINANCE.md`。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先，溝通與交接使用繁體中文（台灣）。

## 本專案特有規範與技術底線

1. **地區與法規常數（R130）**：
   - `calc.js` 導出標準 `LAW_META`（`region: 'NO'`, `taxYear: '2025-2026'`, `effectiveFrom: '2025-05-01'`, `reviewDue: '2027-05-01'`, `authority: 'Arbeidstilsynet / Skatteetaten / NAV'`）。
   - `index.html` 標註 `data-region="NO"`；若當前系統 UTC 日期超過 `LAW_META.reviewDue`，顯示低調黃色警示條 `#lawReviewBanner` 但保持開放試算。
   - 結果區底部（`#disclaimerShort`）與「？」彈窗內均備齊免責三要素。
2. **核心計算精準度（R132）**：
   - 金額一律以整數 øre（`1 NOK = 100 øre`）運算，確保 `baseFeriepengerOre + extra60Ore === totalFeriepengerOre`、`trekkfriOre + trekkpliktigOre === totalFeriepengerOre` 與 `juneSalaryOre - holidayDeductionOre === salaryAdjustmentOre` 零尾差守恆。
   - 日期基準與過期比對採用 `Date.UTC()` 免疫 DST ±1 天誤差。
3. **語系與雙導流（R127 / R110 / R053）**：
   - Beta 期 UI 提供 `[nb, en]` 雙語（其餘首選語系自動回退 `en`）；`#language` 收折進「？」彈窗頂端，嚴禁置於 `<header>`，維持手機頂列 ≤ 56px。
   - `#moreApps`（`https://peterkuo.github.io/webApps/`）只放「？」彈窗底部；本 App 含個人薪資資訊，依 R053 將 `#share` 收於「？」彈窗頂端。
   - 摘 `Beta` 轉正前須補齊全 18 語系 UI 與 5 角色 `PERSONA-QA`。
4. **交付與發布（R162 / R181）**：
   - 新 App 首發完成驗收與本機 `git commit` 後，統一交由「**GH 發布員**」單線建倉、推送、啟用 Pages 與投遞 `directory-queue`。
   - 每次修改後依序跑通：`node tools/prepare-preview.mjs` → `node --test tools/verify.mjs` → `node ../webapp-kit/tools/stability-lint.mjs . --strict` → `node ../webapp-kit/tools/stability-smoke.mjs .`。
