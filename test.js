// test.js — validation tests for the FileSure CIN Checker parser (cin.js).
// Node, no dependencies:  node test.js
//
// Each case states exactly what the parser must return. The point of the
// tricky cases is to prove the checker says *what is wrong*, not just
// "invalid". Exit code 0 = all pass, 1 = any failure.

'use strict';

const { checkLines, parseLine, currentYear } = require('./cin.js');

const YEAR = currentYear();
const FUTURE_YEAR = YEAR + 4; // e.g. 2030 when the current year is 2026

let passed = 0;
let failed = 0;
const failures = [];

function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    passed += 1;
  } else {
    failed += 1;
    failures.push({ name, actual, expected });
    console.log('FAIL: ' + name);
    console.log('  expected: ' + JSON.stringify(expected));
    console.log('  actual:   ' + JSON.stringify(actual));
  }
}

// A case is either:
//   { input, valid, fields }            — a valid number, with decoded fields
//   { input, valid:false, errorHas }    — an invalid number; at least one
//                                          error message must contain this text
//   { input, skipped:true }             — an empty line, ignored silently
const cases = [
  // ── Valid CINs ───────────────────────────────────────────────────────────
  {
    input: 'L17110MH1973PLC019786',
    valid: true,
    fields: {
      listing: 'Listed', industryCode: '17110', state: 'Maharashtra',
      stateCode: 'MH', year: 1973, companyType: 'Public Limited Company',
      companyTypeCode: 'PLC', registrationNumber: '019786',
    },
  },
  {
    input: 'U72900MH2015PTC123456',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '72900', state: 'Maharashtra',
      stateCode: 'MH', year: 2015, companyType: 'Private Limited Company',
      companyTypeCode: 'PTC', registrationNumber: '123456',
    },
  },
  {
    // Infosys Limited — the textbook worked example.
    input: 'L85110KA1981PLC013115',
    valid: true,
    fields: {
      listing: 'Listed', industryCode: '85110', state: 'Karnataka',
      stateCode: 'KA', year: 1981, companyType: 'Public Limited Company',
      companyTypeCode: 'PLC', registrationNumber: '013115',
    },
  },
  {
    input: 'U62099MH2025OPC401122',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '62099', state: 'Maharashtra',
      stateCode: 'MH', year: 2025, companyType: 'One Person Company',
      companyTypeCode: 'OPC', registrationNumber: '401122',
    },
  },
  {
    input: 'U85300MH2020NPL123456',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '85300', state: 'Maharashtra',
      stateCode: 'MH', year: 2020, companyType: 'Not-for-profit Company (Section 8)',
      companyTypeCode: 'NPL', registrationNumber: '123456',
    },
  },
  {
    input: 'U72900DL2019FTC000001',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '72900', state: 'Delhi',
      stateCode: 'DL', year: 2019, companyType: 'Subsidiary of a Foreign Company',
      companyTypeCode: 'FTC', registrationNumber: '000001',
    },
  },
  {
    input: 'U12345TG2024GOI000001',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '12345', state: 'Telangana',
      stateCode: 'TG', year: 2024, companyType: 'Government of India Company',
      companyTypeCode: 'GOI', registrationNumber: '000001',
    },
  },
  {
    input: 'U12345AP2023SGC000001',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '12345', state: 'Andhra Pradesh',
      stateCode: 'AP', year: 2023, companyType: 'State Government Company',
      companyTypeCode: 'SGC', registrationNumber: '000001',
    },
  },
  {
    input: 'U12345GJ2022GAP000001',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '12345', state: 'Gujarat',
      stateCode: 'GJ', year: 2022, companyType: 'General Association (Public)',
      companyTypeCode: 'GAP', registrationNumber: '000001',
    },
  },
  {
    input: 'U12345TN2021GAT000001',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '12345', state: 'Tamil Nadu',
      stateCode: 'TN', year: 2021, companyType: 'General Association (Private)',
      companyTypeCode: 'GAT', registrationNumber: '000001',
    },
  },
  {
    input: 'U12345WB2020ULL000001',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '12345', state: 'West Bengal',
      stateCode: 'WB', year: 2020, companyType: 'Unlimited Liability Company (Public)',
      companyTypeCode: 'ULL', registrationNumber: '000001',
    },
  },
  {
    input: 'U12345KL2019ULT000001',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '12345', state: 'Kerala',
      stateCode: 'KL', year: 2019, companyType: 'Unlimited Liability Company (Private)',
      companyTypeCode: 'ULT', registrationNumber: '000001',
    },
  },
  {
    input: 'U12345PB2018FLC000001',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '12345', state: 'Punjab',
      stateCode: 'PB', year: 2018, companyType: 'Financial Lease Company (Public)',
      companyTypeCode: 'FLC', registrationNumber: '000001',
    },
  },
  {
    // A CIN with leading/trailing spaces pasted in — trimmed, still valid.
    input: '  U72900MH2015PTC123456  ',
    valid: true,
    fields: {
      listing: 'Unlisted', industryCode: '72900', state: 'Maharashtra',
      stateCode: 'MH', year: 2015, companyType: 'Private Limited Company',
      companyTypeCode: 'PTC', registrationNumber: '123456',
    },
  },

  // ── Valid LLPINs ─────────────────────────────────────────────────────────
  { input: 'AAA-1234', valid: true, kind: 'llp' },
  { input: 'AAB-9032', valid: true, kind: 'llp' },
  { input: 'AAE-8458', valid: true, kind: 'llp' },
  { input: 'ACE-6391', valid: true, kind: 'llp' },

  // ── Invalid CINs ─────────────────────────────────────────────────────────
  { input: 'L17110MH1973PLC01978', valid: false, errorHas: 'Wrong length' },
  { input: 'L17110MH1973PLC0197860', valid: false, errorHas: 'Wrong length' },
  { input: 'l17110mh1973plc019786', valid: false, errorHas: 'lowercase' },
  { input: 'L17110 MH1973PLC019786', valid: false, errorHas: 'space' },
  { input: 'L17110XX1973PLC019786', valid: false, errorHas: 'not a state code' },
  { input: 'L17110MH' + FUTURE_YEAR + 'PLC019786', valid: false, errorHas: 'in the future' },
  { input: 'L17110MH1899PLC019786', valid: false, errorHas: 'too early' },
  // GTC appears in no source as a class code — it must be rejected, not guessed.
  { input: 'L17110MH1973GTC019786', valid: false, errorHas: 'not a known class code' },
  { input: 'L17110MH1973PLC01978A', valid: false, errorHas: '6-digit registration number' },
  // Letter O typed where a zero belongs — the classic scan typo.
  { input: 'L17110MH2O20PLC019786', valid: false, errorHas: '4-digit year' },
  { input: 'X17110MH1973PLC019786', valid: false, errorHas: 'L (listed) or U (unlisted)' },
  { input: 'L1711AMH1973PLC019786', valid: false, errorHas: '5-digit industry code' },
  { input: 'L17110MH1973PLC019786 extra', valid: false, errorHas: 'Wrong length' },
  { input: 'U72900MH2015PTC12345', valid: false, errorHas: 'Wrong length' },
  // A CIN with a stray hyphen in it — must be judged as a CIN (wrong
  // length), not misread as an LLPIN.
  { input: 'L17110MH1973-PLC019786', valid: false, errorHas: 'Wrong length' },

  // ── Invalid LLPINs ───────────────────────────────────────────────────────
  { input: 'AAA1234', valid: false, errorHas: 'Missing the hyphen' },
  { input: 'AAA-123', valid: false, errorHas: '8 characters' },
  { input: 'AAAA-1234', valid: false, errorHas: '8 characters' },
  { input: 'AAA-12345', valid: false, errorHas: '8 characters' },
  { input: 'aaa-1234', valid: false, errorHas: 'lowercase' },
  { input: 'AA1-1234', valid: false, errorHas: '3 letters' },
  { input: 'AAA-12A4', valid: false, errorHas: '4 digits' },
  // The suffixed form claimed by one source — not accepted, and we say why.
  { input: 'AAA-1234/LLP', valid: false, errorHas: 'suffix' },

  // ── Empty lines ──────────────────────────────────────────────────────────
  { input: '', skipped: true },
  { input: '   ', skipped: true },
];

