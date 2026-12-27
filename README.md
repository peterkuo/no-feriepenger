# NO Feriepenger Calculator

An offline-first Norway (*Ferieloven*) holiday pay (*feriepenger*) and June salary deduction calculator for phones, tablets, and desktops (`v001 · Beta`, Norway `NO` only).

## Features

- **10.2% vs 12.0% Holiday Pay**: Supports statutory minimum **10.2%** (4 weeks + 1 day = 25 *virkedager*) and standard collective-agreement **12.0%** (5 weeks = 30 *virkedager*).
- **Age 60+ Supplement (+2.3%) & 6G Cap**: Automatically caps the extra 2.3% (total 12.5% or 14.3%) at **6G** (*Folketrygdens grunnbeløp*: `6G = 780,960 NOK` for 2025 earning year / `819,294 NOK` for 2026 earning year), with an optional exception toggle for uncapped employer tariff agreements.
- **June *Trekkfri* Payout & 25/26 vs 30/26 Deduction**: Computes exact June settlement using a 26-*virkedager* month (`−25/26` = `+1/26` remainder for 4w+1d, or `−30/26` = `−4/26` extra deduction for 5 weeks), plus an optional *sluttoppgjør* (same-year taxable payout) switch.
- **Exact Integer Øre Math & A4 Print / CSV**: Zero floating-point rounding drift, clean `@media print` A4 summary statement, UTF-8 BOM CSV export with formula-injection protection, and one-tap summary copy.
- **Private & Offline**: Zero uploads, zero external runtime dependencies, bilingual UI (`nb` Norsk bokmål + `en` English, inside Help `?`), and single-file `offline.html` download.

> **Disclaimer**: Local estimate only under Norwegian *Ferieloven* (2025–2026 rates). Not official legal, tax, or payroll advice. Verify final payroll figures against *Arbeidstilsynet*, *NAV*, *Skatteetaten*, and your employer's *tariffavtale*.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under `/no-feriepenger/` without URL parameters, fragments, or user input. Local previews, offline launches, and downloaded files skip counting.

## Development

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

Written under the pen name **TaiOne**. [MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Public Web Apps Directory](https://peterkuo.github.io/webApps/)
