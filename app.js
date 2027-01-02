'use strict';

const {
  LAW_META,
  MAX_BASIS_NOK,
  fromOre,
  isReviewDue,
  normalizeInput,
  calculateFeriepenger,
  buildCsvContent
} = globalThis.noFeriepengerCalc;

const el = id => document.getElementById(id);
const STORAGE_LANG_KEY = 'no-feriepenger.language';
const STORAGE_STATE_KEY = 'no-feriepenger.state.v1';
const STORAGE_STATE_V2_KEY = 'no-feriepenger.state.v2';
const STATE_SCHEMA_VERSION = 2;

const DEFAULT_STATE = Object.freeze({
  earningYear: '2026',
  basisNok: 600000,
  scheme: '12.0',
  age60Plus: false,
  includeJuneSettlement: true,
  customMonthly: false,
  monthlyNok: 50000,
  uncapped6G: false,
  sameYearPayout: false,
  activeTab: 'calc'
});

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastMsg = el('toastMsg');
const toastUndo = el('toastUndo');
let toastTimer = 0;
let pendingUndo = null;

function hideToast() {
  clearTimeout(toastTimer);
  pendingUndo = null;
  if (toastUndo) toastUndo.hidden = true;
  if (!toast) return;
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function showToast(message, options = {}) {
  if (!toast || !toastMsg) return;
  clearTimeout(toastTimer);
  toastMsg.textContent = String(message ?? '');
  pendingUndo = typeof options.onUndo === 'function' ? options.onUndo : null;
  if (toastUndo) {
    toastUndo.textContent = options.undoLabel || 'Undo';
    toastUndo.hidden = !pendingUndo;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, options.durationMs || (pendingUndo ? 4000 : 1800));
}

if (toastUndo) {
  toastUndo.addEventListener('click', () => {
    const fn = pendingUndo;
    hideToast();
    if (fn) fn();
  });
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(STORAGE_LANG_KEY)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function t() {
  return messages[currentLang()] || messages.en;
}

function normalizePersistedState(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const norm = normalizeInput(parsed);
  return {
    ...norm,
    activeTab: parsed.activeTab === 'breakdown' ? 'breakdown' : 'calc'
  };
}

function toV2Record(s) {
  return {
    schemaVersion: STATE_SCHEMA_VERSION,
    earningYear: s.earningYear,
    basisNok: s.basisNok,
    scheme: s.scheme,
    age60Plus: s.age60Plus,
    includeJuneSettlement: s.includeJuneSettlement,
    customMonthly: s.customMonthly,
    monthlyNok: s.monthlyNok,
    uncapped6G: s.uncapped6G,
    sameYearPayout: s.sameYearPayout,
    activeTab: s.activeTab
  };
}

function toV1Record(s) {
  return {
    earningYear: s.earningYear,
    basisNok: s.basisNok,
    scheme: s.scheme,
    age60Plus: s.age60Plus,
    includeJuneSettlement: s.includeJuneSettlement,
    customMonthly: s.customMonthly,
    monthlyNok: s.monthlyNok,
    uncapped6G: s.uncapped6G,
    sameYearPayout: s.sameYearPayout,
    activeTab: s.activeTab
  };
}

function isValidV2State(parsed) {
  return Boolean(
    parsed &&
    typeof parsed === 'object' &&
    !Array.isArray(parsed) &&
    parsed.schemaVersion === STATE_SCHEMA_VERSION &&
    typeof parsed.basisNok === 'number' &&
    Number.isFinite(parsed.basisNok) &&
    parsed.basisNok >= 0 &&
    parsed.basisNok <= MAX_BASIS_NOK
  );
}

function loadState() {
  // Non-destructive v1 -> v2 read/migration: preserves corrupt or future v2 blobs untouched.
  try {
    const rawV2 = localStorage.getItem(STORAGE_STATE_V2_KEY);
    if (rawV2 !== null) {
      const parsedV2 = JSON.parse(rawV2);
      if (isValidV2State(parsedV2)) {
        return normalizePersistedState(parsedV2) || { ...DEFAULT_STATE };
      }
      if (parsedV2 && typeof parsedV2.schemaVersion === 'number' && parsedV2.schemaVersion > STATE_SCHEMA_VERSION) {
        return { ...DEFAULT_STATE };
      }
      // Existing invalid v2 data is preserved without overwriting it from v1.
      return { ...DEFAULT_STATE };
    }
  } catch {
    return { ...DEFAULT_STATE };
  }

  try {
    const rawV1 = localStorage.getItem(STORAGE_STATE_KEY);
    if (!rawV1) return { ...DEFAULT_STATE };
    const parsedV1 = JSON.parse(rawV1);
    const migrated = normalizePersistedState(parsedV1);
    if (!migrated) return { ...DEFAULT_STATE };
    const serializedV2 = JSON.stringify(toV2Record(migrated));
    try {
      if (localStorage.getItem(STORAGE_STATE_V2_KEY) === null) {
        localStorage.setItem(STORAGE_STATE_V2_KEY, serializedV2);
      }
    } catch {}
    return migrated;
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function saveState(s) {
  const v1 = toV1Record(s);
  const v2 = toV2Record(s);
  // Keep v1 mirror in sync losslessly so rollback to v001 preserves all saved inputs & preferences.
  try {
    localStorage.setItem(STORAGE_STATE_V2_KEY, JSON.stringify(v2));
  } catch {}
  try {
    localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(v1));
  } catch {}
}

let state = loadState();

const invalidFields = new Set();
const pausedActions = new Set();
const DRAFT_OUTPUT_SELECTOR = '#heroCard,#panelBreakdown,#heroOutput';

function parseStrictNokField(field) {
  if (!field) return { ok: false, value: null };
  if (field.validity && field.validity.badInput) {
    return { ok: false, value: null };
  }
  const parsed = globalThis.CalculatorKit.parseStrictInputNumber(String(field.value ?? ''), {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: true,
    allowSpaceGrouping: true,
    signed: false,
    min: 0n,
    max: BigInt(MAX_BASIS_NOK) * 100n
  });
  if (parsed.status !== 'ok') {
    return { ok: false, value: null };
  }
  return { ok: true, value: fromOre(globalThis.CalculatorKit.toSafeIntegerOrThrow(parsed.value)) };
}

function syncDraftLock() {
  const hasInvalid = invalidFields.size > 0;
  const exportSelector = 'button:is([id*="copy" i],[id*="print" i],[id*="csv" i],[id*="export" i])';
  if (hasInvalid) {
    for (const action of document.querySelectorAll(exportSelector)) {
      if (!action.disabled) {
        action.disabled = true;
        pausedActions.add(action);
      }
    }
  } else {
    for (const action of pausedActions) action.disabled = false;
    pausedActions.clear();
  }
  for (const node of document.querySelectorAll(DRAFT_OUTPUT_SELECTOR)) {
    node.classList.toggle('pending-value', hasInvalid);
  }
}

function setFieldInvalid(field, alertId, message) {
  if (!field) return;
  invalidFields.add(field.id);
  let alert = el(alertId);
  if (!alert) {
    alert = document.createElement('small');
    alert.id = alertId;
    alert.className = 'draft-alert';
    alert.setAttribute('role', 'alert');
    const host = field.closest('.input-box') || field;
    host.insertAdjacentElement('afterend', alert);
  }
  alert.textContent = message;
  field.setAttribute('aria-errormessage', alertId);
  field.setAttribute('aria-invalid', 'true');
  syncDraftLock();
}

function clearFieldInvalid(field, alertId) {
  if (!field) return;
  invalidFields.delete(field.id);
  const alert = el(alertId);
  if (alert) alert.remove();
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-errormessage');
  syncDraftLock();
}

function refreshDraftMessages() {
  const dict = t();
  const basisAlert = el('draftAlert');
  if (basisAlert) basisAlert.textContent = dict.draftAlertBasis;
  const monthlyAlert = el('draftAlertMonthly');
  if (monthlyAlert) monthlyAlert.textContent = dict.draftAlertMonthly;
}

function formatOre(ore, showDecimals = false) {
  const nok = fromOre(ore);
  const loc = currentLang() === 'nb' ? 'nb-NO' : 'en-GB';
  const hasCents = Math.abs(ore) % 100 !== 0;
  const digits = showDecimals || hasCents ? 2 : 0;
  return new Intl.NumberFormat(loc, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(nok) + ' kr';
}

function formatSignedOre(ore) {
  if (ore === 0) return formatOre(0);
  const sign = ore > 0 ? '+' : '−';
  return sign + formatOre(Math.abs(ore));
}

function formatRate(rate) {
  const s = rate.toFixed(1);
  return currentLang() === 'nb' ? s.replaceAll('.', ',') : s;
}

function syncMobileTabs() {
  const isCalc = state.activeTab !== 'breakdown';
  el('tabCalc').setAttribute('aria-selected', String(isCalc));
  el('tabBreakdown').setAttribute('aria-selected', String(!isCalc));
  el('heroCard').classList.toggle('is-mobile-hidden', !isCalc);
  el('panelCalc').classList.toggle('is-inactive', !isCalc);
  el('panelBreakdown').classList.toggle('is-inactive', isCalc);
}

function syncInputs() {
  el('year2026Btn').setAttribute('aria-pressed', String(state.earningYear === '2026'));
  el('year2025Btn').setAttribute('aria-pressed', String(state.earningYear === '2025'));
  if (!invalidFields.has('basisInput') && document.activeElement !== el('basisInput')) {
    el('basisInput').value = String(state.basisNok);
  }
  for (const btn of document.querySelectorAll('.preset-btn')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.preset) === state.basisNok));
  }
  el('scheme10Btn').setAttribute('aria-pressed', String(state.scheme === '10.2'));
  el('scheme12Btn').setAttribute('aria-pressed', String(state.scheme === '12.0'));
  el('age60Btn').setAttribute('aria-pressed', String(state.age60Plus));
  el('juneToggleBtn').setAttribute('aria-pressed', String(state.includeJuneSettlement));
  el('monthlyWrap').hidden = !state.includeJuneSettlement;
  if (!invalidFields.has('monthlyInput') && document.activeElement !== el('monthlyInput')) {
    const val = state.customMonthly ? state.monthlyNok : Math.round((state.basisNok / 12) * 100) / 100;
    el('monthlyInput').value = String(val);
  }
  el('uncapped6GBtn').setAttribute('aria-pressed', String(state.uncapped6G));
  el('uncapped6GBtn').hidden = !state.age60Plus;
  el('sameYearBtn').setAttribute('aria-pressed', String(state.sameYearPayout));
  syncMobileTabs();
}

function getPayoutLabels(dict, cfg) {
  if (cfg.sameYearPayout) {
    return { hero: dict.heroLabelSameYear, bd: dict.bdJuneSameYear };
  }
  if (!cfg.includeJuneSettlement) {
    return { hero: dict.heroLabelEarned, bd: dict.bdTotalEarned };
  }
  if (cfg.age60Plus) {
    return { hero: dict.heroLabelJune, bd: dict.bdJunePayout };
  }
  return { hero: dict.heroLabelTrekkfri, bd: dict.bdJuneTrekkfri };
}

function renderResults() {
  const dict = t();
  const res = calculateFeriepenger(state);
  const sixGFormatted = formatOre(res.sixGOre);
  const payoutLabels = getPayoutLabels(dict, res.config);

  el('age60SubText').textContent = dict.age60Sub.replaceAll('{sixG}', sixGFormatted);

  const schemeText = res.config.scheme === '10.2' ? dict.pill10 : dict.pill12;
  el('schemePill').textContent = res.config.age60Plus
    ? schemeText + ' · ' + dict.pill60
    : schemeText;

  const taxPill = el('taxPill');
  taxPill.textContent = res.config.sameYearPayout ? dict.pillSameYear : dict.pillTrekkfri;
  taxPill.classList.toggle('pill-warn', res.config.sameYearPayout);
  taxPill.classList.toggle('pill-soft', !res.config.sameYearPayout);

  el('heroLabel').textContent = payoutLabels.hero;
  el('heroOutput').textContent = formatOre(res.juneGrossPayoutOre);
  el('heroSub').textContent = res.config.includeJuneSettlement
    ? dict.heroSubEarned
        .replaceAll('{earned}', formatOre(res.totalFeriepengerOre))
        .replaceAll('{adj}', formatSignedOre(res.salaryAdjustmentOre))
    : dict.heroSubOnly
        .replaceAll('{trekkfri}', formatOre(res.trekkfriOre))
        .replaceAll('{trekkpliktig}', formatOre(res.trekkpliktigOre));

  el('kpiEarnedVal').textContent = formatOre(res.totalFeriepengerOre);
  el('kpiTrekkfriVal').textContent = formatOre(res.trekkfriOre);
  el('kpiTaxableVal').textContent = formatOre(res.trekkpliktigOre);

  el('bdBaseLabel').textContent = dict.bdBase.replaceAll('{rate}', formatRate(res.baseRatePct));
  el('bdBaseVal').textContent = formatOre(res.baseFeriepengerOre);

  el('bdExtraRow').hidden = !res.config.age60Plus;
  el('bdExtraVal').textContent = formatOre(res.extra60Ore);

  el('bdTotalEarnedVal').textContent = formatOre(res.totalFeriepengerOre);

  const showJune = res.config.includeJuneSettlement;
  el('bdSalaryRow').hidden = !showJune;
  el('bdDeductRow').hidden = !showJune;
  el('bdAdjRow').hidden = !showJune;

  el('bdSalaryVal').textContent = formatOre(res.juneSalaryOre);
  el('bdDeductLabel').textContent = dict.bdDeduction.replaceAll('{days}', String(res.vacationDays));
  el('bdDeductVal').textContent = (res.holidayDeductionOre ? '−' : '') + formatOre(res.holidayDeductionOre);
  const adjSignStr = res.adjustmentDays >= 0 ? '+' + res.adjustmentDays : '−' + Math.abs(res.adjustmentDays);
  el('bdAdjLabel').textContent = dict.bdAdjustment.replaceAll('{adjDays}', adjSignStr);
  el('bdAdjVal').textContent = formatSignedOre(res.salaryAdjustmentOre);
  el('bdJunePayoutLabel').textContent = payoutLabels.bd;
  el('bdJunePayoutVal').textContent = formatOre(res.juneGrossPayoutOre);

  const capNote = el('sixGCappedNote');
  capNote.hidden = !res.extra60CappedBy6G;
  if (res.extra60CappedBy6G) {
    capNote.textContent = dict.sixGCappedNote
      .replaceAll('{excess}', formatOre(res.excessOver6GOre))
      .replaceAll('{sixG}', sixGFormatted)
      .replaceAll('{capAmt}', formatOre(res.extra60Ore))
      .replaceAll('{uncapAmt}', formatOre(res.extra60UncappedOre));
  }

  el('printMeta').textContent = `${res.gInfo.earningYear} → ${res.gInfo.payoutYear} · ${formatRate(res.totalRatePct)}% · ${LAW_META.region}`;

  const banner = el('lawReviewBanner');
  const overdue = isReviewDue(LAW_META);
  banner.hidden = !overdue;
  if (overdue) {
    el('lawReviewText').textContent = dict.reviewWarning.replaceAll('{date}', LAW_META.reviewDue);
  }
}

function translate() {
  const code = currentLang();
  const dict = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = dict.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', dict[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (dict[key] !== undefined) node.textContent = dict[key];
  }
  refreshDraftMessages();
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', dict.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'no-feriepenger', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderResults();
}

