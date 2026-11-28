// cin.js — CIN & LLPIN parsing and validation for the FileSure CIN Checker.
//
// Single source of truth for the format rules. Used by index.html in the
// browser and by test.js under Node. No dependencies, no network, no storage:
// every check runs on the string you paste, in your own browser.
//
// ── The formats (verified 28 Nov 2026 — see README.md "Format reference") ──
// CIN — 21 characters, six fixed segments:
//   chars  1      listing status: L = listed, U = unlisted
//   chars  2–6    industry (activity) code: 5 digits (NIC-based; we check
//                  only that it is 5 digits — the full NIC list is not
//                  something this checker can or should embed)
//   chars  7–8    state code: 2 letters (MCA state-code mapping below)
//   chars  9–12   year of incorporation: 4 digits
//   chars 13–15   company class code: 3 letters (table below)
//   chars 16–21   registration number: 6 digits
// LLPIN — 7 characters: 3 uppercase letters, a hyphen, 4 digits (AAA-1234).
//   An LLPIN carries no embedded fields — there is nothing to decode, so a
//   valid LLPIN is reported as "format valid" and nothing more.
//
// Validation philosophy (deliberate, and explainable on a video walkthrough):
//   * Strict, not guessing. CINs are issued in UPPERCASE with no spaces.
//     Lowercase or spaced input is reported as an error with the exact fix,
//     instead of being silently "corrected" — a checker that guesses can
//     turn one company's number into another's.
//   * Leading/trailing whitespace from pasting is trimmed (that is paste
//     hygiene, not guessing). Anything inside the number is the user's.
//   * Every invalid line gets a specific reason, in plain words.
//   * Empty lines are skipped, never counted as errors.

'use strict';

// MCA state codes, as they appear on CINs issued by the Registrar of
// Companies. Source: Ofin Legal CIN & LLPIN lookup (rules checked
// 20 Oct 2026, reviewed by Sagar Ruparelia), corroborated by TaxGuru,
// VakilSearch and Muthoot Finance guides. MCA has published no official
// specification, so this table is the codes as they appear on issued CINs.
// Note: DN (Dadra & Nagar Haveli) and DD (Daman & Diu) are kept separate
// here because CINs issued before the two UTs merged in Jan 2020 still
// carry them.
const STATE_CODES = {
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CH: 'Chandigarh',
  CT: 'Chhattisgarh',
  DN: 'Dadra and Nagar Haveli',
  DD: 'Daman and Diu',
  DL: 'Delhi',
  GA: 'Goa',
  GJ: 'Gujarat',
  HR: 'Haryana',
  HP: 'Himachal Pradesh',
  JK: 'Jammu and Kashmir',
  JH: 'Jharkhand',
  KA: 'Karnataka',
  KL: 'Kerala',
  LD: 'Lakshadweep',
  MP: 'Madhya Pradesh',
  MH: 'Maharashtra',
  MN: 'Manipur',
  ML: 'Meghalaya',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OR: 'Odisha',
  PY: 'Puducherry',
  PB: 'Punjab',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TN: 'Tamil Nadu',
  TG: 'Telangana',
  TR: 'Tripura',
  UP: 'Uttar Pradesh',
  UR: 'Uttarakhand',
  WB: 'West Bengal',
};

// Company class codes (chars 13–15). Corroborated across Ofin Legal,
// TaxGuru, Bajaj Finserv, RegisterKaro, Krystal7 and QwikFilings.
// "GTC" appears in no source found — it is treated as an unknown code.
const CLASS_CODES = {
  PLC: 'Public Limited Company',
  PTC: 'Private Limited Company',
  OPC: 'One Person Company',
  NPL: 'Not-for-profit Company (Section 8)',
  GOI: 'Government of India Company',
  SGC: 'State Government Company',
  FLC: 'Financial Lease Company (Public)',
  FTC: 'Subsidiary of a Foreign Company',
  GAP: 'General Association (Public)',
  GAT: 'General Association (Private)',
  ULL: 'Unlimited Liability Company (Public)',
  ULT: 'Unlimited Liability Company (Private)',
};

