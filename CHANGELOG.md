# Changelog

All notable changes to this project are listed here.

## 0.9.5 - 2026-12-03

- Full code lists from HL7 Terminology (THO) 7.5.0, the current code
  lists of HL7 (CC0). Under a code list, a button such as "Show all 384
  codes" shows every code of the table with its meaning, sorted by code.
  The code of the message is marked, also when it is not in the short
  list. A long list
  has a box "Find a code or meaning", a count of the codes shown, and
  scrolls in its own box, so the panel does not jump. A table without a
  short list shows the button alone, for example "Show all 57 codes of
  HL7 table 0371". For a user-defined table the button says "codes HL7
  suggests". The button shows only when HL7 Terminology has more codes
  than the short list.
  - A note says that HL7 Terminology is the list of HL7 for all v2
    versions, so it can have codes that are not in the version of the
    message. A line names the source and its license.
  - On the Arabic page the meanings stay in English, left to right, as
    HL7 Terminology gives them, with a line that says so.
  - Five meanings end with a short note about the status of the code
    in HL7 Terminology. The tool shows no code status, so these notes
    are left out.
  - The list works with the keyboard and with screen readers, on phones
    and from right to left.
- The full lists are a second script file of the page (about 31 kB
  gzip). The page loads it from its own site, and only the first time a
  user opens a full list. The Content Security Policy did not change: the
  page still loads nothing from other sites and cannot send data.
- The calm hint "This code is not in HL7 table ... (v2.9)" and the check
  C2 now cover 50 HL7 tables instead of 20. For 49 of them the tool uses
  the HL7 Terminology list, for example 0003 (event type), 0076 (message
  type), 0354 (message structure), 0119 (order control) and 0487
  (specimen type). Each of these lists holds every code of the HL7 v2.9
  table (checked against the v2.9 standard text), so the hint stays true.
  Table 0136 (yes or no) keeps its own complete list.
- No "not in the table" hint when part 3 of a coded value (the name of
  the coding system) names another system than the HL7 table, for
  example `L` for a local code instead of `HL70487`. No such hint either
  for message types and trigger events that start with `Z`, because they
  are for local use.
- New explanations for four segments, in English and Arabic: `MSA`
  (message acknowledgment), `NTE` (notes and comments: a note for the
  segment above it), `SPM` (specimen) and `TQ1` (timing and quantity).
  - Their field names, data types and repeat rules come from HL7's v2-to-
    FHIR project, checked against HL7 v2.9. Corrected: the names of
    `NTE-1` and `SPM-2`. Added, because the source did not have them:
    `SPM-33`, `SPM-34` and `SPM-35`.
  - The fields that HL7 v2.9 withdrew (`MSA-3`, `MSA-5` and `MSA-6`) say
    "withdrawn in v2.9".
  - New component names for the data type `RPT` (repeat pattern, in
    `TQ1-3`), and the tables of its components.
  - The message checks now check the fields of these segments. They no
    longer get the note "The tool does not check this segment yet".
  - Short code lists with every v2.9 code for the tables 0008
    (acknowledgment code), 0105 (source of comment), 0364 (comment type),
    0472, 0491, 0492, 0494, 0520 and 0527.
- Two new made-up samples in the group "Lab orders and results": "Lab
  order with specimen, timing and a note (OML^O21, v2.9)" and
  "Acknowledgment of the lab order (ACK^O21, v2.9)". The message checks
  find no problems in them.
- `MSH-13` (sequence number): the text now says that the receiver
  repeats the number of each message it accepts in `MSA-4`, as HL7 v2.9
  says. Only after a restart with 0 does `MSA-4` hold the number the
  receiver expects next. Before, the text said that `MSA-4` always holds
  the next expected number.
- Texts: the rule C2 and the line "Not checked yet" of the message checks
  say which codes the tool checks now. The rule G2 names the 14 explained
  segments. New meanings of the data types FT (formatted text), RPT
  (repeat pattern) and TM (time).
- Credits: HL7 Terminology, with its attribution line, in the Credits
  page (NOTICE), LICENSES.md, the README and the README of the field
  dictionary.
- New script `packages/core/scripts/build-terminology.mjs` (`npm run
  build:terminology -w packages/core`) builds the code list files from the
  THO package. How to rebuild: [docs/development.md](docs/development.md).
