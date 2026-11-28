# FileSure — CIN & LLPIN Checker

A single static web page that checks a pasted list of Indian company numbers
(CINs) and LLP numbers (LLPINs), one per line, and tells you what each one
means — listed or unlisted, state, year of incorporation, company type — or
exactly what is wrong with it, in plain words.

Built for FileSure's Tech Support & Operations internship assignment
("build a CIN checker"). No backend, no build step, no dependencies, no
sign-in, no cost. Everything runs in the visitor's browser: **no number you
paste ever leaves your device.**

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page: paste box, results, format reference. Loads `cin.js`. No external dependencies — works offline and from `file://`. |
| `cin.js` | The parser and all format tables. Shared by the page and the tests, so the page can never drift from what was tested. |
| `test.js` | Node test suite, no dependencies. Run with `node test.js`. |
| `.gitignore` | Nothing sensitive exists in this project; this only ignores OS/editor clutter. |

## What it does

- Paste CINs and LLPINs, one per line, and click **Check numbers**
  (or `Ctrl`/`Enter` inside the box).
- Each line comes back as **Valid** or **Invalid**, with the decoded fields
  for a valid CIN (listing status, industry code, state, year, company type,
  registration number) and a **specific reason** for each invalid line
  (wrong length, lowercase letters, a space inside the number, an unknown
  state code, a year in the future, an unknown class code, a missing hyphen
  in an LLPIN, …).
- A summary line counts valid / invalid / companies / LLPs, and notes how
  many empty lines were skipped (empty lines are never errors).
- **Try examples** fills in a mixed list — good numbers, bad numbers, an
  empty line — so a first-time visitor sees every behaviour at once.
- **Copy results** and **Download CSV** export the checked list.
- Empty input gives a friendly empty state, not an error dump.
- 500 lines check and render in well under a second (verified in tests).

## Example

`L17110MH1973PLC019786` decodes as:

| Field | Value |
| --- | --- |
| Listing status | **Listed** |
| Industry code | 17110 |
| State | Maharashtra (MH) |
| Year of incorporation | 1973 |
| Company type | Public Limited Company (PLC) |
| Registration number | 019786 |

`AAA-1234` is a valid LLPIN. An LLPIN carries no embedded details, so the
checker only confirms its shape — the LLP's name, partners and filings can
only be read from the LLP's record on MCA master data.

## Format reference (what was verified)

A CIN is 21 characters in six fixed segments:

| Characters | Meaning |
| --- | --- |
| 1 | Listing status — `L` listed, `U` unlisted |
| 2–6 | Industry (activity) code — 5 digits |
| 7–8 | State code — 2 letters |
| 9–12 | Year of incorporation — 4 digits |
| 13–15 | Company class code — 3 letters |
| 16–21 | Registration number — 6 digits |

Company class codes (corroborated across the sources below):

`PLC` Public Limited · `PTC` Private Limited · `OPC` One Person Company ·
`NPL` Not-for-profit (Section 8) · `GOI` Government of India company ·
`SGC` State Government company · `FLC` Financial Lease Company ·
`FTC` Subsidiary of a foreign company · `GAP` General Association (public) ·
`GAT` General Association (private) · `ULL` Unlimited Liability (public) ·
`ULT` Unlimited Liability (private)

State codes: the full 36-code mapping used by the checker (AN, AP, AR, AS,
BR, CH, CT, DN, DD, DL, GA, GJ, HR, HP, JK, JH, KA, KL, LD, MP, MH, MN, ML,
MZ, NL, OR, PY, PB, RJ, SK, TN, TG, TR, UP, UR, WB) is in `cin.js` and
matches the table in the Ofin Legal lookup. `DN` (Dadra & Nagar Haveli) and
`DD` (Daman & Diu) are kept separate because CINs issued before the two
union territories merged in January 2020 still carry them.

An LLPIN is 7 characters: 3 uppercase letters, a hyphen, 4 digits
(`AAA-1234`).

### Sources

- Ofin Legal, "CIN & LLPIN Lookup" (class codes, state codes, format;
  rules checked 20 Oct 2026, reviewed by Sagar Ruparelia) —
  https://ofinlegal.com/tools-calculators/cin-llpin-lookup/
- The Company Check, "CIN Number Explained" (Infosys example
  L85110KA1981PLC013115) —
  https://blog.thecompanycheck.com/company-wizard/company-registrations/cin-and-how-to-get-it/
- Muthoot Finance, "What Is CIN Number?" —
  https://www.muthootfinance.com/blog/what-is-cin-number-know-its-full-form-meaning-usage-and-decoding
- TaxGuru, "Understanding Corporate Identification Number (CIN)" —
  https://taxguru.in/company-law/understanding-corporate-identification-number-cin.html
- VakilSearch, "What Is a CIN Number in India and How Is It Issued? 2026" —
  https://vakilsearch.com/learn/cin-number-meaning-format-india/