for (const c of cases) {
  const r = parseLine(c.input);
  if (c.skipped) {
    check('skipped: ' + JSON.stringify(c.input), r.skipped, true);
    continue;
  }
  check('valid: ' + c.input, r.valid, c.valid);
  if (c.valid && c.fields) {
    check('fields: ' + c.input, r.fields, c.fields);
  }
  if (c.valid && c.kind) {
    check('kind: ' + c.input, r.kind, c.kind);
  }
  if (!c.valid && c.errorHas) {
    const joined = (r.errors || []).join(' ');
    check(
      'error mentions "' + c.errorHas + '": ' + c.input,
      joined.toLowerCase().includes(c.errorHas.toLowerCase()),
      true
    );
    if (!joined.toLowerCase().includes(c.errorHas.toLowerCase())) {
      console.log('  errors were: ' + JSON.stringify(r.errors));
    }
  }
}

// ── A whole paste: mixed lines, empty lines, summary counts ───────────────
const paste = [
  'L17110MH1973PLC019786',
  '',
  'U72900MH2015PTC123456',
  '   ',
  'AAA-1234',
  'L17110XX1973PLC019786',
  'l17110mh1973plc019786',
  'AAA1234',
].join('\n');
const { results, summary } = checkLines(paste);
check('paste: total non-empty lines', summary.total, 6);
check('paste: valid', summary.valid, 3);
check('paste: invalid', summary.invalid, 3);
check('paste: companies', summary.companies, 2);
check('paste: llps', summary.llps, 1);
check('paste: skipped empty lines', summary.skippedEmptyLines, 2);
check('paste: results length', results.length, 6);

// ── 500 lines must not freeze ──────────────────────────────────────────────
const big = Array.from({ length: 500 }, (_, i) =>
  i % 2 === 0 ? 'U72900MH2015PTC' + String(100000 + i) : 'AAA-' + String(1000 + (i % 9000))
).join('\n');
const t0 = Date.now();
const bigOut = checkLines(big);
const ms = Date.now() - t0;
check('500 lines: total', bigOut.summary.total, 500);
check('500 lines: all valid', bigOut.summary.valid, 500);
check('500 lines: under 1 second (' + ms + ' ms)', ms < 1000, true);

// ── Report ─────────────────────────────────────────────────────────────────
console.log('');
console.log(passed + ' passed, ' + failed + ' failed, ' + (passed + failed) + ' total.');
if (failures.length > 0) {
  console.log('Failures:');
  for (const f of failures) console.log('  - ' + f.name);
  process.exit(1);
}
