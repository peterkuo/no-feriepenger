'use strict';

// Norway Ferieloven (Lov om ferie) holiday pay & June salary deduction engine.
// All monetary calculations use integer øre (1 NOK = 100 øre) to guarantee zero rounding drift.
// Date comparisons use Date.UTC() to avoid daylight-saving-time (+/-1 day) errors.

const LAW_META = Object.freeze({
  region: 'NO',
  taxYear: '2025-2026',
  effectiveFrom: '2025-05-01',
  reviewDue: '2027-05-01',
  authority: 'Arbeidstilsynet / Skatteetaten / NAV',
  officialUrl: 'https://www.arbeidstilsynet.no/arbeidsforhold/ferie/feriepenger/'
});

const G_RATES = Object.freeze({
  '2025': Object.freeze({
    earningYear: 2025,
    payoutYear: 2026,
    gNok: 130160,
    sixGNok: 780960,
    effectiveDate: '2025-05-01'
  }),
  '2026': Object.freeze({
    earningYear: 2026,
    payoutYear: 2027,
    gNok: 136549,
    sixGNok: 819294,
    effectiveDate: '2026-05-01'
  })
});

const MAX_BASIS_NOK = 100_000_000;
const VIRKEDAGER_PER_MONTH = 26;

function clampNok(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_BASIS_NOK, Math.max(0, Math.round(n * 100) / 100));
}

function toOre(nok, fallbackNok = 0) {
  const clean = clampNok(nok, fallbackNok);
  return Math.round(clean * 100);
}

function fromOre(ore) {
  return Math.round(Number(ore) || 0) / 100;
}

function parseIsoUtc(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isReviewDue(meta = LAW_META, now = new Date()) {
  const dueUtc = parseIsoUtc(meta?.reviewDue);
  if (dueUtc === null) return false;
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return todayUtc > dueUtc;
}

function getHolidayDatesUtc(earningYear) {
  const yr = earningYear === '2025' ? 2025 : 2026;
  const payoutYear = yr + 1;
  return {
    earningStartUtc: Date.UTC(yr, 0, 1),
    earningEndUtc: Date.UTC(yr, 11, 31),
    junePayoutUtc: Date.UTC(payoutYear, 5, 1),
    mainHolidayStartUtc: Date.UTC(payoutYear, 5, 1),
    mainHolidayEndUtc: Date.UTC(payoutYear, 8, 30),
    mainHolidayDays: Math.round((Date.UTC(payoutYear, 8, 30) - Date.UTC(payoutYear, 5, 1)) / 86400000) + 1
  };
}

function normalizeInput(input = {}) {
  const earningYear = input.earningYear === '2025' ? '2025' : '2026';
  const basisNok = clampNok(input.basisNok, 600000);
  const scheme = input.scheme === '10.2' ? '10.2' : '12.0';
  const age60Plus = Boolean(input.age60Plus);
  const includeJuneSettlement = input.includeJuneSettlement === undefined ? true : Boolean(input.includeJuneSettlement);
  const customMonthly = Boolean(input.customMonthly);
  const monthlyNok = customMonthly
    ? clampNok(input.monthlyNok, Math.round((basisNok / 12) * 100) / 100)
    : Math.round((basisNok / 12) * 100) / 100;
  const uncapped6G = Boolean(input.uncapped6G);
  const sameYearPayout = Boolean(input.sameYearPayout);
  return {
    earningYear,
    basisNok,
    scheme,
    age60Plus,
    includeJuneSettlement,
    customMonthly,
    monthlyNok,
    uncapped6G,
    sameYearPayout
  };
}

function calculateFeriepenger(rawInput = {}) {
  const cfg = normalizeInput(rawInput);
  const gInfo = G_RATES[cfg.earningYear];
  const basisOre = toOre(cfg.basisNok, 0);
  const baseRateBp = cfg.scheme === '10.2' ? 1020 : 1200;
  const extraRateBp = cfg.age60Plus ? 230 : 0;
  const totalRatePct = (baseRateBp + extraRateBp) / 100;

  const baseFeriepengerOre = Math.round((basisOre * baseRateBp) / 10000);
  const sixGOre = gInfo.sixGNok * 100;
  const extra60EligibleOre = cfg.age60Plus
    ? (cfg.uncapped6G ? basisOre : Math.min(basisOre, sixGOre))
    : 0;
  const extra60Ore = cfg.age60Plus
    ? Math.round((extra60EligibleOre * 230) / 10000)
    : 0;
  const extra60UncappedOre = cfg.age60Plus
    ? Math.round((basisOre * 230) / 10000)
    : 0;
  const extra60CappedBy6G = cfg.age60Plus && !cfg.uncapped6G && basisOre > sixGOre;
  const excessOver6GOre = extra60CappedBy6G ? basisOre - sixGOre : 0;

  const totalFeriepengerOre = baseFeriepengerOre + extra60Ore;
  const trekkfriOre = cfg.sameYearPayout ? 0 : baseFeriepengerOre;
  const trekkpliktigOre = totalFeriepengerOre - trekkfriOre;

  const monthlyOre = cfg.customMonthly
    ? toOre(cfg.monthlyNok, 0)
    : Math.round(basisOre / 12);
  const vacationDays = cfg.scheme === '10.2' ? 25 : 30;
  const juneSalaryOre = cfg.includeJuneSettlement ? monthlyOre : 0;
  const holidayDeductionOre = cfg.includeJuneSettlement
    ? Math.round((monthlyOre * vacationDays) / VIRKEDAGER_PER_MONTH)
    : 0;
  const salaryAdjustmentOre = juneSalaryOre - holidayDeductionOre;
  const juneGrossPayoutOre = totalFeriepengerOre + salaryAdjustmentOre;

  return {
    config: cfg,
    gInfo,
    basisOre,
    baseRatePct: baseRateBp / 100,
    extraRatePct: extraRateBp / 100,
    totalRatePct,
    baseFeriepengerOre,
    sixGOre,
    extra60EligibleOre,
    extra60Ore,
    extra60UncappedOre,
    extra60CappedBy6G,
    excessOver6GOre,
    totalFeriepengerOre,
    trekkfriOre,
    trekkpliktigOre,
    vacationDays,
    adjustmentDays: VIRKEDAGER_PER_MONTH - vacationDays,
    monthlyOre,
    juneSalaryOre,
    holidayDeductionOre,
    salaryAdjustmentOre,
    juneGrossPayoutOre,
    dates: getHolidayDatesUtc(cfg.earningYear)
  };
}

function escapeCsvCell(value) {
  const s = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  if (/[",\n\r]/.test(neutralized)) {
    return '"' + neutralized.replaceAll('"', '""') + '"';
  }
  return neutralized;
}

function buildCsvContent(rows) {
  const lines = rows.map(row => row.map(escapeCsvCell).join(','));
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    G_RATES,
    MAX_BASIS_NOK,
    VIRKEDAGER_PER_MONTH,
    clampNok,
    toOre,
    fromOre,
    parseIsoUtc,
    isReviewDue,
    getHolidayDatesUtc,
    normalizeInput,
    calculateFeriepenger,
    escapeCsvCell,
    buildCsvContent
  };
}