- Bajaj Finserv, "What is a CIN?" — https://www.bajajfinserv.in/what-is-cin
- RegisterKaro, "CIN Number: Meaning, Full Form, Format & Examples (2026)" —
  https://cms.registerkaro.in/importance-of-cin-number-for-companies-in-india/
- IndiaFilings, "LLP Registration Number in India" (LLPIN `AAA-NNNN`) —
  https://www.indiafilings.com/llp-registration/registration-number
- Infyner, "What is LLPIN?" — https://www.infyner.com/research/what-is-llpin
- CorporateWalla, "CIN, LLPIN, GSTIN, PAN, TAN, DIN: What They Mean" —
  https://corporatewalla.com/blog/cin-llpin-gstin-pan-meaning
- MCA portal (for verifying a company's live record — this checker does not
  do that) — https://www.mca.gov.in/

### What could NOT be verified — stated plainly, not guessed

- **MCA has published no official CIN specification.** The tables above are
  the codes *as they appear on CINs MCA has issued*, per the sources. If a
  real CIN carries a code this checker does not know, the checker says so
  instead of guessing.
- **`GTC` is not a class code in any source found.** It appears nowhere in
  the class-code lists consulted, so the checker rejects it as unknown.
  (It was listed in the assignment brief as a "verify the full list" item —
  verification came back negative.)
- **Ladakh's state code.** No consulted source lists a Ladakh code
  (`LA` is plausible but unverified), so it is not in the table.
- **FLLPIN (foreign LLP) format.** Sources mention that foreign LLPs get an
  FLLPIN, but none gave the format, so it is not accepted.
- **A 10-character LLPIN variant** (`AAA-1234X/LLP`, check letter plus
  `/LLP` or `/FLC` suffix) is claimed by one source only
  (https://paperli.ai/what-is-llpin) and appears in no MCA material or other
  source found. The checker accepts only the standard 7-character form and
  tells the user why when it sees a suffix.
- **Industry code** is checked only as "5 digits". The NIC activity it
  stands for is not decoded — the full NIC list is not something this
  checker embeds, and an old company's code may no longer describe what it
  does today.
- **Year floor of 1900** is this checker's own sanity bound, not an MCA
  rule. The upper bound is the current year, computed at run time.
- **A clean result proves format only** — never that the company exists, is
  active, or is what it claims to be. Always confirm against MCA master data.

## Run locally

No install, no server required:

```
open index.html          # or double-click it — file:// works
```

Or serve it, if you prefer a URL:

```
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Run the tests

```
node test.js
```

94 checks, no dependencies. They cover the FileSure example CIN, every
class code, valid LLPINs, and the tricky invalid inputs: wrong length,
lowercase, internal spaces, bad state code, future year, year before 1900,
unknown class code (`GTC`), non-numeric segments, the letter-O-for-zero
typo, LLPIN without a hyphen, LLPIN with too many/few characters, the
suffixed LLPIN form, empty lines mixed into a paste, and a 500-line paste
(performance: under 1 second).

## Deploy to GitHub Pages (free)

1. Create a public repository (for example `filesure-cin-checker`) and push
   these files to its `main` branch.
2. In the repository: **Settings → Pages → Build and deployment → Deploy
   from a branch → `main`, `/(root)` → Save.**
3. The page is live at `https://<your-username>.github.io/filesure-cin-checker/`
   within a minute or two. Nothing else is needed — there is no build step.

## Build log — decisions, and real mistakes caught

- **Strict, not guessing.** Lowercase letters and spaces inside a number are
  reported as errors with the exact fix, instead of being silently
  "corrected". A checker that guesses can turn one company's number into
  another's. Leading/trailing whitespace from pasting is trimmed — that is
  paste hygiene, not guessing — and empty lines are skipped and counted,
  never treated as errors.
- **One parser, two consumers.** The parsing logic lives in `cin.js` and is
  used by both the page and the tests, so the page can never drift from
  what was tested.
- **Real bug caught — CIN/LLPIN routing.** After the first full test run
  passed (92/92), a review of the routing found that *any* string
  containing a hyphen was sent to the LLPIN checker. A CIN with a stray
  hyphen in it (`L17110MH1973-PLC019786`) was therefore reported as a
  malformed LLPIN instead of a wrong-length CIN. Fixed: a hyphenated string
  is routed to the LLPIN checker only when it is shorter than 21
  characters; otherwise it is judged as a CIN. A regression test for that
  exact input was added. Test run after the fix: 94/94.
- **Real slip caught — my own test expectation.** The page harness for
  "Try examples" first expected 8 valid results; the correct count is
  7 valid and 5 invalid, because one line in the example list is blank and
  is skipped. The page was right; the harness expectation was fixed.
- **Year bounds.** The year must be 1900–current year. The current year is
  computed at run time, so the checker does not go stale next January.
- **LLPIN has nothing to decode.** The page says so on every valid LLPIN
  result rather than inventing fields — an LLPIN is a shape check only.
