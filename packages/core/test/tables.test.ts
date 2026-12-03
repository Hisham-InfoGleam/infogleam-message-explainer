// SPDX-License-Identifier: MPL-2.0
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// HL7 v2.9 code tables (tables.ts and dictionary/v29-reference.json): the
// type of each table the tool shows, the table of each component, the
// common codes of a table, and the calm hints about codes.

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  codeHint,
  codingSystemOf,
  COUNTRY_TABLE,
  DOCUMENTED_SEGMENTS,
  fieldCodeHints,
  getDataTypeDoc,
  getFieldDoc,
  getSegmentDoc,
  getTableDoc,
  MISSING_DATA_TYPES,
  parseMessage,
  partTable,
  TABLE_TYPES,
  type HL7Segment,
} from '../src/index.js';

const dictDir = fileURLToPath(new URL('../src/dictionary/', import.meta.url));

interface RawValue {
  code: string;
  en: string;
  ar: string;
}
interface Reference {
  about: string;
  license: string;
  tables: Record<string, { type: string; complete?: boolean; source?: { en: string; ar: string }; values?: RawValue[] }>;
  components: Record<string, string>;
  withdrawn: string[];
}

const reference = JSON.parse(readFileSync(dictDir + 'v29-reference.json', 'utf8')) as Reference;
const ARABIC = /[؀-ۿ]/;

/** Every field of the explained segments, with its doc (v2.9 facts). */
function allFields(): { segment: string; field: number; id: string; table?: string }[] {
  return DOCUMENTED_SEGMENTS.flatMap((segment) =>
    Array.from({ length: getSegmentDoc(segment)?.fieldCount ?? 0 }, (_, i) => {
      const doc = getFieldDoc(segment, i + 1)!;
      return { segment, field: i + 1, id: doc.id, ...(doc.table ? { table: doc.table } : {}) };
    }),
  );
}

/** Tables of the field list that HL7 v2.9 does not have (DG1-2 is withdrawn, and 0053 is gone). */
const NOT_IN_V29 = ['0053'];

describe('v29-reference.json', () => {
  it('says what it holds and its license', () => {
    expect(Object.keys(reference).sort()).toEqual(['about', 'components', 'license', 'tables', 'withdrawn']);
    expect(reference.license).toBe('MPL-2.0');
    expect(reference.about).toContain('HL7 v2.9');
    expect(reference.about).toContain('our own words');
  });

  it('gives every table a v2.9 type, in number order', () => {
    const numbers = Object.keys(reference.tables);
    expect(numbers).toEqual([...numbers].sort());
    for (const [table, raw] of Object.entries(reference.tables)) {
      expect(table, table).toMatch(/^\d{4}$/);
      expect(TABLE_TYPES, table).toContain(raw.type);
      for (const key of Object.keys(raw)) expect(['type', 'complete', 'source', 'values'], `${table}.${key}`).toContain(key);
      if (raw.complete !== undefined) expect(raw.complete, table).toBe(true);
    }
  });

  it('has a type for every table that the tool shows: fields and components', () => {
    const shown = new Set<string>();
    for (const f of allFields()) if (f.table) shown.add(f.table);
    for (const table of Object.values(reference.components)) shown.add(table);
    const missing = [...shown].filter((t) => getTableDoc(t) === undefined).sort();
    expect(missing).toEqual(NOT_IN_V29);
    // And no table that the tool does not show.
    for (const table of Object.keys(reference.tables)) expect(shown.has(table), table).toBe(true);
  });

  it('writes short code lists in our own words, in English and Arabic, without version tags', () => {
    for (const [table, raw] of Object.entries(reference.tables)) {
      if (!raw.values) continue;
      expect(raw.values.length, table).toBeGreaterThan(0);
      expect(raw.values.length, table).toBeLessThanOrEqual(12);
      expect(new Set(raw.values.map((v) => v.code)).size, table).toBe(raw.values.length);
      for (const v of raw.values) {
        // No since or until: the lists say nothing about older versions.
        expect(Object.keys(v).sort(), `${table} ${v.code}`).toEqual(['ar', 'code', 'en']);
        expect(v.en.trim(), `${table} ${v.code}`).not.toBe('');
        expect(ARABIC.test(v.ar), `${table} ${v.code}`).toBe(true);
        expect(ARABIC.test(v.en), `${table} ${v.code}`).toBe(false);
      }
      // A table with a list in an explanation file uses that list instead.
      const fieldList = allFields().find((f) => f.table === table && getFieldDoc(f.segment, f.field)?.values);
      expect(fieldList, table).toBeUndefined();
    }
  });

  it('names the outside source of each External table, and gives no list for it', () => {
    const external = Object.entries(reference.tables).filter(([, raw]) => raw.type === 'External');
    expect(external.map(([table]) => table)).toEqual(['0340', '0399', '0952']);
    for (const [table, raw] of external) {
      expect(raw.source?.en.trim(), table).toBeTruthy();
      expect(ARABIC.test(raw.source?.ar ?? ''), table).toBe(true);
      expect(raw.values, table).toBeUndefined();
    }
    expect(getTableDoc('0399')?.source?.en).toBe('ISO 3166 country codes with three letters');
    // Only External tables have a source.
    for (const [table, raw] of Object.entries(reference.tables)) if (raw.type !== 'External') expect(raw.source, table).toBeUndefined();
  });

  it('maps components of real data types to tables', () => {
    for (const [id, table] of Object.entries(reference.components)) {
      const [type, n] = id.split('.');
      expect(getTableDoc(table), `${id} ${table}`).toBeDefined();
      // The tool has no part names for VID (MSH-12), but its tables are known.
      if (MISSING_DATA_TYPES.includes(type!)) continue;
      const component = getDataTypeDoc(type!)?.components[Number(n) - 1];
      expect(component?.id, id).toBe(id);
    }
    expect(Object.keys(reference.components).filter((id) => MISSING_DATA_TYPES.includes(id.split('.')[0]!))).toEqual(['VID.1', 'VID.2']);
  });

  it('lists the fields that HL7 v2.9 withdrew, and only fields of the field list', () => {
    const ids = new Set(allFields().map((f) => f.id));
    expect(reference.withdrawn).toHaveLength(53);
    for (const id of reference.withdrawn) expect(ids.has(id), id).toBe(true);
    // The fields named in the corrections note of hl7-fields.json are among them.
    for (const id of ['PID-4', 'PID-20', 'OBR-6', 'OBR-14', 'OBR-15', 'AL1-6', 'DG1-2']) expect(reference.withdrawn, id).toContain(id);
  });
});