// Sanity bounds for the year segment. These are the checker's own bounds,
// not MCA rules: CINs predate 1900 only in the sense that no company
// incorporated under modern company law carries a year before 1900 in its
// CIN, and a year after the current year cannot have been incorporated yet.
const MIN_YEAR = 1900;

function currentYear() {
  return new Date().getFullYear();
}

function isDigits(s) {
  return /^[0-9]+$/.test(s);
}

// ── CIN ────────────────────────────────────────────────────────────────────

function checkCin(input) {
  // input: trimmed, exactly the string the user typed (minus edge whitespace)
  const errors = [];

  if (/\s/.test(input)) {
    errors.push('Contains a space — a CIN has no spaces. Remove all spaces and try again.');
  }
  if (/[a-z]/.test(input)) {
    errors.push('Contains lowercase letters — CINs are issued in UPPERCASE. Use capital letters only.');
  }
  if (input.length !== 21) {
    errors.push(
      'Wrong length — a CIN is exactly 21 characters. Yours has ' + input.length + '.'
    );
    // With the wrong length the fixed positions below shift, so checking
    // them would produce nonsense. Length is the only verdict we can give.
    return { kind: 'company', valid: false, errors };
  }

  const listing = input[0];
  const industry = input.slice(1, 6);
  const state = input.slice(6, 8);
  const yearText = input.slice(8, 12);
  const classCode = input.slice(12, 15);
  const regNo = input.slice(15, 21);

  if (listing !== 'L' && listing !== 'U') {
    errors.push(
      'First character must be L (listed) or U (unlisted). Yours is "' + listing + '".'
    );
  }
  if (!isDigits(industry)) {
    errors.push(
      'Characters 2–6 must be the 5-digit industry code. Yours is "' + industry + '".'
    );
  }
  if (!Object.prototype.hasOwnProperty.call(STATE_CODES, state)) {
    errors.push(
      'Characters 7–8 must be a state code (for example MH for Maharashtra). "' +
        state +
        '" is not a state code.'
    );
  }
  if (!isDigits(yearText)) {
    errors.push(
      'Characters 9–12 must be the 4-digit year of incorporation. Yours is "' +
        yearText +
        '".'
    );
  } else {
    const year = parseInt(yearText, 10);
    if (year < MIN_YEAR) {
      errors.push(
        'Year ' + year + ' is too early — CIN years start at ' + MIN_YEAR + ' in this checker.'
      );
    } else if (year > currentYear()) {
      errors.push(
        'Year ' + year + ' is in the future — a company cannot be incorporated in a year that has not happened yet.'
      );
    }
  }
  if (!Object.prototype.hasOwnProperty.call(CLASS_CODES, classCode)) {
    errors.push(
      'Characters 13–15 must be a company class code (for example PLC or PTC). "' +
        classCode +
        '" is not a known class code.'
    );
  }
  if (!isDigits(regNo)) {
    errors.push(
      'Characters 16–21 must be the 6-digit registration number. Yours is "' + regNo + '".'
    );
  }

  if (errors.length > 0) {
    return { kind: 'company', valid: false, errors };
  }

  return {
    kind: 'company',
    valid: true,
    errors: [],
    fields: {
      listing: listing === 'L' ? 'Listed' : 'Unlisted',
      industryCode: industry,
      state: STATE_CODES[state],
      stateCode: state,
      year: parseInt(yearText, 10),
      companyType: CLASS_CODES[classCode],
      companyTypeCode: classCode,
      registrationNumber: regNo,
    },
  };
}

// ── LLPIN ──────────────────────────────────────────────────────────────────

