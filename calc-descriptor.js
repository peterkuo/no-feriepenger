'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "no-feriepenger",
  "revision": "2.0.0",
  "mode": "production",
  "templates": [
    "A",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "NO",
    "jurisdiction": "NO",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-05-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-05-01",
    "authority": "Arbeidstilsynet / Skatteetaten / NAV",
    "officialUrl": "https://www.arbeidstilsynet.no/arbeidsforhold/ferie/feriepenger/",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Oslo",
    "sources": [
      "Ferieloven §§ 10–11 (10.2% statutory 4w+1d, 12.0% standard 5-week tariff, +2.3pp age 60+ capped at 6G)",
      "NAV / Skatteetaten Grunnbeløp (1G = NOK 130,160 / 6G = NOK 780,960 from 2025-05-01; 1G = NOK 136,549 / 6G = NOK 819,294 from 2026-05-01)"
    ],
    "exclusions": [
      "Estimate before income tax withholding on trekkpliktig portions (+2.3% age 60+ supplement or same-year sluttoppgjør payout)"
    ],
    "assumptions": [
      "Standard salaried month equals 26 virkedager (25/26 deduction for 4w+1d, 30/26 for 5 weeks); amounts rounded HALF_UP to integer øre"
    ]
  },
  "ruleSets": [
    {
      "id": "no-ferieloven-2025",
      "from": "2025-01-01",
      "toExclusive": "2026-01-01",
      "paramsRef": "noFerieloven2025"
    },
    {
      "id": "no-ferieloven-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "noFerieloven2026"
    }
  ],
  "format": {
    "currency": "NOK",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "earningYear",
      "type": "enum",
      "options": [
        "2025",
        "2026"
      ],
      "default": "2026",
      "privacy": "private",
      "required": true
    },
    {
      "id": "basisNok",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "600000",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "scheme",
      "type": "enum",
      "options": [
        "10.2",
        "12.0"
      ],
      "default": "12.0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "age60Plus",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "includeJuneSettlement",
      "type": "boolean",
      "default": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "customMonthly",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthlyNok",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "50000",
      "emptyValue": "0",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": false
    },
    {
      "id": "uncapped6G",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "sameYearPayout",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "noFerieloven2025": {
      "maxBasisOre": "10000000000",
      "baseRate102Bp": "1020",
      "baseRate120Bp": "1200",
      "extraRate60Bp": "230",
      "rateDenomBp": "10000",
      "g2025Nok": "130160",
      "sixG2025Nok": "780960",
      "sixG2025Ore": "78096000",
      "g2026Nok": "136549",
      "sixG2026Nok": "819294",
      "sixG2026Ore": "81929400",
      "virkedagerPerMonth": "26",
      "vacDays102": "25",
      "vacDays120": "30"
    },
    "noFerieloven2026": {
      "maxBasisOre": "10000000000",
      "baseRate102Bp": "1020",
      "baseRate120Bp": "1200",
      "extraRate60Bp": "230",
      "rateDenomBp": "10000",
      "g2025Nok": "130160",
      "sixG2025Nok": "780960",
      "sixG2025Ore": "78096000",
      "g2026Nok": "136549",
      "sixG2026Nok": "819294",
      "sixG2026Ore": "81929400",
      "virkedagerPerMonth": "26",
      "vacDays102": "25",
      "vacDays120": "30"
    }
  },
  "nodes": [
    {
      "id": "isYear2025",
      "op": "logic.eq",
      "args": [
        "$in.earningYear",
        {
          "literal": "2025"
        }
      ]
    },
    {
      "id": "gNok",
      "op": "logic.if",
      "args": [
        "$n.isYear2025",
        "$p.g2025Nok",
        "$p.g2026Nok"
      ]
    },
    {
      "id": "sixGNok",
      "op": "logic.if",
      "args": [
        "$n.isYear2025",
        "$p.sixG2025Nok",
        "$p.sixG2026Nok"
      ]
    },
    {
      "id": "sixGOre",
      "op": "logic.if",
      "args": [
        "$n.isYear2025",
        "$p.sixG2025Ore",
        "$p.sixG2026Ore"
      ]
    },
    {
      "id": "checkedBasisOre",
      "op": "round.clamp",
      "args": [
        "$in.basisNok"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxBasisOre",
      "errorField": "basisNok"
    },
    {
      "id": "isScheme102",
      "op": "logic.eq",
      "args": [
        "$in.scheme",
        {
          "literal": "10.2"
        }
      ]
    },
    {
      "id": "baseRateBp",
      "op": "logic.if",
      "args": [
        "$n.isScheme102",
        "$p.baseRate102Bp",
        "$p.baseRate120Bp"
      ]
    },
    {
      "id": "extraRateBp",
      "op": "logic.if",
      "args": [
        "$in.age60Plus",
        "$p.extraRate60Bp",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "totalRateBp",
      "op": "math.add",
      "args": [
        "$n.baseRateBp",
        "$n.extraRateBp"
      ]
    },
    {
      "id": "baseFeriepengerOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedBasisOre",
        "$n.baseRateBp",
        "$p.rateDenomBp"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "cappedBasisFor60Ore",
      "op": "math.min",
      "args": [
        "$n.checkedBasisOre",
        "$n.sixGOre"
      ]
    },
    {
      "id": "selectedBasisFor60Ore",
      "op": "logic.if",
      "args": [
        "$in.uncapped6G",
        "$n.checkedBasisOre",
        "$n.cappedBasisFor60Ore"
      ]
    },
    {
      "id": "extra60EligibleOre",
      "op": "logic.if",
      "args": [
        "$in.age60Plus",
        "$n.selectedBasisFor60Ore",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "extra60Ore",
      "op": "math.mulDivRound",
      "args": [
        "$n.extra60EligibleOre",
        "$p.extraRate60Bp",
        "$p.rateDenomBp"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "extra60UncappedBasisOre",
      "op": "logic.if",
      "args": [
        "$in.age60Plus",
        "$n.checkedBasisOre",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "extra60UncappedOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.extra60UncappedBasisOre",
        "$p.extraRate60Bp",
        "$p.rateDenomBp"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "isOver6G",
      "op": "logic.gt",
      "args": [
        "$n.checkedBasisOre",
        "$n.sixGOre"
      ]
    },
    {
      "id": "isCapped6GMode",
      "op": "logic.not",
      "args": [
        "$in.uncapped6G"
      ]
    },
    {
      "id": "extra60CappedBy6G",
      "op": "logic.and",
      "args": [
        "$in.age60Plus",
        "$n.isCapped6GMode",
        "$n.isOver6G"
      ]
    },
    {
      "id": "rawExcessOver6GOre",
      "op": "math.sub",
      "args": [
        "$n.checkedBasisOre",
        "$n.sixGOre"
      ]
    },
    {
      "id": "excessOver6GOre",
      "op": "logic.if",
      "args": [
        "$n.extra60CappedBy6G",
        "$n.rawExcessOver6GOre",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "totalFeriepengerOre",
      "op": "math.add",
      "args": [
        "$n.baseFeriepengerOre",
        "$n.extra60Ore"
      ]
    },
    {
      "id": "trekkfriOre",
      "op": "logic.if",
      "args": [
        "$in.sameYearPayout",
        {
          "int": "0"
        },
        "$n.baseFeriepengerOre"
      ]
    },
    {
      "id": "trekkpliktigOre",
      "op": "math.sub",
      "args": [
        "$n.totalFeriepengerOre",
        "$n.trekkfriOre"
      ]
    },
    {
      "id": "autoMonthlyOre",
      "op": "math.divRound",
      "args": [
        "$n.checkedBasisOre",
        {
          "int": "12"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rawMonthlyForCheck",
      "op": "logic.if",
      "args": [
        "$in.customMonthly",
        "$in.monthlyNok",
        "$n.autoMonthlyOre"
      ],
      "errorField": "monthlyNok"
    },
    {
      "id": "checkedMonthlyOre",
      "op": "round.clamp",
      "args": [
        "$n.rawMonthlyForCheck"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxBasisOre",
      "errorField": "monthlyNok"
    },
    {
      "id": "vacationDays",
      "op": "logic.if",
      "args": [
        "$n.isScheme102",
        "$p.vacDays102",
        "$p.vacDays120"
      ]
    },
    {
      "id": "adjustmentDays",
      "op": "math.sub",
      "args": [
        "$p.virkedagerPerMonth",
        "$n.vacationDays"
      ]
    },
    {
      "id": "juneSalaryOre",
      "op": "logic.if",
      "args": [
        "$in.includeJuneSettlement",
        "$n.checkedMonthlyOre",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rawHolidayDeductionOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedMonthlyOre",
        "$n.vacationDays",
        "$p.virkedagerPerMonth"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "holidayDeductionOre",
      "op": "logic.if",
      "args": [
        "$in.includeJuneSettlement",
        "$n.rawHolidayDeductionOre",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "salaryAdjustmentOre",
      "op": "math.sub",
      "args": [
        "$n.juneSalaryOre",
        "$n.holidayDeductionOre"
      ]
    },
    {
      "id": "juneGrossPayoutOre",
      "op": "math.add",
      "args": [
        "$n.totalFeriepengerOre",
        "$n.salaryAdjustmentOre"
      ]
    }
  ],
  "outputs": [
    {
      "id": "basisOre",
      "ref": "$n.checkedBasisOre",
      "type": "money"
    },
    {
      "id": "gNok",
      "ref": "$n.gNok",
      "type": "integer",
      "unit": "NOK"
    },
    {
      "id": "sixGNok",
      "ref": "$n.sixGNok",
      "type": "integer",
      "unit": "NOK"
    },
    {
      "id": "sixGOre",
      "ref": "$n.sixGOre",
      "type": "money"
    },
    {
      "id": "baseRateBp",
      "ref": "$n.baseRateBp",
      "type": "integer",
      "unit": "bp"
    },
    {
      "id": "extraRateBp",
      "ref": "$n.extraRateBp",
      "type": "integer",
      "unit": "bp"
    },
    {
      "id": "totalRateBp",
      "ref": "$n.totalRateBp",
      "type": "integer",
      "unit": "bp"
    },
    {
      "id": "baseFeriepengerOre",
      "ref": "$n.baseFeriepengerOre",
      "type": "money"
    },
    {
      "id": "extra60EligibleOre",
      "ref": "$n.extra60EligibleOre",
      "type": "money"
    },
    {
      "id": "extra60Ore",
      "ref": "$n.extra60Ore",
      "type": "money"
    },
    {
      "id": "extra60UncappedOre",
      "ref": "$n.extra60UncappedOre",
      "type": "money"
    },
    {
      "id": "extra60CappedBy6G",
      "ref": "$n.extra60CappedBy6G",
      "type": "boolean"
    },
    {
      "id": "excessOver6GOre",
      "ref": "$n.excessOver6GOre",
      "type": "money"
    },
    {
      "id": "totalFeriepengerOre",
      "ref": "$n.totalFeriepengerOre",
      "type": "money"
    },
    {
      "id": "trekkfriOre",
      "ref": "$n.trekkfriOre",
      "type": "money"
    },
    {
      "id": "trekkpliktigOre",
      "ref": "$n.trekkpliktigOre",
      "type": "money"
    },
    {
      "id": "vacationDays",
      "ref": "$n.vacationDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "adjustmentDays",
      "ref": "$n.adjustmentDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "monthlyOre",
      "ref": "$n.checkedMonthlyOre",
      "type": "money"
    },
    {
      "id": "juneSalaryOre",
      "ref": "$n.juneSalaryOre",
      "type": "money"
    },
    {
      "id": "holidayDeductionOre",
      "ref": "$n.holidayDeductionOre",
      "type": "money"
    },
    {
      "id": "salaryAdjustmentOre",
      "ref": "$n.salaryAdjustmentOre",
      "type": "money"
    },
    {
      "id": "juneGrossPayoutOre",
      "ref": "$n.juneGrossPayoutOre",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "juneGrossPayoutOre",
          "totalFeriepengerOre",
          "trekkfriOre",
          "trekkpliktigOre"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "calc",
      "breakdown"
    ]
  },
  "privacy": {
    "storage": "local",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "NO-FP-2026-SPOT1-102-500K",
      "NO-FP-2026-SPOT2-120-600K",
      "NO-FP-2026-SPOT3-102-60PLUS-500K",
      "NO-FP-2026-SPOT4-120-60PLUS-600K",
      "NO-FP-2026-SPOT5-120-60PLUS-1M-6GCAP",
      "NO-FP-2025-102-60PLUS-1M-6GCAP"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