describe('the type of a table in HL7 v2.9', () => {
  it('has the types that chapter 2C gives', () => {
    const types: Record<string, string> = {
      // Component tables (chapter 2A).
      '0076': 'HL7', '0003': 'HL7', '0354': 'HL7', '0203': 'HL7', '0201': 'HL7', '0202': 'HL7',
      '0399': 'External', '0104': 'HL7', '0103': 'HL7', '0207': 'HL7', '0300': 'User', '0301': 'HL7',
      '0061': 'HL7', '0363': 'User', '0190': 'HL7', '0289': 'User', '0288': 'User', '0465': 'HL7',
      '0200': 'HL7', '0448': 'User', '0444': 'HL7', '0297': 'User', '0302': 'User', '0303': 'User',
      '0304': 'User', '0305': 'User', '0306': 'User', '0307': 'User', '0308': 'User', '0396': 'HL7-EXT',
      // Field tables that the page captioned as "HL7 table" before: user-defined.
      '0001': 'User', '0004': 'User', '0052': 'User', '0063': 'User', '0069': 'User', '0127': 'User',
      '0128': 'User', '0131': 'User',
    };
    for (const [table, type] of Object.entries(types)) expect(getTableDoc(table)?.type, table).toBe(type);
  });

  it('marks a list complete only when it holds every code of the v2.9 table', () => {
    const complete = Object.entries(reference.tables)
      .filter(([, raw]) => raw.complete)
      .map(([table, raw]) => `${raw.type} ${table}`);
    expect(complete.filter((t) => t.startsWith('HL7 ')).map((t) => t.slice(4))).toEqual([
      '0008', '0038', '0061', '0065', '0080', '0105', '0121', '0124', '0136', '0155', '0201', '0202', '0207', '0224',
      '0225', '0356', '0444', '0465', '0472', '0482', '0483', '0494', '0520', '0527', '0728', '0731',
    ]);
    expect(complete.filter((t) => t.startsWith('User ')).map((t) => t.slice(5))).toEqual([
      '0004', '0007', '0052', '0062', '0069', '0083', '0092', '0116', '0127', '0128', '0131', '0215', '0220', '0223',
      '0228', '0231', '0311', '0326', '0339', '0364', '0429', '0445', '0491', '0492',
    ]);
    // Small tables whose list is not complete: 0103 has N in v2.9 too, 0003 and 0354 are long.
    for (const table of ['0103', '0003', '0354', '0203', '0190', '0200', '0301']) expect(getTableDoc(table)?.complete, table).toBe(false);
  });
});