- The English page now downloads about 25.7 kB more on the first visit
  (204 kB instead of 178 kB, gzip): about 14.5 kB for the four segments
  and about 11 kB for the code lists in the page (the codes for the hints
  and the counts) and the full list feature. In a test with a CPU four
  times slower, the page needs a few milliseconds more to run its script.
  The other times stayed within their normal spread.
- Tests for all of this: the files from HL7 Terminology, the hints and
  the coding system rule, the new segments and samples, and in the
  browser the full lists (loaded only when opened, filter, keyboard), the
  hint and the new segments, in English and Arabic, on wide screens and
  phones.

## 0.9.4 - 2026-12-03

- The page now says in three places that its field names, data types and
  repeat rules follow HL7 v2.9:
  - A small "Reference: HL7 v2.9" label in the message information bar,
    next to "Explain as version".
  - One line under the message view when the message is explained as an
    older version. With Auto it says, for example, "This message says
    v2.5.1. Names, data types and repeat rules below follow HL7 v2.9. In
    older versions some of them differ." When you pick a version, it
    starts with "You chose v2.4." There is no line for v2.9, for a newer
    version or for an unknown version.
  - A small "v2.9" mark beside the data type of a field or a component, in
    the field list and in the explanation panel. Screen readers read it as
    "Data type in HL7 v2.9". There is no mark for the data types CE, TS,
    TQ and SPS, which v2.9 no longer has (for example `ORC-7`), and none
    for their components.
- These replace three older notes: the note in the message information
  bar, the note after the field list and the note under component names
  in the explanation panel.
- New sample "Lesson 1: patient admission (ADT^A01)": a short v2.5.1
  admission with `MSH`, `EVN`, `PID` and `PV1`. It is the first sample, in
  a new group "Lessons" at the top of the list. The message checks find no
  problems in it.
- A "Learn with InfoGleam" box with links to a free lesson, the course and
  InfoGleam services is built, but it does not show yet. The links are
  still empty, and the box shows only the links that are set. How to see
  it while you work on the page: [docs/development.md](docs/development.md).
  The build check fails if the preview links get into the build.
- The English page downloads less: it no longer downloads the Arabic font
  (about 49 kB, about a fifth of what the page downloads). The language
  button, the only Arabic word on the English page, now uses the system
  font. The Arabic page still uses Noto Sans Arabic.
- Tests for the new label, line and mark, the lesson sample, the links box
  and the font, in English and Arabic, on wide screens and phones. The web
  unit tests now use the Svelte plugin, so a test can render a small
  component.
- A clicked component now shows its own code table, with the code of the
  message marked. For example, `MSH-9.2` shows HL7 table 0003 (event type)
  with `A01` marked, `MSH-9.3` shows table 0354 (message structure) with
  `ADT_A01` marked, and `PID-3.5`, `PID-13.2` and `PID-13.3` show the
  tables 0203, 0201 and 0202. Before, a component showed the list of its
  field, for example table 0076 for `MSH-9.2`. A component without a table
  now shows no list.
- New short code lists for the tables 0061, 0190, 0200, 0201, 0202, 0203,
  0207, 0301, 0354, 0444 and 0465, in English and Arabic. A field and a
  component with the same table share one list.
- The caption of a code list now says what kind of table it is in HL7
  v2.9: "Common codes from HL7 table 0003" (HL7 defines the codes), "Codes
  HL7 suggests for user-defined table 0004" (each site may use its own
  codes; for example the tables 0001, 0004 and 0069), or, for a table
  defined outside HL7, its source and no list, for example "Table 0399:
  ISO 3166 country codes with three letters".
- Calm hints about codes, in the explanation panel and as notes in the
  message checks (new checks C1 and C2):
  - a country code with two letters, for example `US` in `PID-11.6`. HL7
    v2.9 uses the three-letter ISO 3166 codes (table 0399), for example
    `USA`.
  - a code that is not in a small HL7 table whose codes the tool all
    knows, for example table 0201 in `PID-13.2`.

  They follow HL7 v2.9, so they show for every version. There is no hint
  for an empty value or `""`, and none for a user-defined table.
- Fields that HL7 v2.9 withdrew (50 fields of the 10 explained segments,
  for example `PID-13` and `OBR-15`) now show "withdrawn in v2.9" instead
  of the "v2.9" mark beside the data type.
- `OBX-5`: the parts of a coded value now get the names of the data type
  in `OBX-2`, for example `OBX-5.1` Identifier when `OBX-2` is `CWE`.
