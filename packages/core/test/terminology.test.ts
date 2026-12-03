// SPDX-License-Identifier: MPL-2.0
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// Code lists from HL7 Terminology (terminology.ts and the two files that
// scripts/build-terminology.mjs makes): the source and license fields, the
// tables, the hint lists, and the lazy full lists.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  codeHint,
  DOCUMENTED_SEGMENTS,
  fullListSize,
  getFieldDoc,
  getSegmentDoc,
  getTableDoc,
  hintCodes,
  loadFullList,
  TERMINOLOGY_SOURCE,
} from '../src/index.js';

const dictDir = fileURLToPath(new URL('../src/dictionary/', import.meta.url));
const read = (name: string): unknown => JSON.parse(readFileSync(dictDir + name, 'utf8'));

interface Source {
  name: string;
  package: string;
  version: string;
  url: string;
  sha256: string;
  files: string[];
}
interface CodesFile {
  about: string;
  source: Source;
  license: string;
  attribution: string;
  counts: Record<string, number>;
  codes: Record<string, string[]>;
}
interface FullFile {
  about: string;
  source: Source;
  license: string;
  attribution: string;
  tables: Record<string, [string, string][]>;
}

const codesFile = read('hl7-terminology-codes.json') as CodesFile;
const fullFile = read('hl7-terminology.json') as FullFile;
const reference = read('v29-reference.json') as { tables: Record<string, { type: string }> };

const ATTRIBUTION =
  'This material derives from the HL7 Terminology (THO). THO is copyright ©1989+ Health Level Seven International and is made available under the CC0 designation. For more licensing information see: https://terminology.hl7.org/license.html';

/** The table list in HINT_TABLES of the builder. */
function builderHintTables(): string[] {
  const text = readFileSync(fileURLToPath(new URL('../scripts/build-terminology.mjs', import.meta.url)), 'utf8');
  const list = /const HINT_TABLES = \[([\s\S]*?)\];/.exec(text)?.[1] ?? '';
  return [...list.matchAll(/'(\d{4})'/g)].map((m) => m[1]!);
}

describe('the files made from HL7 Terminology', () => {
  it('say what they hold, their source and their license', () => {
    expect(Object.keys(codesFile)).toEqual(['about', 'source', 'license', 'attribution', 'counts', 'codes']);
    expect(Object.keys(fullFile)).toEqual(['about', 'source', 'license', 'attribution', 'tables']);
    for (const file of [codesFile, fullFile]) {
      expect(file.license).toBe('CC0-1.0');
      expect(file.attribution).toBe(ATTRIBUTION);
      expect(file.about).toContain('HL7 Terminology (THO) 7.5.0');
      expect(file.about).toContain('scripts/build-terminology.mjs');
      expect(file.source).toEqual({
        name: 'HL7 Terminology (THO)',
        package: 'hl7.terminology',
        version: '7.5.0',
        url: 'https://terminology.hl7.org/7.5.0/package.tgz',
        sha256: 'c54ebe534cd3f2474459eaed68e54c34f09b003766605b19e5552db376f2cc42',
        files: expect.any(Array),
      });
    }
    expect(codesFile.source).toEqual(fullFile.source);
    expect(TERMINOLOGY_SOURCE).toEqual({ name: 'HL7 Terminology (THO)', version: '7.5.0' });
  });

  it('name one file for each table, and the package file', () => {
    const tables = Object.keys(fullFile.tables);
    expect(fullFile.source.files).toEqual(['package/package.json', ...tables.map((t) => `package/CodeSystem-v2-${t}.json`)]);
  });

  it('hold tables that the tool shows, of type HL7, User or HL7-EXT, never External', () => {
    const tables = Object.keys(fullFile.tables);
    expect(tables).toEqual([...tables].sort());
    expect(tables.length).toBe(94);
    for (const table of tables) expect(['HL7', 'User', 'HL7-EXT'], table).toContain(reference.tables[table]?.type);
    const types = (type: string) => tables.filter((t) => reference.tables[t]?.type === type).length;
    expect([types('HL7'), types('User'), types('HL7-EXT')]).toEqual([49, 44, 1]);
    // External tables, tables without a THO list, and 0005 (another copyright line) are not there.
    for (const table of ['0399', '0340', '0952', '0125', '0136', '0078', '0005']) expect(tables, table).not.toContain(table);
  });

  it('keep each code once, with a clean display', () => {
    for (const [table, list] of Object.entries(fullFile.tables)) {
      expect(list.length, table).toBeGreaterThan(0);
      expect(new Set(list.map(([code]) => code)).size, table).toBe(list.length);
      for (const [code, display] of list) {
        expect(code, table).not.toBe('');
        expect(code.trim(), table).toBe(code);
        expect(display, `${table} ${code}`).toBe(display.replace(/\s+/g, ' ').trim());
        // The tool shows no code status, so no display keeps a status note.
        expect(display, `${table} ${code}`).not.toMatch(/backward compatib|deprecat|retained only|replaced by|as of v?2\./i);
      }
    }
    // Displays that had a status note keep the rest of their text.
    const displayOf = (table: string, code: string) => fullFile.tables[table]?.find(([c]) => c === code)?.[1];
    expect(displayOf('0076', 'MCF')).toBe('Delayed Acknowledgment');
    expect(displayOf('0085', 'S')).toBe('Partial results.');
    expect(displayOf('0396', 'ISOnnnn')).toBe('ISO Defined Codes where nnnn is the ISO table number.');
    // HL7 Terminology gives no display for a few codes of 0354.
    const empty = Object.entries(fullFile.tables).flatMap(([t, list]) => list.filter(([, d]) => d === '').map(([c]) => `${t} ${c}`));
    expect(empty.length).toBe(8);
    expect(empty.every((e) => e.startsWith('0354 '))).toBe(true);
  });

  it('sort the codes of each table by code, with numbers in number order', () => {
    const first = (table: string, n: number) => fullFile.tables[table]!.slice(0, n).map(([code]) => code);
    expect(first('0003', 3)).toEqual(['A01', 'A02', 'A03']);
    expect(first('0076', 3)).toEqual(['ACK', 'ADR', 'ADT']);
    expect(first('0104', 4)).toEqual(['2.0', '2.0D', '2.1', '2.2']);
    const codes = fullFile.tables['0104']!.map(([code]) => code);
    expect(codes.indexOf('2.8')).toBeLessThan(codes.indexOf('2.8.1'));
    expect(codes.indexOf('2.9')).toBeLessThan(codes.indexOf('2.10') === -1 ? Infinity : codes.indexOf('2.10'));
    for (const [table, list] of Object.entries(fullFile.tables)) {
      const numbers = list.map(([code]) => code).filter((code) => /^\d+$/.test(code));
      expect(numbers, table).toEqual([...numbers].sort((a, b) => Number(a) - Number(b) || a.length - b.length));
    }
  });

  it('count the codes of each full list', () => {
    expect(Object.keys(codesFile.counts)).toEqual(Object.keys(fullFile.tables));
    for (const [table, list] of Object.entries(fullFile.tables)) expect(codesFile.counts[table], table).toBe(list.length);
  });

  it('give the hint codes of the HL7 tables in the builder list, the same as the full lists', () => {
    const hint = Object.keys(codesFile.codes);
    expect(hint).toEqual(builderHintTables());
    expect(hint.length).toBe(49);
    // Every HL7 table with a THO list was checked against HL7 v2.9 and gets the hint.
    expect(hint).toEqual(Object.keys(fullFile.tables).filter((t) => reference.tables[t]?.type === 'HL7'));
    for (const table of hint) expect(codesFile.codes[table], table).toEqual(fullFile.tables[table]!.map(([code]) => code));
  });
});