describe('getTableDoc', () => {
  it('gives the short lists of the component tables', () => {
    const codes = (table: string) => getTableDoc(table)?.values?.map((v) => v.code) ?? [];
    expect(codes('0354')).toEqual(expect.arrayContaining(['ADT_A01', 'ORU_R01', 'OML_O21', 'SIU_S12', 'DFT_P03', 'MDM_T01']));
    expect(codes('0203')).toEqual(expect.arrayContaining(['MR', 'PI', 'PT', 'AN', 'VN', 'SS', 'DL', 'NI', 'PPN']));
    expect(codes('0201')).toEqual(['PRN', 'ORN', 'WPN', 'VHN', 'ASN', 'EMR', 'NET', 'BPN', 'PRS']);
    expect(codes('0202')).toEqual(['PH', 'FX', 'MD', 'CP', 'SAT', 'BP', 'Internet', 'X.400', 'TDD', 'TTY']);
    expect(codes('0207')).toEqual(['A', 'R', 'I', 'T']);
    for (const table of ['0190', '0200', '0301', '0061', '0444', '0465']) expect(codes(table).length, table).toBeGreaterThan(0);
    for (const table of ['0201', '0202', '0207']) expect(getTableDoc(table)?.complete, table).toBe(true);
  });

  it('keeps one list per table: a component uses the list of a field with the same table', () => {
    expect(getTableDoc('0003')?.values).toBe(getFieldDoc('EVN', 1)?.values);
    expect(getTableDoc('0076')?.values).toBe(getFieldDoc('MSH', 9)?.values);
    expect(getTableDoc('0104')?.values).toBe(getFieldDoc('MSH', 12)?.values);
    expect(getTableDoc('0103')?.values).toBe(getFieldDoc('MSH', 11)?.values);
  });

  it('has no list for a table without one, and nothing for a table that v2.9 does not have', () => {
    expect(getTableDoc('0363')).toEqual({ table: '0363', type: 'User', complete: false });
    expect(getTableDoc('0053')).toBeUndefined();
    expect(getTableDoc('9999')).toBeUndefined();
    expect(getTableDoc('constructor')).toBeUndefined();
    expect(getTableDoc(undefined as unknown as string)).toBeUndefined();
  });
});

