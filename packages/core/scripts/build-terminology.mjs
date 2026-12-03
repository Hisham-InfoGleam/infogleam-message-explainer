// SPDX-License-Identifier: MPL-2.0
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// Builds two files in src/dictionary/ from HL7 Terminology (THO), the code
// lists that HL7 publishes under CC0-1.0:
// - hl7-terminology-codes.json: the codes of the HL7 tables that get the
//   calm "not in table" hint (HINT_TABLES), and the number of codes of each
//   table in the second file. The core imports it, so it comes with the
//   page.
// - hl7-terminology.json: every code with its English display, for each
//   table that the tool shows and THO has. The web page loads it only when
//   a user opens a full list.
//
// Source: the THO package hl7.terminology 7.5.0 (package.tgz, see SOURCE).
// Only the code and the display of each concept are used. A display is
// trimmed and repeated spaces are collapsed. A few displays end with a note
// about the status of the code; the tool shows no code status, so these
// notes are removed (STATUS_NOTES). Nothing else is changed. The codes of
// each table are sorted by code, with numbers in number order (A2 before
// A10), so a long list is easy to scan.
//
// Usage, from the repository root:
//   node packages/core/scripts/build-terminology.mjs <folder>
// where <folder> is the "package" folder of the unpacked package.tgz. Check
// the sha256 of package.tgz before you unpack it (see docs/development.md).
// The script reads only local files and makes no network calls.
//
// The tables are the keys of "tables" in v29-reference.json: every table
// that the tool shows. A table is included when its type is HL7, User or
// HL7-EXT and the package has CodeSystem-v2-NNNN.json for it. External
// tables are never included: other organizations define those codes.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE = {
  name: 'HL7 Terminology (THO)',
  package: 'hl7.terminology',
  version: '7.5.0',
  url: 'https://terminology.hl7.org/7.5.0/package.tgz',
  sha256: 'c54ebe534cd3f2474459eaed68e54c34f09b003766605b19e5552db376f2cc42',
};
const LICENSE = 'CC0-1.0';

// The copyright line of the THO code systems. A code system with another
// line is left out and reported.
const ATTRIBUTION =
  'This material derives from the HL7 Terminology (THO). THO is copyright ©1989+ Health Level Seven International and is made available under the CC0 designation. For more licensing information see: https://terminology.hl7.org/license.html';

// HL7 tables whose THO list is used for the calm "not in table" hint. Each
// list was checked against the HL7 v2.9 standard text (chapter 2C): it holds
// every code that v2.9 lists for the table. THO may have more codes than
// v2.9, so a code that is not in the THO list is not in the v2.9 table
// either. An HL7 table that is not here gets no hint from THO.
const HINT_TABLES = [
  '0003', '0008', '0038', '0061', '0065', '0074', '0076', '0080', '0085', '0103',
  '0104', '0105', '0119', '0121', '0123', '0124', '0155', '0163', '0190', '0200',
  '0201', '0202', '0203', '0206', '0207', '0211', '0224', '0225', '0301', '0354',
  '0356', '0371', '0444', '0465', '0472', '0482', '0483', '0487', '0488', '0490',
  '0494', '0520', '0527', '0528', '0728', '0731', '0909', '0936', '0937',
];

const TYPES = new Set(['HL7', 'User', 'HL7-EXT']);

const REFERENCE_FILE = fileURLToPath(new URL('../src/dictionary/v29-reference.json', import.meta.url));
const CODES_FILE = fileURLToPath(new URL('../src/dictionary/hl7-terminology-codes.json', import.meta.url));
const FULL_FILE = fileURLToPath(new URL('../src/dictionary/hl7-terminology.json', import.meta.url));

function stop(message) {
  console.error(`Stopped: ${message}`);
  process.exit(1);
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    stop(`cannot read ${path}: ${e.message}`);
  }
}

/** Trim a display and collapse repeated spaces (also line breaks and tabs). */
function cleanDisplay(display) {
  return typeof display === 'string' ? display.replace(/\s+/g, ' ').trim() : '';
}

// Notes about the status of a code at the end of a few displays, for example
// "(for backward compatibility only)". The tool shows no code status, so
// they are removed. If a display still has such a note afterwards, the
// script stops, so a new note is seen and handled by hand.
const STATUS_NOTES = [
  /\s*\((?:retained )?for backward compatibility only\)/gi,
  /\s*\(replaced by [^)]+\)/gi,
  /\s*\(deprecated\)/gi,
  /\s+Deprecated\..*$/,
];
const STATUS_WORDS = /backward compatib|deprecat|retained only|replaced by/i;
const statusRemoved = [];

/** A display without its status note. */
function withoutStatus(table, code, display) {
  let out = display;
  for (const note of STATUS_NOTES) out = out.replace(note, '');
  if (out !== display) statusRemoved.push(`${table} ${code}`);
  if (STATUS_WORDS.test(out)) stop(`the display of ${table} ${code} still has a status note: ${out}`);
  return out;
}

/** The code and display of every concept, in the order of the file (nested concepts after their parent). */
function concepts(list, out = []) {
  for (const c of list ?? []) {
    out.push([c.code, cleanDisplay(c.display)]);
    concepts(c.concept, out);
  }
  return out;
}

/**
 * Compare two codes: runs of digits by their number (2 before 10), other
 * text by its characters. The same order on every computer.
 */
