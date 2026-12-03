# Field dictionary

This folder holds the data the tool uses to describe HL7 v2 segments and fields.

| File or folder | What it holds | Source and license |
| --- | --- | --- |
| `hl7-fields.json` | Field number, name, data type and repeat rule for each field | HL7 Version 2 to FHIR project, © HL7 International, Apache License 2.0 ([LICENSE-Apache-2.0.txt](LICENSE-Apache-2.0.txt), [NOTICE](../../../../NOTICE)) |
| `hl7-datatypes.json` | Name, data type and repeat rule of each component of the data types that the fields use (for example `XPN.1` Family Name) | HL7 Version 2 to FHIR project (folder `mappings/datatypes`), © HL7 International, Apache License 2.0 ([LICENSE-Apache-2.0.txt](LICENSE-Apache-2.0.txt), [NOTICE](../../../../NOTICE)) |
| `hl7-field-history.json` | Optional: for each field, the name, data type, optionality and repeat limit in each version from 2.3 to 2.9. Empty in this edition | This project, MPL-2.0 |
| `explanations/` | One file per segment with short explanations in English and Arabic | Written for this project in our own words, MPL-2.0 |
| `v29-reference.json` | Facts of HL7 v2.9 that the tool adds: the type of each code table it shows, the table of each component, short lists of common codes for some component tables, and the fields that v2.9 withdrew | This project, MPL-2.0. Checked in the HL7 v2.9 chapters 2A and 2C and the segment attribute tables; the meanings are in our own words |
| `hl7-terminology-codes.json` | Made by `../../scripts/build-terminology.mjs`. `counts`: the number of codes of each table in `hl7-terminology.json`. `codes`: every code of the HL7 tables that get the "not in table" hint. It is small and part of the page | HL7 Terminology (THO) 7.5.0, © 1989+ Health Level Seven International, CC0 1.0 ([NOTICE](../../../../NOTICE), https://terminology.hl7.org/license.html) |
| `hl7-terminology.json` | Made by the same script. The codes and English displays of the tables that the tool shows and THO has (HL7, user-defined and HL7-EXT tables; never External). The web page loads it as a second file of the page, from the same site, the first time a user opens a full list | HL7 Terminology (THO) 7.5.0, © 1989+ Health Level Seven International, CC0 1.0 ([NOTICE](../../../../NOTICE), https://terminology.hl7.org/license.html) |

`hl7-fields.json` follows HL7 v2.9. Older versions (2.3 to 2.8.2) use the
same field numbers, but some fields have other names, data types or
required and repeat rules. `hl7-field-history.json` can list these
differences. It is empty in this edition, so the tool shows the v2.9 facts
for every version and says so on the page.

The explanations are not copied from the HL7 standard. Code values for HL7
tables come from HL7 Terminology (THO), which is CC0. This material derives from the HL7 Terminology (THO). THO is copyright ©1989+ Health Level Seven International and is made available under the CC0 designation. For more licensing information see: https://terminology.hl7.org/license.html

Each code value in `values` has `code`, `en` and `ar`, and two optional
version keys:

- `since`: the first HL7 version with the code, for example `"2.6"`.
  Leave it out when the code is as old as the field.
- `until`: the last HL7 version with the code, for example `"2.5.1"`.
  Later versions do not have it. Leave it out when v2.9 still has the code.

For example, HL7 table 0125 (OBX-2) has the codes `CE` and `TS` up to
v2.5.1, so they have `"until": "2.5.1"`. Both keys must be versions from
2.3 to 2.9, and not before the field exists. `until` must not be before
`since`. The page warns when a message holds a code that its version does
not have.

The code in `../dictionary.ts` merges both sources: `getFieldDoc()` and
`getSegmentDoc()` return the name, data type and repeat rule from
`hl7-fields.json` together with the explanation.

## Field history

`hl7-field-history.json` has the keys `about`, `versions` (2.3 to 2.9),
`sources` and `fields`. In this edition `sources` and `fields` are empty.

The file can store, for each field, only the changes. The first entry of a
field has its name, data type, optionality (`opt`: R required, O optional,
C conditional, B kept for backward compatibility only, W withdrawn, X not
used) and repeat limit (`max`) in the first version that has the field.
Each later entry has only what changed in that version. The shape of an
entry, with made-up values:

```json
"ZZZ-1": [
  { "from": "2.3", "name": "Old Name", "dataType": "ST", "opt": "O", "max": 1 },
  { "from": "2.5", "name": "New Name" }
]
```

`getFieldVersion()` and `getFieldHistory()` in `../history.ts` read the file.
`HAS_FIELD_HISTORY` says whether it has fields, and `hasFieldFacts(version)`
whether the tool has the field facts of a version: every version with
fields in the file, otherwise only v2.9 (from `hl7-fields.json`).
`getFieldDoc(segment, field, version)` returns the explanation with the
name, data type and rules of that version when the file has them, and
otherwise the v2.9 ones. Its `factsVersion` says which version they are
from. Whether a field exists in a version then comes from the explanation
(`since`). `history.test.ts` checks both cases.

## Component names

Component names come from `hl7-datatypes.json`. `getComponentDoc()` in
`../datatypes.ts` finds them through the field's data type, then the
component's data type: `PID-3.4.1` is `CX.4` (data type `HD`), then `HD.1`
Namespace ID. With a version, the data type that `getFieldDoc()` gives for
that version is used. Component names are in English only and follow HL7
v2.9. Four data types are not in v2.9 (`CE`, `TS`, `TQ` and
`SPS`): their names follow the last version that has them. The file lists
in `missing` the data types that the
source does not have (for example `VID` in `MSH-12`); `dataTypeKind()` tells
whether the tool has names for a data type. To rebuild the file, run
`node packages/core/scripts/build-datatypes.mjs` from the repository root.

`OBX-5` has the data type `varies`: `OBX-2` names the data type of the
value. With a parsed OBX segment (not only the name `OBX`),
`getComponentDoc()` and `partNamesType()` use the data type in `OBX-2`, so
the parts of a coded value get the names of `CWE` or `CE`.

## Code tables

`v29-reference.json` has the keys `about`, `license`, `tables`,
`components` and `withdrawn`. All of it follows HL7 v2.9. It holds no facts
about older versions, so its code lists have no `since` or `until`.

- `tables`: one entry for each table number that the tool shows, for
  fields and for components. `type` is the type of the table in v2.9
  (chapter 2C):
  - `HL7`: HL7 defines the codes. Sites may add local codes.
  - `HL7-EXT`: HL7 defines the codes outside version 2. They work like an
    HL7 table.
  - `User`: each site defines its own codes. HL7 may suggest some.
  - `External`: another organization defines the codes. `source` names it
    in English and Arabic, and there is no list.

  `values` is a short list of common codes (at most 12), each with `code`,
  `en` and `ar`. `complete: true` means that the list holds every code of
  the v2.9 table.
- `components`: the table of each component of a data type (chapter 2A),
  for example `"XTN.2": "0201"`. `VID.1` and `VID.2` are there, although
  the tool has no names for `VID`.
- `withdrawn`: the fields that v2.9 withdrew (W in the segment attribute
  tables), for example `PID-13`. `getFieldDoc()` marks them with
  `withdrawnInLatest`.

There is one code list per table. A table without `values` in this file
uses the list of the first field with that table in the explanations. So a
field and a component with the same table show the same list, for example
`EVN-1` and `MSH-9.2` (table 0003). `getTableDoc()`, `partTable()`,
`codeHint()` and `fieldCodeHints()` in `../tables.ts` read the file, and
`../../test/tables.test.ts` checks it.

## Full lists from HL7 Terminology

HL7 Terminology (THO) is the current set of code lists of HL7. It has one
list per v2 table for all v2 versions, so a list can hold codes that are
not in v2.9 or not in an older version. `../../scripts/build-terminology.mjs`
makes `hl7-terminology-codes.json` and `hl7-terminology.json` from the THO
package. It uses only the code and the display of each code. The displays
stay in English, as THO gives them; the script only removes extra spaces
and line breaks, and the note about the status of a code at the end of a
few displays (the tool shows no code status). The codes of each table are
sorted by code, with numbers in number order (A2 before A10).

The script takes every table in `v29-reference.json` of type `HL7`, `User`
or `HL7-EXT` that has a THO list. It skips a list whose copyright line is
not the usual THO line, and says so. Table 0005 is skipped this way.

`HINT_TABLES` in the script lists the HL7 tables whose THO list holds every
code of the v2.9 table. Each one was checked against the HL7 v2.9 standard
text (chapter 2C). For these tables `codeHint()` uses the THO list. A code
that is not in the THO list is then not in the v2.9 table either, so the
hint "not in HL7 table ... (v2.9)" stays true. Other HL7 tables keep the
older rule: a hint only when the short list has `complete: true`.

`codeHint()` gives no "not in table" hint:

- for a table that is not an HL7 table (user-defined, HL7-EXT or
  External),
- for an empty value or `""`,
- when the coding system is filled and is not the HL7 name of the table.
  The coding system is component 3 of a CWE, CNE or CE value, or
  sub-component 3 of such a value inside a component (`codingSystemOf()`
  in `../tables.ts`). The HL7 name is `HL7` and the table number, for
  example `HL70487`,
- for a code that starts with `Z` in the tables 0003 (event type) and 0076
  (message type), because these codes are for local use.

`terminology.ts` reads both files: `fullListSize()`, `hintCodes()` and
`loadFullList()`. `loadFullList()` loads `hl7-terminology.json` with a
dynamic `import()`, so the web page gets it as a second file only when a
user opens a full list. `../../test/terminology.test.ts` checks both
files. How to rebuild them: "Code tables" in
[docs/development.md](../../../../docs/development.md).

HL7® is the registered trademark of Health Level Seven International and the
use does not constitute endorsement by HL7.