describe('partTable', () => {
  const cases: [string, number, number, number | undefined, string | undefined][] = [
    // MSH-9 (MSG): the message code, the event and the structure.
    ['MSH', 9, 1, undefined, '0076'],
    ['MSH', 9, 2, undefined, '0003'],
    ['MSH', 9, 3, undefined, '0354'],
    // MSH-11 (PT) and MSH-12 (VID).
    ['MSH', 11, 1, undefined, '0103'],
    ['MSH', 11, 2, undefined, '0207'],
    ['MSH', 12, 1, undefined, '0104'],
    ['MSH', 12, 2, undefined, COUNTRY_TABLE],
    ['MSH', 12, 2, 1, COUNTRY_TABLE],
    ['MSH', 12, 2, 2, undefined],
    // A field with a table: its own code. HD.1 of MSH-3 has the table of the field.
    ['MSH', 17, 1, undefined, COUNTRY_TABLE],
    ['MSH', 3, 1, undefined, '0361'],
    ['PID', 8, 1, undefined, '0001'],
    ['PID', 8, 3, undefined, '0396'],
    // CX, XAD, XTN, XPN.
    ['PID', 3, 1, undefined, undefined],
    ['PID', 3, 4, undefined, '0363'],
    ['PID', 3, 4, 1, '0363'],
    ['PID', 3, 4, 3, '0301'],
    ['PID', 3, 5, undefined, '0203'],
    ['PID', 11, 6, undefined, COUNTRY_TABLE],
    ['PID', 11, 7, undefined, '0190'],
    ['PID', 13, 1, undefined, undefined],
    ['PID', 13, 2, undefined, '0201'],
    ['PID', 13, 3, undefined, '0202'],
    ['PID', 5, 1, undefined, undefined],
    ['PID', 5, 7, undefined, '0200'],
    // PL and XCN.
    ['PV1', 3, 1, undefined, '0302'],
    ['PV1', 3, 1, 1, '0302'],
    ['PV1', 7, 10, undefined, '0200'],
    ['PV1', 2, 1, undefined, '0004'],
    ['ORC', 5, 1, undefined, '0038'],
    // OBX-5 by name only has the data type "varies": no table.
    ['OBX', 5, 1, undefined, undefined],
    // MSA, NTE, SPM and TQ1.
    ['MSA', 1, 1, undefined, '0008'],
    ['MSA', 8, 1, undefined, '0520'],
    ['MSA', 2, 1, undefined, undefined],
    ['NTE', 2, 1, undefined, '0105'],
    ['NTE', 4, 1, undefined, '0364'],
    ['NTE', 4, 3, undefined, '0396'],
    // NTE-9, SPM-8 and SPM-27: HL7 v2.9 gives their tables no codes, so the tool shows none.
    ['NTE', 9, 1, undefined, undefined],
    ['SPM', 8, 1, undefined, undefined],
    ['SPM', 27, 1, undefined, undefined],
    ['SPM', 4, 1, undefined, '0487'],
    ['SPM', 6, 1, undefined, '0371'],
    ['SPM', 7, 1, undefined, '0488'],
    ['SPM', 20, 1, undefined, '0136'],
    ['SPM', 30, 5, undefined, '0203'],
    ['SPM', 35, 1, undefined, '0206'],
    ['TQ1', 3, 1, undefined, '0335'],
    ['TQ1', 3, 1, 1, '0335'],
    ['TQ1', 3, 2, undefined, '0527'],
    ['TQ1', 3, 7, undefined, '0136'],
    ['TQ1', 3, 8, undefined, '0528'],
    ['TQ1', 9, 1, undefined, '0485'],
    ['TQ1', 12, 1, undefined, '0472'],
  ];

  it('gives the table of each part by the v2.9 data types', () => {
    for (const [segment, field, comp, sub, table] of cases) {
      expect(partTable(segment, field, comp, sub), `${segment}-${field}.${comp}${sub ? '.' + sub : ''}`).toBe(table);
    }
  });

  it('uses the data type in OBX-2 for OBX-5 in a parsed OBX', () => {
    const obx = (type: string): HL7Segment =>
      parseMessage(['MSH|^~\\&|A|B|C|D|20261108||ORU^R01|1|P|2.7', `OBX|1|${type}|T^Test^L||POS^Positive^L`].join('\r')).segments[1]!;
    expect(partTable(obx('CWE'), 5, 1)).toBeUndefined();
    expect(partTable(obx('CWE'), 5, 3)).toBe('0396');
    expect(partTable(obx('NM'), 5, 1)).toBeUndefined();
  });

  it('gives nothing for bad positions, without throwing', () => {
    for (const [comp, sub] of [[0, undefined], [-1, undefined], [1.5, undefined], [1, 0], [1, 1.5], [Number.NaN, undefined]] as const) {
      expect(partTable('PID', 13, comp, sub)).toBeUndefined();
    }
    expect(partTable('PID', Number.NaN, 1)).toBeUndefined();
    expect(partTable('ZZZ', 1, 1)).toBeUndefined();
    expect(partTable('PID', 999, 1)).toBeUndefined();
  });
});

