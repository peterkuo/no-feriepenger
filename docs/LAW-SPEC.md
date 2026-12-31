# LAW-SPEC: Norway 2026 Holiday Pay (Feriepenger — 10.2% / 12.0% & Age 60+ 2.3% Capped at 6G) (`no-feriepenger`)

## 1. Metadata & Effective Window
- **App Slug**: `no-feriepenger`
- **Jurisdiction**: Norway (NO — Arbeidstilsynet / Ferieloven)
- **Statute / Scheme**: Ferieloven §§ 10–11 — 10.2% Statutory Minimum (4w+1d), 12.0% Standard 5-Week Collective Agreement, +2.3pp Age 60+ Supplement (12.5% / 14.3%) Capped at 6G (2026 1G = NOK 136,549 -> 6G = NOK 819,294)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-05-01`
- **Currency & Rounding**: NOK (kr); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Arbeidstilsynet (Norwegian Labour Inspection Authority) | Feriepenger (10,2 % lovfestet; 12 % ved 5 ukers ferie; +2,3 % for arbeidstakere over 60 år begrenset til 6G) | https://www.arbeidstilsynet.no/arbeidsforhold/ferie/feriepenger/ |
| S2 | NAV / Skatteetaten | Folketrygdens grunnbeløp 2026 (1G = NOK 136 549 fra 1. mai 2026 -> 6G = NOK 819 294) & Trekkfri utbetaling i ferieåret | https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/arbeid-trygd-og-pensjon/feriepenger/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `feriepengegrunnlagNok` | number | `>= 0` | `600000` | Prior-year holiday-pay earnings base (*feriepengegrunnlag*) in NOK. |
| `vacationPlan` | enum | `statutory_4w1d` \| `tariff_5w` | `tariff_5w` | Base rate: `10.2%` (`statutory_4w1d`) or `12.0%` (`tariff_5w`). |
| `age60OrOlder` | boolean | `true` \| `false` | `false` | Adds `+2.3%` on `min(feriepengegrunnlagNok, 6G)` (`12.5%` / `14.3%` up to `6G`). |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **Base Rates**: **`10.2%`** (statutory 25 *virkedager*) or **`12.0%`** (standard 5-week collective agreement).
2. **Age 60+ Extra Week Supplement**: **`+2.3%`** (`0.023`), strictly capped at **`6G = NOK 819,294`** (`6 × NOK 136,549` from 1 May 2026; `6 × NOK 130,160 = NOK 780,960` prior to 1 May 2026).

### 3.3 Exact Calculation Algorithm
```text
baseRate = (vacationPlan == 'tariff_5w') ? 0.120 : 0.102
basePayNok = round2(feriepengegrunnlagNok * baseRate)
seniorExtraNok = age60OrOlder ? round2(min(feriepengegrunnlagNok, 819294) * 0.023) : 0
totalFeriepengerNok = round2(basePayNok + seniorExtraNok)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Under 60, statutory 10.2% on NOK 500,000 -> NOK 51,000)**: `feriepengegrunnlagNok=500000, vacationPlan=statutory_4w1d, age60OrOlder=false, totalFeriepengerNok=51000` (S1).
2. **Case 2 (Under 60, 5-week tariff 12.0% on NOK 600,000 -> NOK 72,000)**: `feriepengegrunnlagNok=600000, vacationPlan=tariff_5w, age60OrOlder=false, totalFeriepengerNok=72000` (S1).
3. **Case 3 (Age 60+, statutory 12.5% on NOK 500,000 <= 6G -> NOK 62,500)**: `feriepengegrunnlagNok=500000, vacationPlan=statutory_4w1d, age60OrOlder=true, totalFeriepengerNok=62500` (S1).
4. **Case 4 (Age 60+, 5-week tariff 14.3% on NOK 600,000 <= 6G -> NOK 85,800)**: `feriepengegrunnlagNok=600000, vacationPlan=tariff_5w, age60OrOlder=true, totalFeriepengerNok=85800` (S1).
5. **Case 5 (Age 60+, 5-week tariff on NOK 1,000,000 > 6G -> 12% × 1,000,000 + 2.3% × 819,294 = 120,000 + 18,843.76 = NOK 138,843.76)**: `feriepengegrunnlagNok=1000000, vacationPlan=tariff_5w, age60OrOlder=true, basePayNok=120000, seniorExtraNok=18843.76, totalFeriepengerNok=138843.76` (S1, S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Norway 2026 Feriepenger (10.2%/12.0%, +2.3% age 60+ capped at 6G = NOK 819,294) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T3-B12 NO | `verified-enacted-in-force` | MATCH (LOW): calc.js G_RATES[2026] (1G NOK 136,549, 6G NOK 819,294) and 10.2%/12.0%/+2.3% rates match all 5 spot checks. | S1, S2 |
