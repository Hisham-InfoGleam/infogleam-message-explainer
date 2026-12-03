# Development

## Requirements

- Node.js 20 or later
- npm (the project uses npm workspaces)

## Project layout

| Folder | What it is | License |
| --- | --- | --- |
| `packages/core` | HL7 v2 parsing, rebuilding, masking, paths, versions and the field dictionary. No UI and no network code. | MPL-2.0 (`hl7-fields.json` and `hl7-datatypes.json`: Apache-2.0; `hl7-terminology-codes.json` and `hl7-terminology.json`: CC0, from HL7 Terminology; see NOTICE) |
| `apps/web` | The web page (Svelte 5 + Vite + TypeScript). | AGPL-3.0-only |
| `samples` | Made-up HL7 messages for tests and the page. | MPL-2.0 |
| `brand` | The InfoGleam symbol files used by the page. | All rights reserved (see `brand/README.md`) |
| `docs` | Usage, development and legal pages. | |

## Commands

Run these from the project root:

```sh
npm install          # install packages
npm test             # run the unit tests of core and the web page (Vitest)
npm run check        # type checks (tsc and svelte-check)
npm run dev -w apps/web   # start the dev server
npm run build        # build core and the web page, then check the build
npm run test:e2e     # build, then run the browser tests (Playwright)
```

The built page is in `apps/web/dist`. It is built for the path
`/tools/message-explainer/` (see `base` in `apps/web/vite.config.ts`).

## Tests

There are three kinds of tests.

**Unit tests** (`npm test`). They are fast and need no browser.

| Command | What it runs |
| --- | --- |
| `npm test` | All unit tests of core and the web page. |
| `npm test -w packages/core` | The core tests in `packages/core/test`. |
| `npm test -w apps/web` | The web page tests in `apps/web/test`. |
| `npm test -w packages/core -- fuzz` | Only the test files with "fuzz" in the name. |

The core tests check:

- `data-integrity.test.ts`: rules for all files in `src/dictionary`. For
  example: every field has an explanation (and a history, when the field
  history file has fields), every data type is known, and the code values
  in the explanations are unique.
- `history.test.ts`: the field history file and `getFieldDoc()` with a
  version, with and without fields in the file.
- `version-matrix.test.ts`: every field in every version from 2.3 to 2.9,
  and bad versions such as `2.2` or `abc`.
- `version-detection.test.ts`: the version in `MSH-12`, in many forms.
- `bilingual.test.ts`: the English and Arabic explanations (and the code
  lists and sources in `v29-reference.json`) have the same codes, numbers,
  field ids, versions and table numbers.
- `tables.test.ts`: `v29-reference.json` (a v2.9 type for every table that
  the tool shows, the short and the complete lists, the sources, the
  component tables and the withdrawn fields), and `getTableDoc()`,
  `partTable()`, `codeHint()`, `codingSystemOf()` and `fieldCodeHints()`.
- `terminology.test.ts`: the two files made from HL7 Terminology (source,
  license, attribution, tables, clean displays, the hint lists) and
  `fullListSize()`, `hintCodes()` and `loadFullList()`.
- `fuzz.test.ts`: thousands of random made-up messages for the parser, the
  rebuild, the mask and the paths. `random-message.ts` builds them from a
  seed, so each run checks the same messages. A failing check names its
  seed.
- `parse-edge.test.ts`: odd input, such as an empty message, a BOM or MLLP
  characters, several MLLP-framed messages in one text, and lines that
  start with spaces or tabs.
- `mask.test.ts`: every masked field with its fake value, the fields that
  stay, and the samples after masking.
- `sample-rules.test.ts`: each sample follows the rules of its HL7 version,
  and its data is clearly made up.
- `checks.test.ts`: the message checks (`checkMessage()`). For each check, a
  made-up message that triggers it and one that does not, in the versions
  where its rule changes, and the samples (no problem and no difference in
  their own version). The field checks use v2.9, and the checks that did
  not run are tested too. `check-messages.ts` builds the clean test
  messages.
- `checks-matrix.test.ts`: every field of every explained segment gives
  exactly one finding for its rule. With the field history, in every
  version (an empty required field, a filled withdrawn or
  backward-compatibility field, a field added later). Without it, each
  required field of v2.9, and no field finding in other versions.
- `checks-random.test.ts`: the checks on the 2,500 random messages never
  throw, point to positions that exist and hold no message values; and a
  message with 3,000 segments is checked in less than 0.2 seconds.