describe('codeHint', () => {
  it('two letters in the country table (0399), never three', () => {
    expect(codeHint('0399', 'US')).toBe('two-letters');
    expect(codeHint('0399', 'gb')).toBe('two-letters');
    for (const code of ['USA', 'U', 'U1', '', '""']) expect(codeHint('0399', code), code).toBeUndefined();
  });

  it('a code that is not in a complete list of an HL7 table', () => {
    expect(codeHint('0201', 'PRX')).toBe('not-in-table');
    expect(codeHint('0201', 'PRN')).toBeUndefined();
    expect(codeHint('0207', 'X')).toBe('not-in-table');
    // Never for an empty value or the HL7 null "".
    expect(codeHint('0201', '')).toBeUndefined();
    expect(codeHint('0201', '""')).toBeUndefined();
  });

  it('never a not-in-table hint for a User, External or HL7-EXT table', () => {
    // 0004 (User) has every suggested code in its list, but a site may use its own.
    expect(getTableDoc('0004')?.complete).toBe(true);
    expect(codeHint('0004', 'ZZ')).toBeUndefined();
    expect(codeHint('0952', 'ZZ')).toBeUndefined();
    expect(codeHint('0340', 'ZZ')).toBeUndefined();
    expect(codeHint('0396', 'ZZ')).toBeUndefined();
    // User tables with an HL7 Terminology list: still no hint.
    expect(codeHint('0335', 'ZZ')).toBeUndefined();
    expect(codeHint('0487', 'ZZ')).toBe('not-in-table'); // 0487 is an HL7 table
    expect(codeHint(undefined, 'US')).toBeUndefined();
    expect(codeHint('0053', 'X')).toBeUndefined();
  });

  it('uses the HL7 Terminology list of an HL7 table, also when the short list is not complete', () => {
    // 0003 and 0103 have short lists that are not complete.
    expect(getTableDoc('0003')?.complete).toBe(false);
    expect(codeHint('0003', 'A01')).toBeUndefined();
    expect(codeHint('0003', 'O21')).toBeUndefined();
    expect(codeHint('0003', 'X99')).toBe('not-in-table');
    expect(codeHint('0103', 'N')).toBeUndefined();
    expect(codeHint('0103', 'X')).toBe('not-in-table');
    // Tables of the new segments: MSA-1 (0008), SPM-4 (0487), TQ1-12 (0472).
    expect(codeHint('0008', 'AA')).toBeUndefined();
    expect(codeHint('0008', 'OK')).toBe('not-in-table');
    expect(codeHint('0487', 'BLD')).toBeUndefined();
    expect(codeHint('0472', 'S')).toBeUndefined();
    expect(codeHint('0472', 'X')).toBe('not-in-table');
    // Codes are exact: no other case, no spaces.
    expect(codeHint('0076', 'adt')).toBe('not-in-table');
    expect(codeHint('0076', 'ADT ')).toBe('not-in-table');
    // A complete short list where HL7 Terminology has no list: 0136 (Y and N).
    expect(codeHint('0136', 'N')).toBeUndefined();
    expect(codeHint('0136', 'X')).toBe('not-in-table');
  });

  it('never for message types and trigger events that start with Z (for local use)', () => {
    expect(codeHint('0003', 'Z99')).toBeUndefined();
    expect(codeHint('0003', 'ZA1')).toBeUndefined();
    expect(codeHint('0076', 'ZMS')).toBeUndefined();
    // Only a capital Z, and only in these two tables.
    expect(codeHint('0003', 'z99')).toBe('not-in-table');
    expect(codeHint('0354', 'ZMS_Z01')).toBe('not-in-table');
    expect(codeHint('0201', 'ZZZ')).toBe('not-in-table');
  });

  it('no not-in-table hint when the coding system names another system than the HL7 table', () => {
    expect(codeHint('0487', 'XYZ')).toBe('not-in-table');
    expect(codeHint('0487', 'XYZ', '')).toBe('not-in-table');
    expect(codeHint('0487', 'XYZ', 'HL70487')).toBe('not-in-table');
    expect(codeHint('0487', 'XYZ', 'L')).toBeUndefined();
    expect(codeHint('0487', 'XYZ', 'SCT')).toBeUndefined();
    expect(codeHint('0487', 'XYZ', 'HL70488')).toBeUndefined();
    expect(codeHint('0487', 'XYZ', 'hl70487')).toBeUndefined();
    expect(codeHint('0487', 'XYZ', '""')).toBeUndefined();
    // The country hint is not about the coding system.
    expect(codeHint('0399', 'US', 'ISO3166')).toBe('two-letters');
  });
});