function checkLlpIn(input) {
  const errors = [];

  if (/\s/.test(input)) {
    errors.push('Contains a space — an LLPIN has no spaces. Remove all spaces and try again.');
  }
  if (/[a-z]/.test(input)) {
    errors.push('Contains lowercase letters — LLPINs are issued in UPPERCASE. Use capital letters only.');
  }

  // The standard form is exactly AAA-1234 (7 characters). Anything else
  // gets the most specific explanation we can give.
  if (/^[A-Z]{3}-[0-9]{4}$/.test(input)) {
    return {
      kind: 'llp',
      valid: true,
      errors: [],
      fields: {
        note: 'Format valid. An LLPIN carries no embedded details — the name, partners and filings can only be read from the LLP’s record on MCA master data.',
      },
    };
  }

  if (!input.includes('-')) {
    if (/^[A-Za-z]{3}[0-9]{4}$/.test(input)) {
      errors.push('Missing the hyphen — an LLPIN is written as AAA-1234. Add a hyphen after the three letters.');
    } else {
      errors.push('An LLPIN is 3 letters, a hyphen and 4 digits — for example AAA-1234. Yours does not match that shape.');
    }
  } else if (input.length !== 8) {
    errors.push(
      'An LLPIN is 8 characters including the hyphen (AAA-1234). Yours has ' + input.length + '.'
    );
  } else {
    const parts = input.split('-');
    if (parts.length !== 2) {
      errors.push('An LLPIN has exactly one hyphen — AAA-1234.');
    } else {
      if (!/^[A-Z]{3}$/.test(parts[0])) {
        errors.push('The part before the hyphen must be exactly 3 letters. Yours is "' + parts[0] + '".');
      }
      if (!/^[0-9]{4}$/.test(parts[1])) {
        errors.push('The part after the hyphen must be exactly 4 digits. Yours is "' + parts[1] + '".');
      }
    }
  }
  // The suffixed form (AAA-1234/LLP) is claimed by one source but appears
  // in no MCA material we could find, so it is not accepted — and we say
  // so, instead of silently rejecting it.
  if (input.includes('/')) {
    errors.push('Remove the /LLP or /FLC suffix — the standard LLPIN is 7 characters (AAA-1234), with no suffix.');
  }

  return { kind: 'llp', valid: false, errors };
}

// ── One line, and a whole paste ────────────────────────────────────────────

// Looks like an LLPIN (or an LLPIN typed without its hyphen)? Anything
// short with a hyphen is routed to the LLPIN checker; a long hyphenated
// string is a CIN with a stray hyphen in it, so it goes to the CIN checker
// (which will report the wrong length). A 7-character 3-letters-then-
// 4-digits string is an LLPIN missing its hyphen.
function looksLikeLlpIn(input) {
  if (input.includes('-') && input.length < 21) return true;
  if (/^[A-Za-z]{3}[0-9]{4}$/.test(input)) return true;
  return false;
}

function parseLine(rawLine) {
  const input = rawLine.trim();
  if (input === '') {
    return { input: rawLine, skipped: true };
  }
  const result = looksLikeLlpIn(input) ? checkLlpIn(input) : checkCin(input);
  return { input, skipped: false, ...result };
}

function checkLines(text) {
  const lines = String(text == null ? '' : text).split(/\r\n|\r|\n/);
  const results = [];
  let skipped = 0;
  for (const line of lines) {
    const r = parseLine(line);
    if (r.skipped) {
      skipped += 1;
    } else {
      results.push(r);
    }
  }
  const summary = {
    total: results.length,
    valid: results.filter((r) => r.valid).length,
    invalid: results.filter((r) => !r.valid).length,
    companies: results.filter((r) => r.valid && r.kind === 'company').length,
    llps: results.filter((r) => r.valid && r.kind === 'llp').length,
    skippedEmptyLines: skipped,
  };
  return { results, summary };
}

const api = {
  STATE_CODES,
  CLASS_CODES,
  MIN_YEAR,
  currentYear,
  checkCin,
  checkLlpIn,
  parseLine,
  checkLines,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
}
if (typeof window !== 'undefined') {
  window.CinChecker = api;
}