- Text fixes, so that each sentence is true for HL7 v2.9 and adds nothing
  about older versions:
  - `MSH-11`, `MSH-18`, `PID-5`, `PID-7`, `PV1-2`, `PV1-10`, `PV1-19`,
    `AL1-4` and `DG1-1` now say "in v2.9" where a fact belongs to v2.9.
    `AL1-4` and `DG1-2` lost a part that depends on the version.
  - `PID-13` and `NK1-5` now describe the telephone number of v2.9
    (component 1, the number as text, is withdrawn in v2.9), with the new
    example `^PRN^PH^^1^555^5550100`.
  - `OBR-15` no longer lists its parts; the message view names them.
  - The code C of `OBR-25` now reads "Correction to results (in v2.9:
    corrected, final)".
  - `PID-11`, `NK1-4`, `NK1-32` and `ORC-22` name the country table 0399
    (three letters, for example USA).
  - The "Why?" text of the `MSH-2` check (S2) now agrees with its sentence
    about v2.7.
- `MSH-9`: the code list now has `ORM` (order message, deprecated in
  v2.9), so the message information bar gives `ORM^O01` messages a
  meaning. `MFN` was taken out, to keep the list at 12 codes.
- Nine codes that HL7 v2.9 keeps only for backward compatibility now say
  so, for example `NET` (email address) in table 0201 and `GUID` in table
  0301.
- The README and SECURITY.md no longer say that the tool is in early
  development.
- Tests for all of this, in English and Arabic, on wide screens and
  phones.

## 0.9.3 - 2026-11-23

- Explanation panel: the fixed example at the end of a field explanation
  now says "Sample value (not from your message)". Before, it said only
  "Example", and it was easy to take it for a value of the message.

## 0.9.2 - 2026-11-23

- Mirth/OIE paths fixed. Checked in Mirth Connect 4.5.2 itself (its HL7 v2
  to XML converter and its JavaScript engine):
  - When a segment or a field appears more than once, the first one now
    gets `[0]`, for example `msg['PID']['PID.3'][0]['PID.3.1']` and
    `msg['OBX'][0]['OBX.5']['OBX.5.1']`. Without it, Mirth returns the
    values of all of them together.
  - A field with one plain value now ends with its component 1, for
    example `msg['PID']['PID.8']['PID.8.1']`, because Mirth always stores
    a field value as component 1.
- New test with three made-up messages: every path in the field list must
  match the path that was run in Mirth.
- Position labels such as `PID-3[2].4.1` stay on one line.
- Core: `fieldPath()` takes the new options `segmentCount`,
  `repetitionCount` and `singleValue`. Parsed segments have `count`.
- Masking covers more patient fields: `PID-2`, `PID-4`, `PID-6`, `PID-9`,
  `PID-18`, `PID-20`, `PID-21`, `PID-23` and `PID-29`; `NK1-6`, `NK1-12`,
  `NK1-16`, `NK1-26`, `NK1-30` to `NK1-33`, `NK1-37`, `NK1-38`, `NK1-40`
  and `NK1-41`; `PV1-19` and `PV1-50` (visit numbers); and `MRG-1` to
  `MRG-7` (the earlier IDs and name in a merge message). For an ID, only
  the ID number (component 1) is replaced. A birth place becomes `MASKED`.
- The message after masking now says that only fields in `PID`, `NK1`,
  `PV1` and `MRG` are masked, and that free text (for example `OBX-5` and
  `NTE`) and other segments (for example `PD1`, `GT1`, `IN1` and
  Z-segments) are not.
- A second click on **Mask patient data** keeps the marks on the masked
  fields and says "Already masked." Before, it removed the marks and said
  "No fields were masked."
- Lines that start with spaces or tabs, for example in a message copied
  from an email, are now read as their segment. Before, the spaces were
  part of the segment name, and an `MSH` line with spaces lost its
  delimiters. A new note in the message checks (S8) names each such line,
  because some receiving systems may not read it. (Mirth 4.5.2 skips
  the spaces too.)
- Several MLLP-framed messages in one text: frame characters at the start
  or the end of a line are skipped too. So each `MSH` is read as `MSH`,
  and the note about more than one message (S7) shows.
- A message on one line, with its segment ends written as the text `\r` or
  `\n` (as in JSON or database logs), gets a hint under the summary line
  with a **Fix the segment ends** button. The button changes them into
  real segment ends in the text box and explains the message again. The
  page never changes the text on its own.