The web tests check the code in `apps/web/src/lib` and the texts in
`apps/web/src/i18n`. `checks.test.ts` checks the message check sentences
in English and Arabic, the folding rule, the marks and the copied list.
`samples.test.ts` checks the sample list: every sample in one of the
groups, lessons first, the order (lessons by number, the other groups by
version), the sample names, and the rule for when the page asks before a
sample replaces the text in the box (`isOwnText()`).
`segment-ends.test.ts` checks how the page finds segment ends written as
the text `\r` or `\n`, and how it changes them into real ones.
`versions.test.ts` checks the version choice, the line under the message
view (`referenceLine()`), the **v2.9** mark beside a data type
(`typeMarkVersion()`) and the text "withdrawn in v2.9"
(`showsWithdrawn()`). `codes.test.ts` checks the caption of a code list by
the table type, the code list of a clicked component, the calm hints
about codes (also the coding system of a part, `partSystem()`) and when
the page offers a full list (`offersFullList()`). `i18n.test.ts` also
checks that the rule G2 names every explained segment and that the texts
of the full lists have the right placeholders. `links.test.ts` renders the links box with the
server side of Svelte (the Svelte plugin in `vitest.config.ts`): no box
without links, and the right attributes with links.
`npm run check` also type checks these tests.

**Build check** (part of `npm run build`). After `vite build`,
`apps/web/scripts/check-build.mjs` checks that `dist/index.html` has the
Content Security Policy from `vite.config.ts`, that no built file holds
network code (`fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` or
`EventSource`), and that no built file holds the made-up links of the
links box preview (`#lesson`, `#course`, `#services`). The build fails if
a check fails. The build has two script files: the page itself and the
full code lists (`assets/hl7-terminology-<hash>.js`, see
[Code lists from HL7 Terminology](#code-lists-from-hl7-terminology)). The
check reads both.

**Browser tests** (`npm run test:e2e`). This command builds the page,
starts `vite preview` on port 4175 and tests the built page in a real
browser with Playwright. Only the build has the security policy, so the
tests never use the dev server. The tests are in `apps/web/e2e`. They
check, for example: the page sends no data, the first screen, the sample
list and the question before a sample replaces the user's text, the
version choice, search, Arabic, masking and copying, the keyboard, phone,
tablet and desktop sizes in light and dark mode (with the contrast of the
first screen's texts), and a message with 3,000 segments.
`checks.spec.ts` tests the message checks: the summary and the list, the
marks, a version change, the texts for checks that did not run, Arabic, a
phone, the copied list and the network. `codes.spec.ts` tests the code
table of a clicked component, the captions by table type, the calm hints
about codes (also for the HL7 tables that use HL7 Terminology), the full
lists (loaded only when opened, the marked code, the filter, the
keyboard), the text "withdrawn in v2.9", the texts that state v2.9 facts
and the segments `MSA`, `NTE`, `SPM` and `TQ1`, in English and Arabic, on
a wide screen and a phone. `privacy.spec.ts` also opens a full list: the
second script file must come from the same site. Like the unit
tests, the browser tests hold with and without fields in the field
history file.

The tests use a browser that is already installed. They do not download
one. Settings:

| Setting | Default | What it does |
| --- | --- | --- |
| `E2E_BROWSER_CHANNEL` | `msedge` | The browser: `msedge`, `chrome`, or `chromium` (the browser that `npx playwright install chromium` downloads, for example on Linux). |
| `E2E_PORT` | `4175` | The port of the preview server. |
| `E2E_BIG_MESSAGE_MS` | `15000` | The longest time, in milliseconds, to explain the big message. |

To run only some browser tests on a page that is already built:

```sh
npm run test:e2e -w apps/web -- -g "search"
```

To try the built page locally:

```sh
npm run preview -w apps/web
```

## Sample files

The files in `samples/` use a single CR between segments, like real HL7.
`.gitattributes` marks `*.hl7` as `-text`, so git never changes these line
endings. Some editors show CR-only files as one long line. That is normal.

Only use made-up data. See CONTRIBUTING.md.

Each sample has a test case in `packages/core/test/samples.test.ts`. The
test fails if a new file in `samples/` has no test case.

The page lists the samples in `apps/web/src/lib/samples.ts`. A new sample
also needs:

- a place in one of the groups of `SAMPLE_GROUPS`: lessons (by lesson
  number), patient admission and registration, or lab orders and results
  (the last two in version order);
- a name in `en.json` and `ar.json`: plain words first, then the type and
  the version, for example `Patient admit (ADT^A01, v2.3)`. A lesson
  sample is named after its lesson, without the version, for example
  `Lesson 1: patient admission (ADT^A01)`, and its file name starts with
  `lessonN-`.

`apps/web/test/samples.test.ts` checks both.

A lesson sample holds the message of its lesson word for word, so its
names can look like real names. They are still made up. In
`packages/core/test/sample-rules.test.ts`, `LESSON_WORDS` lists each such
word for the file, so no other word can slip in. The other made-up data
rules (phone numbers, emails, ID numbers) still apply to it.

| File | HL7 version | What it shows |
| --- | --- | --- |
| `lesson1-adt-a01.hl7` | 2.5.1 | Lesson 1: a short patient admission (`ADT^A01`) with `MSH`, `EVN`, `PID` and `PV1`. No problems in the message checks. |
| `v22-adt-a01.hl7` | 2.2 | An older version. The page shows a note. |
| `v23-adt-a01.hl7` | 2.3 | `MSH-9` with two components, `EVN-1`, `PID-2`, `PID-13`. `EVN-7` (added in v2.4) is filled on purpose, to show the version warning. |
| `v24-orm-o01.hl7` | 2.4 | An order with the priority in `ORC-7` and `OBR-27`. |
| `adt-a01.hl7` | 2.5.1 | A patient admit. |
| `oru-r01.hl7` | 2.5.1 | A lab result with a note (`NTE`). |
| `v251-oru-r01.hl7` | 2.5.1 | `OBR-14`, `OBR-15` and `OBX-8` flags. |
| `v27-oru-r01.hl7` | 2.7 | The truncation character in `MSH-2` (`^~\&#`) and coded values with text. |
| `v28-adt-a08.hl7` | 2.8 | Phone and email in `PID-40`. |
| `v29-adt-a04.hl7` | 2.9 | A patient registration (`ADT^A04`) with two mistakes on purpose, to show the field checks: `PID-7` is not a real date (31 February), and the required field `PV1-2` is empty. Apart from these two, the message follows HL7 v2.9. |
| `v29-oml-o21.hl7` | 2.9 | A lab order (`OML^O21`) with `ORC`, `TQ1` (timing), `OBR`, `NTE` (a note on the order) and `SPM` (the specimen). `MSH-15` asks for an accept acknowledgment. No problems in the message checks. |
| `v29-ack-o21.hl7` | 2.9 | The accept acknowledgment of that order (`ACK^O21^ACK`): `MSA-1` is `CA`, and `MSA-2` holds `MSH-10` of the order. No problems in the message checks. |

## Field dictionary

`packages/core/src/dictionary/` holds the field list (`hl7-fields.json`), the
component names of the data types (`hl7-datatypes.json`), an optional file
for the field facts of each version (`hl7-field-history.json`), one
explanation file per segment (`explanations/<SEG>.json`) and the HL7 v2.9
facts that the tool adds (`v29-reference.json`: table types, component
tables, short code lists and withdrawn fields), and the code lists from
HL7 Terminology (`hl7-terminology-codes.json` and `hl7-terminology.json`).
`npm run build:datatypes -w packages/core` rebuilds `hl7-datatypes.json` from
HL7's source files. `npm run build:terminology -w packages/core` rebuilds
the two HL7 Terminology files (see
[Code lists from HL7 Terminology](#code-lists-from-hl7-terminology)).
`packages/core/test/dictionary.test.ts` checks the shape and length of every
explanation, and `version-notes.test.ts` checks the version numbers in the
version notes. See the README in that folder for sources and licenses.

### The field history file

`hl7-field-history.json` can hold, for each field, the name, data type,
optionality and repeat limit in each version from 2.3 to 2.9. It is empty in
this edition (no fields). The code works with and without fields in it:

- `HAS_FIELD_HISTORY` (in `packages/core/src/history.ts`) is true when the
  file has fields.
- `hasFieldFacts(version)` says whether the tool has the field facts of a
  version. Without fields in the file, that is v2.9 only, from
  `hl7-fields.json`.
- `getFieldDoc(segment, field, version)` then gives the v2.9 name, data type
  and repeat rule, with `factsVersion: "2.9"`. Whether the field exists in
  the version comes from the explanation (`since`). The page always shows
  the label "Reference: HL7 v2.9" in the message information. When it
  shows the v2.9 facts for an older version, it also shows one line under
  the message view (`referenceLine()` in `apps/web/src/lib/versions.ts`).
  With fields in the file, the names follow the version itself, so there
  is no line.
- The panel shows a small mark such as "v2.9" beside a data type
  (`typeMarkVersion()`): the version of the field facts for a field, and
  v2.9 (the data type list) for a component. There is no mark when the
  tool cannot name the version: for the data types that v2.9 no longer has
  (`CE`, `TS`, `TQ` and `SPS`, listed in `OLDER_TYPES`) and their parts,
  and for a field that the tool knows is withdrawn (the field list keeps
  the data type of an older version for it).
- A field that HL7 v2.9 withdrew has `withdrawnInLatest: true` in
  `getFieldDoc()` (the list `withdrawn` in `v29-reference.json`). When the
  panel shows the v2.9 facts, such a field gets no mark, and its panel
  shows the text "withdrawn in v2.9" instead (`showsWithdrawn()`). Its
  components get no mark either.
- The field checks (F and D) run only for a version with field facts. For
  v2.9 without the file, the checks that need to know whether a field is
  withdrawn, not used or kept for backward compatibility (F3, F4, F5) do not
  run. The check result lists the checks that did not run (`skipped`).

Tests that need fields in the file run only when it has them
(`it.runIf(HAS_FIELD_HISTORY)`), and tests of the empty file run only when
it is empty. So `npm test` passes in both cases.

### Code tables

`packages/core/src/tables.ts` reads `v29-reference.json`. Everything in it
follows HL7 v2.9, whatever the message version:

- `getTableDoc(table)`: the v2.9 type of a table (`HL7`, `User`,
  `External` or `HL7-EXT`), whether its list holds every v2.9 code
  (`complete`), the short code list and, for an External table, its
  source. There is one list per table number: a table without a list in
  the file uses the list of the first field with that table.
- `partTable(segment, field, comp, sub?)`: the table of one part, by the
  v2.9 data types. Component 1 of a coded field (`CWE`, `CNE`, `CE`), an
  `HD` field or a field with a primitive data type has the field's table.
  Another component has the table of its data type, for example `PID-3.5`
  (`CX.5`) has 0203. For `OBX-5` in a parsed OBX segment, the data type in
  `OBX-2` is used.
- `codeHint(table, code, system?)` and `fieldCodeHints(segment, field)`:
  the calm hints. `two-letters` is a country code with two letters (table
  0399). `not-in-table` is a code that is not in the list of an HL7 table
  whose codes the tool all knows: the HL7 Terminology list of a table in
  `HINT_TABLES` (see below), or else a short list with `complete: true`.
  There is no hint for an empty value or `""`, and never a `not-in-table`
  hint for a `User`, `External` or `HL7-EXT` table. There is no
  `not-in-table` hint when the coding system (`system`, from
  `codingSystemOf()`: component 3 of a `CWE`, `CNE` or `CE` value, or
  sub-component 3 inside a component) is filled and is not `HL7` plus the
  table number, for example `HL70487`. Codes that start with `Z` in the
  tables 0003 and 0076 are for local use and get no hint.

The message checks C1 (two letters) and C2 (not in the table) use
`fieldCodeHints()`. Both are notes. They run for every version and without
one, because their sentences name v2.9.

On the page, `apps/web/src/lib/codes.ts` gives the caption of a list by
the table type (`tableCaption()`), the code list of a clicked component
(`partCodes()`), the hints of the field panel (`fieldHints()`) and whether
to offer a full list (`offersFullList()`). `CodeTable.svelte` draws a code
list, and `FullCodeList.svelte` the button and the full list.

### Code lists from HL7 Terminology

HL7 Terminology (THO) is the current set of code lists of HL7, published
under CC0. It has one list per v2 table for all v2 versions, so a list can
hold codes that are not in v2.9 or not in an older version. The script
`packages/core/scripts/build-terminology.mjs` makes two files from the THO
package 7.5.0:

- `hl7-terminology-codes.json`: the number of codes of each table, and
  every code of the HL7 tables in `HINT_TABLES` (the tables that get the
  "not in table" hint). It is small (about 7 kB gzip) and part of the main
  script file.
- `hl7-terminology.json`: the codes and English displays of the 94 tables
  that the tool shows and THO has (HL7, user-defined and HL7-EXT tables;
  never External tables). `loadFullList()` in
  `packages/core/src/terminology.ts` loads it with a dynamic `import()`.
  So Vite makes it a second script file (about 31 kB gzip), and the page
  loads it from the same site the first time a user opens a full list.

The script uses only the code and the display of each code. A display is
trimmed and repeated spaces are collapsed. A few displays end with a note
about the status of the code, for example "(for backward compatibility
only)". The tool shows no code status, so the script removes these notes
(`STATUS_NOTES`) and stops if a display still has one. Nothing else
changes. The codes of each table are sorted by code, with numbers in
number order (A2 before A10). A list whose copyright line is not the
usual THO line is left out, and the script says so (table 0005).

`HINT_TABLES` lists the HL7 tables whose THO list holds every code of the
v2.9 table. Each one was checked against the HL7 v2.9 standard text
(chapter 2C). A code that is not in such a list is then not in the v2.9
table either, so the hint "not in HL7 table ... (v2.9)" stays true. The
script stops when a table in `HINT_TABLES` is not an HL7 table or has no
THO list.

To rebuild the two files:

1. Download https://terminology.hl7.org/7.5.0/package.tgz.
2. Check its SHA-256. It must be
   `c54ebe534cd3f2474459eaed68e54c34f09b003766605b19e5552db376f2cc42`
   (`sha256sum package.tgz`, or `Get-FileHash package.tgz` in PowerShell).
3. Unpack it into a new, empty folder outside the repository, for example
   `mkdir tho && tar -xzf package.tgz -C tho`. This makes the folder
   `tho/package`.
4. From the repository root, run
   `node packages/core/scripts/build-terminology.mjs <full path of tho/package>`
   (or `npm run build:terminology -w packages/core -- <full path>`).

The script reads only local files and makes no network calls. It stops
when the package is not `hl7.terminology` 7.5.0 with the license
`CC0-1.0`. For a newer THO version, change `SOURCE` in the script and
check every table in `HINT_TABLES` again against the v2.9 text.

The dictionary is bundled into the page (about 197 kB of gzip-compressed
JavaScript in total, with the code). The full code lists are not in it.
If the page grows past about 250 kB gzip, load the explanation files per
segment with `import()`, like the full lists. The Arabic
font adds two font files (about 100 kB together) that the browser loads only
when it shows Arabic text. The language button on the English page is the
one Arabic word there, so it uses the system font (`button.lang-btn` in
`app.css`). This way the English page loads no font file. A browser test in
`e2e/app.spec.ts` checks this.

## The links box

The page can show a small box "Learn with InfoGleam" with links to a free
lesson, the full course and the InfoGleam integration services. The
addresses are in `LEARN_LINKS` in `apps/web/src/lib/site.ts`. They are
empty for now, so the page shows no box. When some are set, the box shows
only those. Each link opens a new tab (`rel="noopener noreferrer"`), like
the link to the InfoGleam website. On wide screens the box is at the end of
the explanation column. On narrow screens, and before a message is
explained, it is at the end of the page, above the footer.

To see the box before the pages exist, start the dev server with the
preview switch. It fills the links with made-up addresses on the page
itself (`#lesson`, `#course` and `#services`):

```sh
VITE_PREVIEW_LINKS=1 npm run dev -w apps/web
```

In Windows PowerShell: `$env:VITE_PREVIEW_LINKS = '1'; npm run dev -w apps/web`.

The switch works only on the dev server. The build check fails if a built
file holds one of these made-up addresses.

## Content Security Policy

The production build adds this `<meta>` tag to `index.html`:

```text
default-src 'self'; connect-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'
```

- `connect-src 'none'` stops the page from sending data to any server.
- `default-src 'self'` also covers scripts: the page may run only its own
  script files from its own site. The second script file with the full
  code lists comes from the same site, so the policy allows it.
- `style-src 'unsafe-inline'` is allowed for styles only. Scripts are never
  inline.
- The dev server does not get this tag, because hot reload needs a
  websocket connection.

When you host the page, also send the policy as an HTTP header. A header
can add `frame-ancestors`, which a `<meta>` tag cannot. Example for Nginx:

```nginx
location /tools/message-explainer/ {
    add_header Content-Security-Policy "default-src 'self'; connect-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer" always;
}
```

If you change the policy, change it in `apps/web/vite.config.ts` and here.

## Source file headers

Every source file starts with a license line and a copyright line.

- In `packages/core`: `SPDX-License-Identifier: MPL-2.0`
- In `apps/web`: `SPDX-License-Identifier: AGPL-3.0-only`