function updateState(patch) {
  state = { ...state, ...patch };
  const norm = normalizeInput(state);
  state = { ...norm, activeTab: state.activeTab };
  saveState(state);
  syncInputs();
  renderResults();
}

// Event bindings
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(STORAGE_LANG_KEY, choice);
    else localStorage.removeItem(STORAGE_LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

el('tabCalc').addEventListener('click', () => {
  state.activeTab = 'calc';
  saveState(state);
  syncMobileTabs();
});

el('tabBreakdown').addEventListener('click', () => {
  state.activeTab = 'breakdown';
  saveState(state);
  syncMobileTabs();
});

el('year2026Btn').addEventListener('click', () => updateState({ earningYear: '2026' }));
el('year2025Btn').addEventListener('click', () => updateState({ earningYear: '2025' }));

function handleBasisDraft() {
  const field = el('basisInput');
  const parsed = parseStrictNokField(field);
  if (!parsed.ok) {
    setFieldInvalid(field, 'draftAlert', t().draftAlertBasis);
    return;
  }
  clearFieldInvalid(field, 'draftAlert');
  state.basisNok = parsed.value;
  if (!state.customMonthly) {
    state.monthlyNok = Math.round((parsed.value / 12) * 100) / 100;
  }
  saveState(state);
  syncInputs();
  renderResults();
}

for (const type of ['input', 'change', 'blur']) {
  el('basisInput').addEventListener(type, handleBasisDraft);
}

for (const btn of document.querySelectorAll('.preset-btn')) {
  btn.addEventListener('click', () => {
    const preset = Number(btn.dataset.preset) || 600000;
    clearFieldInvalid(el('basisInput'), 'draftAlert');
    el('basisInput').value = String(preset);
    updateState({ basisNok: preset });
  });
}

el('scheme10Btn').addEventListener('click', () => updateState({ scheme: '10.2' }));
el('scheme12Btn').addEventListener('click', () => updateState({ scheme: '12.0' }));
el('age60Btn').addEventListener('click', () => updateState({ age60Plus: !state.age60Plus }));
el('juneToggleBtn').addEventListener('click', () => {
  const next = !state.includeJuneSettlement;
  if (!next) clearFieldInvalid(el('monthlyInput'), 'draftAlertMonthly');
  updateState({ includeJuneSettlement: next });
});

function handleMonthlyDraft() {
  const field = el('monthlyInput');
  const parsed = parseStrictNokField(field);
  if (!parsed.ok) {
    setFieldInvalid(field, 'draftAlertMonthly', t().draftAlertMonthly);
    return;
  }
  clearFieldInvalid(field, 'draftAlertMonthly');
  state.customMonthly = true;
  state.monthlyNok = parsed.value;
  saveState(state);
  renderResults();
}

for (const type of ['input', 'change', 'blur']) {
  el('monthlyInput').addEventListener(type, handleMonthlyDraft);
}

el('monthlyAutoBtn').addEventListener('click', () => {
  clearFieldInvalid(el('monthlyInput'), 'draftAlertMonthly');
  updateState({ customMonthly: false });
});

el('uncapped6GBtn').addEventListener('click', () => updateState({ uncapped6G: !state.uncapped6G }));
el('sameYearBtn').addEventListener('click', () => updateState({ sameYearPayout: !state.sameYearPayout }));

function buildSummaryText() {
  const dict = t();
  const res = calculateFeriepenger(state);
  const head = dict.summaryHeader
    .replaceAll('{year}', String(res.gInfo.earningYear))
    .replaceAll('{payout}', String(res.gInfo.payoutYear))
    .replaceAll('{rate}', formatRate(res.totalRatePct));
  const lines = [
    head,
    `${dict.basisLabel}: ${formatOre(res.basisOre)}`,
    `${dict.bdBase.replaceAll('{rate}', formatRate(res.baseRatePct))}: ${formatOre(res.baseFeriepengerOre)}`
  ];
  if (res.config.age60Plus) {
    lines.push(`${dict.bdExtra60}: ${formatOre(res.extra60Ore)}`);
  }
  lines.push(`${dict.bdTotalEarned}: ${formatOre(res.totalFeriepengerOre)}`);
  const payoutLabels = getPayoutLabels(dict, res.config);
  if (res.config.includeJuneSettlement) {
    lines.push(`${dict.bdJuneSalary}: ${formatOre(res.juneSalaryOre)}`);
    lines.push(`${dict.bdDeduction.replaceAll('{days}', String(res.vacationDays))}: ${res.holidayDeductionOre ? '−' : ''}${formatOre(res.holidayDeductionOre)}`);
    lines.push(`${payoutLabels.bd}: ${formatOre(res.juneGrossPayoutOre)}`);
  }
  lines.push(`${dict.kpiTrekkfri}: ${formatOre(res.trekkfriOre)} | ${dict.kpiTrekkpliktig}: ${formatOre(res.trekkpliktigOre)}`);
  return lines.join('\n');
}

async function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

el('copySummary').addEventListener('click', async () => {
  if (invalidFields.size > 0) return;
  const dict = t();
  const ok = await copyText(buildSummaryText());
  showToast(ok ? dict.copied : dict.copyFallback);
});

el('printBtn').addEventListener('click', () => {
  if (invalidFields.size > 0) return;
  showToast(t().printToast);
  if (typeof window.print === 'function') {
    try { window.print(); } catch {}
  }
});

el('exportCsv').addEventListener('click', () => {
  if (invalidFields.size > 0) return;
  const dict = t();
  const res = calculateFeriepenger(state);
  const rows = [
    [dict.csvMetric, dict.csvValue],
    [dict.yearLabel, `${res.gInfo.earningYear} -> Jun ${res.gInfo.payoutYear}`],
    [dict.basisLabel, fromOre(res.basisOre)],
    [dict.bdBase.replaceAll('{rate}', formatRate(res.baseRatePct)), fromOre(res.baseFeriepengerOre)],
    [dict.bdExtra60, fromOre(res.extra60Ore)],
    [dict.bdTotalEarned, fromOre(res.totalFeriepengerOre)],
    [dict.kpiTrekkfri, fromOre(res.trekkfriOre)],
    [dict.kpiTrekkpliktig, fromOre(res.trekkpliktigOre)],
    [dict.bdJuneSalary, fromOre(res.juneSalaryOre)],
    [dict.bdDeduction.replaceAll('{days}', String(res.vacationDays)), res.holidayDeductionOre === 0 ? 0 : -fromOre(res.holidayDeductionOre)],
    [getPayoutLabels(dict, res.config).bd, fromOre(res.juneGrossPayoutOre)]
  ];
  const csv = buildCsvContent(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', `no-feriepenger-${res.gInfo.earningYear}.csv`);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(dict.csvDone);
});

el('resetBtn').addEventListener('click', () => {
  const prev = { ...state };
  const dict = t();
  clearFieldInvalid(el('basisInput'), 'draftAlert');
  clearFieldInvalid(el('monthlyInput'), 'draftAlertMonthly');
  state = { ...DEFAULT_STATE, activeTab: state.activeTab };
  saveState(state);
  syncInputs();
  renderResults();
  showToast(dict.resetDone, {
    undoLabel: dict.undo,
    onUndo: () => {
      clearFieldInvalid(el('basisInput'), 'draftAlert');
      clearFieldInvalid(el('monthlyInput'), 'draftAlertMonthly');
      state = prev;
      saveState(state);
      syncInputs();
      renderResults();
      showToast(t().restored);
    }
  });
});

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const dict = t();
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const ok = await copyText(summary);
    showToast(ok ? dict.shareCopied : dict.shareFailed);
  };
}

syncInputs();
translate();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