- Find a field: Arabic-Indic digits work too, for example `PID-٣` finds
  `PID-3`.
- Parse then rebuild still gives back the exact text, with the spaces and
  frame characters. Core: parsed segments have `before` (the skipped text
  at the start of the line), `frame.mllp` is also true for MLLP characters
  at the start or the end of a line, the new check `S8`, and `MASK_RULES`
  has `PV1` and `MRG`.

## 0.9.1 - 2026-11-12

- Header: the InfoGleam symbol and a new "InfoGleam website" link next to
  the language button go to https://infogleam.com/ in a new tab, so the
  message stays in the tool. The tool's name still goes to the main page
  of the tool.

## 0.9.0 - 2026-11-12

First public release.

- Project structure: core package (MPL-2.0) and web page (AGPL-3.0-only).
- Core: parse and rebuild HL7 v2 messages (CR, LF and CRLF), position labels
  and Mirth/OIE paths, masking of common patient fields.
- Web page: explain a message, load a sample, mask patient data, copy the
  masked message, copy Mirth paths, English and Arabic text.
- Made-up sample messages: ADT^A01 and ORU^R01.
- New name: InfoGleam Message Explainer. HL7® is not part of the name.
  Packages are now `@infogleam/message-explainer-core` and
  `@infogleam/message-explainer-web`. The page path is
  `/tools/message-explainer/`.
- Field list from the HL7 Version 2 to FHIR project (Apache-2.0) and our own
  English and Arabic explanations for MSH, EVN, PID, PV1, NK1, ORC, OBR, OBX,
  AL1 and DG1.
- Core: `getSegmentDoc()`, `getFieldDoc()`, `messageVersion()`,
  `compareVersions()`, `versionSupport()` and `fieldVersionWarning()`.
- Web page: message type and version bar, segment titles and summaries,
  field names, usage labels and an explanation panel for each field, with
  version notes, advice from real projects, examples and table codes.
- Web page: Credits page, source code link and HL7's trademark notice in the
  footer.
- Masking now also covers `PID-40` (phone and email, v2.7 and later).
- Made-up sample messages for HL7 v2.2, v2.3, v2.4, v2.5.1, v2.7 and v2.8.
- Message view: the message in colour, one segment per line, with the exact
  characters. Point at a part to see its position and name. Click a field,
  component or sub-component, or use the keyboard, to open its explanation.
- Explanation panel next to the message on wide screens, and a sheet from
  the bottom on narrow screens, with the value, the data type, a Copy Mirth
  path button and the field explanation.
- Component names (for example `PID-5.1` Family Name) from the HL7 Version
  2 to FHIR project's data type tables (Apache-2.0). Core:
  `getComponentDoc()` and `getDataTypeDoc()`, and a script that rebuilds
  the data.
- Field list: components folded under their field, a small copy button for
  Mirth paths, a card layout on phones, and a search box for positions and
  English or Arabic names. Core: `matchesSearch()` and
  `parsePositionQuery()`.
- First screen: three short steps, a "Try a sample" button, Open file and
  drag and drop (read in the browser only), explain on paste and with
  Ctrl+Enter, and a short privacy line.
- InfoGleam symbol in the header and as the tab icon, and the InfoGleam
  colours in light and dark mode. All text passes WCAG AA contrast.
- Arabic text uses Noto Sans Arabic (SIL Open Font License 1.1), bundled
  with the page.
- Long messages (hundreds of segments) stay fast: tables are built when
  they come near the screen.
- Version mode: **Explain as version** next to the version label (Auto from
  `MSH-12`, or 2.3 to 2.9). The "added in" warnings, the warnings for table
  codes and the message checks follow the chosen version. The panel shows
  the data type with a short meaning.
- An optional data file for the field facts of each version from 2.3 to
  2.9 (`hl7-field-history.json`: name, data type, optionality and repeat
  limit). The code works with and without it. Core: `getFieldVersion()`,
  `getFieldHistory()`, `HISTORY_VERSIONS`, `HAS_FIELD_HISTORY`,
  `hasFieldFacts()`, `LATEST_VERSION`, `dataTypeKind()`; `getFieldDoc()`
  and `getComponentDoc()` take an optional version, and
  `FieldDoc.factsVersion` says which version the name and data type are
  from.