function byCode([a], [b]) {
  const pa = a.match(/\d+|\D+/g) ?? [];
  const pb = b.match(/\d+|\D+/g) ?? [];
  for (let i = 0; i < Math.min(pa.length, pb.length); i++) {
    const x = pa[i];
    const y = pb[i];
    if (/^\d/.test(x) && /^\d/.test(y)) {
      const d = Number(x) - Number(y) || x.length - y.length;
      if (d !== 0) return d;
    } else if (x !== y) {
      return x < y ? -1 : 1;
    }
  }
  return pa.length - pb.length || (a < b ? -1 : a > b ? 1 : 0);
}

const folder = process.argv[2];
if (!folder) stop('give the path of the "package" folder of the unpacked package.tgz');

const pkg = readJson(join(folder, 'package.json'));
if (pkg.name !== SOURCE.package || pkg.version !== SOURCE.version || pkg.license !== LICENSE) {
  stop(`expected ${SOURCE.package} ${SOURCE.version} (${LICENSE}), found ${pkg.name} ${pkg.version} (${pkg.license})`);
}

const reference = readJson(REFERENCE_FILE);
const tables = {};
const files = ['package/package.json'];
const skipped = [];
const notChecked = [];

for (const table of Object.keys(reference.tables).sort()) {
  const type = reference.tables[table].type;
  if (!TYPES.has(type)) continue;
  const name = `CodeSystem-v2-${table}.json`;
  const path = join(folder, name);
  if (!existsSync(path)) continue;
  const cs = readJson(path);
  if (cs.resourceType !== 'CodeSystem') stop(`${name} is not a CodeSystem`);
  if (cs.copyright !== ATTRIBUTION) {
    skipped.push(`${table} (${type}): ${name} has another copyright line`);
    continue;
  }
  const list = concepts(cs.concept).map(([code, display]) => [code, withoutStatus(table, code, display)]);
  if (list.length === 0) stop(`${name} has no codes`);
  const seen = new Set();
  for (const [code] of list) {
    // Codes are used as they are, so they must be clean already.
    if (typeof code !== 'string' || code === '' || code !== code.trim()) stop(`${name} has the code ${JSON.stringify(code)}`);
    if (seen.has(code)) stop(`${name} has the code ${code} twice`);
    seen.add(code);
  }
  tables[table] = [...list].sort(byCode);
  files.push(`package/${name}`);
  if (type === 'HL7' && !HINT_TABLES.includes(table)) notChecked.push(table);
}

for (const table of HINT_TABLES) {
  if (reference.tables[table]?.type !== 'HL7') stop(`hint table ${table} is not an HL7 table in v29-reference.json`);
  if (!tables[table]) stop(`hint table ${table} has no THO list`);
}

const source = { ...SOURCE, files };
const counts = Object.fromEntries(Object.entries(tables).map(([table, list]) => [table, list.length]));
const codes = Object.fromEntries(HINT_TABLES.map((table) => [table, tables[table].map(([code]) => code)]));

const json = (value) => JSON.stringify(value);

/** The shared head of both files, one key per line. */
function head(about) {
  return [
    `  "about": ${json(about)},`,
    '  "source": {',
    ...Object.entries(SOURCE).map(([key, value]) => `    ${json(key)}: ${json(value)},`),
    '    "files": [',
    files.map((f) => `      ${json(f)}`).join(',\n'),
    '    ]',
    '  },',
    `  "license": ${json(LICENSE)},`,
    `  "attribution": ${json(ATTRIBUTION)},`,
  ];
}

const codesText = [
  '{',
  ...head(
    'Codes of HL7 tables from HL7 Terminology (THO) 7.5.0, made by scripts/build-terminology.mjs. "codes": every code of the HL7 tables that get the "not in table" hint. "counts": the number of codes of each table in hl7-terminology.json. Do not edit by hand.',
  ),
  '  "counts": {',
  Object.entries(counts).map(([table, n]) => `    ${json(table)}: ${n}`).join(',\n'),
  '  },',
  '  "codes": {',
  Object.entries(codes).map(([table, list]) => `    ${json(table)}: ${json(list)}`).join(',\n'),
  '  }',
  '}',
  '',
].join('\n');

const fullText = [
  '{',
  ...head(
    'Codes of HL7 tables with their English displays, from HL7 Terminology (THO) 7.5.0, made by scripts/build-terminology.mjs. Each code is [code, display], sorted by code. Do not edit by hand.',
  ),
  '  "tables": {',
  Object.entries(tables)
    .map(([table, list]) => `    ${json(table)}: [\n${list.map((pair) => `      ${json(pair)}`).join(',\n')}\n    ]`)
    .join(',\n'),
  '  }',
  '}',
  '',
].join('\n');

writeFileSync(CODES_FILE, codesText);
writeFileSync(FULL_FILE, fullText);

const byType = {};
for (const table of Object.keys(tables)) {
  const type = reference.tables[table].type;
  byType[type] = (byType[type] ?? 0) + 1;
}
console.log(
  `Wrote ${Object.keys(tables).length} tables (${Object.entries(byType).map(([t, n]) => `${t} ${n}`).join(', ')}), ` +
    `${Object.values(counts).reduce((a, b) => a + b, 0)} codes; hint codes for ${HINT_TABLES.length} HL7 tables.`,
);
for (const line of skipped) console.log(`Skipped ${line}.`);
if (statusRemoved.length > 0) console.log(`Removed the status note from ${statusRemoved.length} displays: ${statusRemoved.join(', ')}.`);
if (notChecked.length > 0) console.log(`HL7 tables with a THO list that get no hint (not checked against v2.9): ${notChecked.join(', ')}.`);