describe('fullListSize and hintCodes', () => {
  it('give the size of a full list, or 0', () => {
    expect(fullListSize('0003')).toBe(384);
    expect(fullListSize('0076')).toBe(159);
    expect(fullListSize('0004')).toBe(9);
    expect(fullListSize('0396')).toBe(254);
    for (const table of ['0399', '0136', '0005', '9999', '__proto__', 'constructor', '']) expect(fullListSize(table), table).toBe(0);
  });

  it('give the codes of an HL7 table that gets the hint, and nothing for other tables', () => {
    expect(hintCodes('0003')?.has('A01')).toBe(true);
    expect(hintCodes('0003')?.size).toBe(384);
    expect(hintCodes('0003')).toBe(hintCodes('0003'));
    for (const table of ['0004', '0396', '0399', '0136', '9999', '__proto__']) expect(hintCodes(table), table).toBeUndefined();
  });

  it('know every code of the short lists of the hint tables', () => {
    // The short lists are written by hand. A code there that is not in the
    // HL7 Terminology list would get a hint from the tool itself.
    const lists: [string, string, string[]][] = [];
    for (const segment of DOCUMENTED_SEGMENTS) {
      for (let field = 1; field <= (getSegmentDoc(segment)?.fieldCount ?? 0); field++) {
        const doc = getFieldDoc(segment, field);
        if (doc?.table && doc.values) lists.push([`${segment}-${field}`, doc.table, doc.values.map((v) => v.code)]);
      }
    }
    for (const table of Object.keys(codesFile.codes)) {
      const values = getTableDoc(table)?.values;
      if (values) lists.push([`table ${table}`, table, values.map((v) => v.code)]);
    }
    let checked = 0;
    for (const [where, table, codes] of lists) {
      const known = hintCodes(table);
      if (!known) continue;
      for (const code of codes) expect(known.has(code), `${where}: ${code}`).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(30);
  });
});

describe('loadFullList', () => {
  it('loads every code with its English display, sorted by code', async () => {
    const list = await loadFullList('0008');
    expect(list?.map((c) => c.code)).toEqual(['AA', 'AE', 'AR', 'CA', 'CE', 'CR']);
    expect(list?.[0]?.display).toBe(fullFile.tables['0008']![0]![1]);
    expect((await loadFullList('0003'))?.length).toBe(384);
    expect((await loadFullList('0004'))?.length).toBe(9);
  });

  it('gives undefined for a table without a full list', async () => {
    for (const table of ['0399', '0136', '9999', '__proto__']) expect(await loadFullList(table), table).toBeUndefined();
  });

  it('marks the code of a message the same way as the hint: by the exact code', async () => {
    const list = (await loadFullList('0076')) ?? [];
    expect(list.some((c) => c.code === 'ADT')).toBe(true);
    expect(codeHint('0076', 'ADT')).toBeUndefined();
    expect(list.some((c) => c.code === 'adt')).toBe(false);
    expect(codeHint('0076', 'adt')).toBe('not-in-table');
  });
});