- Data fixes after checking the HL7 v2.9 tables: field names with footnote
  marks or a missing space, the v2.9 names and data types of `ORC-4` and
  `ORC-9`, some required and repeat rules, the data types of a few
  withdrawn fields, and the component data types of `EIP` and `RI`. Both
  data files list their corrections.
- Version notes fixed where they disagreed with the HL7 tables (`OBR-29`,
  `OBX-12`, `ORC-4`, `PV1-50`, `PID-35`).
- When the field facts give a field the general data type `CM`, the panel
  shows the part names of the named data type that HL7 gave the field
  later, with a note.
- More tests: data rules for all dictionary files, every field in every
  version, English and Arabic texts that agree, thousands of random
  messages for the parser and the mask, sample rules, unit tests for the
  page logic and texts, a build check (security policy, no network code)
  and browser tests of the built page with Playwright (`npm run test:e2e`).
- A second check against the HL7 tables found and fixed: `OBR-55` Action
  Code (new in v2.9) was missing; the parts of data type `SPS` had old
  names and data types.
- Explanations corrected after the same check: order rules that apply only
  up to v2.6 (`PID-5`, `PID-11`, `NK1-2`, `NK1-4`, `NK1-30`, `NK1-32`,
  `DG1-16`), the coding system rule of `DG1-3` (from v2.6), a new version
  note for `DG1-15` and `EVN-5`, the meaning of code `X` in `OBR-25`, code
  dates in `OBX-11` and `ORC-35`, the `ORM` status in the `MSH-9` tip, and
  version 2.9 in the `MSH-12` codes.
- Message checks: a summary line under the version bar and a list of the
  places where the message does not follow the HL7 rules of the version
  used, in three levels (problem, differs from HL7, note). The checks cover
  the message structure, the version in `MSH-12`, the fields of the ten
  explained segments (past the end, required but empty, repeats; with the
  field facts of older versions also added later, withdrawn and backward
  compatibility only) and the form of `DT`, `TS`, `DTM`, `TM`, `NM` and `SI`
  values. Each item has a "Why?" with the rule and its place in the HL7
  standard, marks in the message view and the field list, a level filter
  and a "Copy the list" button. The list never holds values from the
  message. The parse warnings above the message moved into this list.
  Core: `checkMessage()` and `checkValueFormat()`.
- Parser: a byte order mark (BOM) at the start, and the MLLP frame
  characters (vertical tab at the start, file separator at the end), are
  skipped and kept, so parse then rebuild still gives the exact text. Such
  a message no longer gets the "no MSH" problem. The summary line says when
  these characters were found. Core: `ParsedMessage.frame`.
- Table codes can have an end version (`until`). `OBX-2` codes `CE` and
  `TS` exist only up to v2.5.1. The code table shows "Until v2.5.1", marks
  the code when the version in use is later, and warns when the message
  holds such a code. Core: `fieldVersionWarning()` can return `removed`.
- Licenses and name: README, LICENSES.md, NOTICE and the dictionary README
  now say that HL7 International owns the HL7 v2 standard, and that this
  project's licenses cover only its own work in the data files that hold
  facts from the standard. HL7 is no longer in the page title, and the
  English tagline is now a sentence ("A tool that explains HL7® v2
  messages").
- In this edition the field history file is empty. Field names, data types
  and repeat rules are shown as in HL7 v2.9 for every version, and a short
  note near the version bar says so when another version is used. The page
  shows no version history list and no "withdrawn" tags. The field checks
  run for v2.9 only; for another version the checks panel says so, and the
  other checks still run. Core: `FIELD_CHECKS` and `STATUS_CHECKS`; the
  check result lists the checks that did not run.
- A made-up v2.9 sample, `ADT^A04` (register a patient), with two mistakes
  on purpose to show the field checks: `PID-7` is not a real date and the
  required field `PV1-2` is empty. Apart from these two, it follows HL7
  v2.9.
- First screen: one place for samples. The "Try a sample" and "Load
  sample" buttons are gone. A sample list with a visible label ("No message
  at hand? Try a sample:") is under the action buttons, in two groups
  (patient admission and registration, lab orders and results). Choosing a
  sample loads and explains it at once. When the box holds the user's own
  text, the page asks first (Replace or Cancel). The sample names now say
  what the message is first, then the type and version. **Mask patient
  data** and **Copy masked message** show only when the box holds a
  message. A shorter text box hint and a new intro line. The tip about
  dropping a file is next to the Ctrl+Enter tip, on wide screens only. On a
  phone, **Explain** is as wide as the screen.