describe('codingSystemOf', () => {
  const parse = (line: string): HL7Segment => parseMessage(['MSH|^~\\&|A|B|C|D|20261203||OML^O21^OML_O21|1|P|2.9', line].join('\r')).segments[1]!;
  const fieldOf = (s: HL7Segment, n: number) => s.fields.find((f) => f.position === n)!;

  it('gives component 3 for component 1 of a coded field', () => {
    const spm = parse('SPM|1|S1||BLD^Whole blood^HL70487~XYZ^Made-up^L||||||||||||||||||Y');
    const f4 = fieldOf(spm, 4);
    expect(codingSystemOf(spm, f4, 1, 1)).toBe('HL70487');
    expect(codingSystemOf(spm, f4, 2, 1)).toBe('L');
    expect(codingSystemOf(spm, f4, 1, 2)).toBeUndefined();
    expect(codingSystemOf(spm, f4, 3, 1)).toBeUndefined();
    // A coded field without component 3: empty.
    const bare = parse('SPM|1|S1||BLD');
    expect(codingSystemOf(bare, fieldOf(bare, 4), 1, 1)).toBe('');
    // SPM-20 has the data type ID: not coded.
    expect(codingSystemOf(spm, fieldOf(spm, 20), 1, 1)).toBeUndefined();
  });

  it('gives sub-component 3 for sub-component 1 of a coded component', () => {
    // The tool has no part names for VID (MSH-12), so it cannot tell.
    const msh = parseMessage('MSH|^~\\&|A|B|C|D|20261203||ADT^A01|1|P|2.9^USA&United States&ISO3166').segments[0]!;
    const f12 = msh.fields.find((f) => f.position === 12)!;
    expect(codingSystemOf(msh, f12, 1, 2, 1)).toBeUndefined();
    // TQ1-3 (RPT): RPT.1 is a CWE, so in TQ1-3.1 sub-component 3 is the coding system.
    const tq1 = parse('TQ1|1||Q4H&Every 4 hours&HL70335');
    expect(codingSystemOf(tq1, fieldOf(tq1, 3), 1, 1, 1)).toBe('HL70335');
    expect(codingSystemOf(tq1, fieldOf(tq1, 3), 1, 1, 2)).toBeUndefined();
  });

  it('gives no hint for a local code in a coded field, in fieldCodeHints too', () => {
    const spm = parse('SPM|1|S1||XYZ^Made-up^L~XYZ^Made-up^HL70487~XYZ');
    expect(fieldCodeHints(spm, fieldOf(spm, 4))).toEqual([
      { hint: 'not-in-table', table: '0487', rep: 2, comp: 1 },
      { hint: 'not-in-table', table: '0487', rep: 3, comp: 1 },
    ]);
  });
});

describe('fieldCodeHints', () => {
  const MSH = 'MSH|^~\\&|A|B|C|D|20261108||ADT^A01^ADT_A01|1|P|2.5.1';
  const seg = (line: string, version = MSH): HL7Segment => parseMessage([version, line].join('\r')).segments[1]!;
  const hints = (s: HL7Segment, field: number) => fieldCodeHints(s, s.fields.find((f) => f.position === field)!);

  it('finds each place, by repetition, component and sub-component', () => {
    const pid = seg('PID|1||1^^^H&1.2&IS^MR||D^J||||||1 St^^C^^1^US~2 St^^C^^1^USA~3 St^^C^^1^GB||^PRX^PH~^PRN^XX');
    expect(hints(pid, 11)).toEqual([
      { hint: 'two-letters', table: '0399', rep: 1, comp: 6 },
      { hint: 'two-letters', table: '0399', rep: 3, comp: 6 },
    ]);
    expect(hints(pid, 13)).toEqual([
      { hint: 'not-in-table', table: '0201', rep: 1, comp: 2 },
      { hint: 'not-in-table', table: '0202', rep: 2, comp: 3 },
    ]);
    // PID-3.4.3 "IS" is not in table 0301: the tool has every code from HL7 Terminology.
    expect(hints(pid, 3)).toEqual([{ hint: 'not-in-table', table: '0301', rep: 1, comp: 4, sub: 3 }]);
  });

  it('checks sub-components against their own table', () => {
    const msh = parseMessage('MSH|^~\\&|A|B|C|D|20261108||ADT^A01|1|P|2.5.1^US&United States&ISO3166').segments[0]!;
    expect(hints(msh, 12)).toEqual([{ hint: 'two-letters', table: '0399', rep: 1, comp: 2, sub: 1 }]);
    const plain = parseMessage('MSH|^~\\&|A|B|C|D|20261108||ADT^A01|1|P|2.5.1^US').segments[0]!;
    expect(hints(plain, 12)).toEqual([{ hint: 'two-letters', table: '0399', rep: 1, comp: 2 }]);
  });

  it('skips MSH-1 and MSH-2, empty fields and fields without a table', () => {
    const msh = parseMessage('MSH|^~\\&|A|B|C|D|20261108||ADT^A01|1|P|2.5.1').segments[0]!;
    for (const f of msh.fields) expect(fieldCodeHints(msh, f), `MSH-${f.position}`).toEqual([]);
    const pid = seg('PID|1||||US');
    expect(hints(pid, 5)).toEqual([]);
  });

  it('finds nothing in the samples', () => {
    const dir = new URL('../../../samples/', import.meta.url);
    const names = readdirSync(dir).filter((name) => name.endsWith('.hl7'));
    expect(names.length).toBeGreaterThan(5);
    for (const name of names) {
      const m = parseMessage(readFileSync(new URL(name, dir), 'utf8'));
      for (const s of m.segments) for (const f of s.fields) expect(fieldCodeHints(s, f), `${name} ${s.name}-${f.position}`).toEqual([]);
    }
  });
});
