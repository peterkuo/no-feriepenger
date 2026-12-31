/* Single-engine adapter for Norway Ferieloven (Lov om ferie) holiday pay calculator.
 * Source of truth: tools/calculator-kit/descriptor.json -> calc-descriptor.js + calc-kit.js.
 * All arithmetic runs on exact BigInt integer øre (1 NOK = 100 øre) via CalculatorKit.
 * Date comparisons use Date.UTC() to avoid daylight-saving-time (+/-1 day) errors.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.noFeriepengerCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, root => {
  'use strict';

  const CK = (typeof module === 'object' && module.exports)
    ? require('./calc-kit.js')
    : root.CalculatorKit;
  const DESC = (typeof module === 'object' && module.exports)
    ? require('./calc-descriptor.js')
    : root.CalculatorDescriptor;

  if (!CK || !DESC) {
    throw new Error('no-feriepenger: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
  }

  const engine = CK.createCalculatorEngine(DESC);

  const LAW_META = Object.freeze({
    region: DESC.LAW_META.region,
    taxYear: DESC.LAW_META.taxYear,
    effectiveFrom: DESC.LAW_META.effectiveFrom,
    effectiveTo: DESC.LAW_META.effectiveTo,
    reviewDue: DESC.LAW_META.reviewDue,
    authority: DESC.LAW_META.authority,
    officialUrl: DESC.LAW_META.officialUrl,
    currency: DESC.format.currency,
    timeZone: DESC.LAW_META.timeZone
  });

  const G_RATES = Object.freeze({
    '2025': Object.freeze({
      earningYear: 2025,
      payoutYear: 2026,
      gNok: Number(DESC.params.noFerieloven2025.g2025Nok),
      sixGNok: Number(DESC.params.noFerieloven2025.sixG2025Nok),
      effectiveDate: '2025-05-01'
    }),
    '2026': Object.freeze({
      earningYear: 2026,
      payoutYear: 2027,
      gNok: Number(DESC.params.noFerieloven2026.g2026Nok),
      sixGNok: Number(DESC.params.noFerieloven2026.sixG2026Nok),
      effectiveDate: '2026-05-01'
    })
  });

  const MAX_BASIS_NOK = 100_000_000;
  const VIRKEDAGER_PER_MONTH = Number(DESC.params.noFerieloven2026.virkedagerPerMonth);

  const STORAGE_KEYS = Object.freeze({
    lang: 'no-feriepenger.language',
    stateV1: 'no-feriepenger.state.v1',
    stateV2: 'no-feriepenger.state.v2'
  });

  const DEFAULTS = Object.freeze({
    earningYear: '2026',
    basisNok: 600000,
    scheme: '12.0',
    age60Plus: false,
    includeJuneSettlement: true,
    customMonthly: false,
    monthlyNok: 50000,
    uncapped6G: false,
    sameYearPayout: false
  });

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

  function formatOreDecimalInput(ore) {
    return CK.formatMinorToDecimalString(BigInt(Math.round(Number(ore) || 0)), 2, '.');
  }

  function parseIsoUtc(dateStr) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const ms = Date.UTC(y, mo - 1, d);
    const check = new Date(ms);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
      return null;
    }
    return ms;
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

  function evalDateForYear(earningYear) {
    return earningYear === '2025' ? '2025-06-01' : '2026-06-01';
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

  function toNum(v) {
    if (typeof v === 'bigint') return CK.toSafeIntegerOrThrow(v);
    return v;
  }

  function evaluate(rawInput, options = {}) {
    if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
      return { ok: false, reason: 'invalid-input', errorField: null };
    }
    const earningYear = rawInput.earningYear === '2025' ? '2025' : '2026';
    const evalDate = options.evaluationDate !== undefined ? options.evaluationDate : evalDateForYear(earningYear);
    const res = engine.evaluate(rawInput, { evaluationDate: evalDate });
    if (!res || !res.actionsAllowed) {
      return {
        ok: false,
        reason: res?.reason || 'validation-error',
        errorField: res?.errorField || null
      };
    }
    const out = {
      ok: true,
      ruleSetId: res.snapshot.ruleSetId,
      evaluationDate: res.snapshot.evaluationDate
    };
    for (const [k, v] of Object.entries(res.snapshot.outputs)) {
      out[k] = toNum(v);
    }
    return out;
  }

  function calculateFeriepenger(rawInput = {}) {
    const cfg = normalizeInput(rawInput);
    const gInfo = G_RATES[cfg.earningYear];
    const evalRes = engine.evaluate({
      earningYear: cfg.earningYear,
      basisNok: formatOreDecimalInput(toOre(cfg.basisNok, 0)),
      scheme: cfg.scheme,
      age60Plus: cfg.age60Plus,
      includeJuneSettlement: cfg.includeJuneSettlement,
      customMonthly: cfg.customMonthly,
      monthlyNok: formatOreDecimalInput(toOre(cfg.monthlyNok, 0)),
      uncapped6G: cfg.uncapped6G,
      sameYearPayout: cfg.sameYearPayout
    }, { evaluationDate: evalDateForYear(cfg.earningYear) });

    if (!evalRes.actionsAllowed) {
      throw new Error(`no-feriepenger engine rejected normalized input: ${evalRes.reason} (${evalRes.errorField})`);
    }
    const o = evalRes.snapshot.outputs;
    const baseRateBp = CK.toSafeIntegerOrThrow(o.baseRateBp);
    const extraRateBp = CK.toSafeIntegerOrThrow(o.extraRateBp);
    const totalRateBp = CK.toSafeIntegerOrThrow(o.totalRateBp);

    return {
      config: cfg,
      gInfo,
      basisOre: CK.toSafeIntegerOrThrow(o.basisOre),
      baseRatePct: baseRateBp / 100,
      extraRatePct: extraRateBp / 100,
      totalRatePct: totalRateBp / 100,
      baseFeriepengerOre: CK.toSafeIntegerOrThrow(o.baseFeriepengerOre),
      sixGOre: CK.toSafeIntegerOrThrow(o.sixGOre),
      extra60EligibleOre: CK.toSafeIntegerOrThrow(o.extra60EligibleOre),
      extra60Ore: CK.toSafeIntegerOrThrow(o.extra60Ore),
      extra60UncappedOre: CK.toSafeIntegerOrThrow(o.extra60UncappedOre),
      extra60CappedBy6G: Boolean(o.extra60CappedBy6G),
      excessOver6GOre: CK.toSafeIntegerOrThrow(o.excessOver6GOre),
      totalFeriepengerOre: CK.toSafeIntegerOrThrow(o.totalFeriepengerOre),
      trekkfriOre: CK.toSafeIntegerOrThrow(o.trekkfriOre),
      trekkpliktigOre: CK.toSafeIntegerOrThrow(o.trekkpliktigOre),
      vacationDays: CK.toSafeIntegerOrThrow(o.vacationDays),
      adjustmentDays: CK.toSafeIntegerOrThrow(o.adjustmentDays),
      monthlyOre: CK.toSafeIntegerOrThrow(o.monthlyOre),
      juneSalaryOre: CK.toSafeIntegerOrThrow(o.juneSalaryOre),
      holidayDeductionOre: CK.toSafeIntegerOrThrow(o.holidayDeductionOre),
      salaryAdjustmentOre: CK.toSafeIntegerOrThrow(o.salaryAdjustmentOre),
      juneGrossPayoutOre: CK.toSafeIntegerOrThrow(o.juneGrossPayoutOre),
      dates: getHolidayDatesUtc(cfg.earningYear)
    };
  }

  function escapeCsvCell(value) {
    return CK.formatCsvCell({ kind: 'text', value: String(value ?? '') });
  }

  function buildCsvContent(rows) {
    const typedRows = rows.map(row => row.map(cell => {
      if (typeof cell === 'number' && Number.isFinite(cell)) {
        return { kind: 'validated-number', value: cell };
      }
      if (cell && typeof cell === 'object' && cell.kind) return cell;
      return { kind: 'text', value: String(cell ?? '') };
    }));
    return CK.serializeCsvWithBom(typedRows);
  }

  return {
    LAW_META,
    G_RATES,
    MAX_BASIS_NOK,
    VIRKEDAGER_PER_MONTH,
    STORAGE_KEYS,
    DEFAULTS,
    clampNok,
    toOre,
    fromOre,
    parseIsoUtc,
    isReviewDue,
    getHolidayDatesUtc,
    normalizeInput,
    evaluate,
    calculateFeriepenger,
    escapeCsvCell,
    buildCsvContent
  };
});
