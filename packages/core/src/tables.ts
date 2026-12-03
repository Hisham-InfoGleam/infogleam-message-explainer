// SPDX-License-Identifier: MPL-2.0
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// HL7 code tables: the type of each table the tool shows, the table of each
// component, the common codes of a table, and calm hints about codes. The
// data is in dictionary/v29-reference.json (HL7 v2.9 facts, our own words,
// MPL-2.0), in the code lists of the explanations, and in the code lists of
// HL7 Terminology (see terminology.ts). The hints say "v2.9" and do not
// depend on the message version: each list that the hints use holds every
// code that HL7 v2.9 lists for its table.

import reference from './dictionary/v29-reference.json' with { type: 'json' };
import { dataTypeKind, getComponentDoc, partNamesType, type SegmentRef } from './datatypes.js';
import { DOCUMENTED_SEGMENTS, getFieldDoc, type CodeValue, type LocalText } from './dictionary.js';
import { hintCodes } from './terminology.js';
import type { HL7Field, HL7Segment } from './types.js';

/**
 * The type of an HL7 code table in v2.9 (chapter 2C):
 * - HL7: HL7 defines the codes. Sites may add local codes, but may not
 *   change the meaning of HL7 codes.
 * - User: each site defines the codes. HL7 may suggest some.
 * - External: another organization defines the codes, for example ISO.
 * - HL7-EXT: HL7 defines the codes outside version 2. They work like an
 *   HL7 table.
 */
export type TableType = 'HL7' | 'User' | 'External' | 'HL7-EXT';

export const TABLE_TYPES: readonly TableType[] = ['HL7', 'User', 'External', 'HL7-EXT'];

/** What the tool knows about one code table. */
export interface TableDoc {
  /** Table number, for example "0203". */
  table: string;
  /** The type of the table in HL7 v2.9. */
  type: TableType;
  /** True when `values` holds every code that HL7 v2.9 lists for the table. */
  complete: boolean;
  /**
   * Common codes of the table: the list in the reference file, or else the
   * list of the first explained field with this table. Undefined when the
   * tool has no list.
   */
  values?: readonly CodeValue[];
  /** For an External table: what the codes are and who defines them. */
  source?: LocalText;
}

interface RawTable {
  type: string;
  complete?: boolean;
  source?: LocalText;
  values?: CodeValue[];
}

const TABLES: Record<string, RawTable> = reference.tables;

/** The table of each component of a data type, for example "XTN.2": "0201". */
const COMPONENTS: Record<string, string> = reference.components;

/** HL7 table 0399: country codes (ISO 3166). */
export const COUNTRY_TABLE = '0399';

function own<T>(record: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

let fieldLists: Map<string, readonly CodeValue[]> | undefined;

/** The first code list of each table in the explanations, in field list order. */
function firstFieldLists(): Map<string, readonly CodeValue[]> {
  if (fieldLists) return fieldLists;
  fieldLists = new Map();
  for (const segment of DOCUMENTED_SEGMENTS) {
    for (let field = 1; ; field++) {
      const doc = getFieldDoc(segment, field);
      if (!doc) break;
      if (doc.table && doc.values && !fieldLists.has(doc.table)) fieldLists.set(doc.table, doc.values);
    }
  }
  return fieldLists;
}

const tableCache = new Map<string, TableDoc | null>();

/**
 * Type, common codes and source of a code table, for example
 * getTableDoc('0201'). Undefined for a table that the tool does not show,
 * and for a table that HL7 v2.9 does not have (for example 0053). Do not
 * change the returned object; it is shared.
 */
export function getTableDoc(table: string): TableDoc | undefined {
  if (typeof table !== 'string') return undefined;
  const cached = tableCache.get(table);
  if (cached !== undefined) return cached ?? undefined;
  const raw = own(TABLES, table);
  let doc: TableDoc | null = null;
  if (raw && (TABLE_TYPES as readonly string[]).includes(raw.type)) {
    doc = { table, type: raw.type as TableType, complete: raw.complete === true };
    const values = raw.values ?? firstFieldLists().get(table);
    if (values) doc.values = values;
    if (raw.source) doc.source = raw.source;
  }
  tableCache.set(table, doc);
  return doc ?? undefined;
}

// Data types whose first part holds the code of the table that applies to
// the whole: the coded types (the identifier, CWE.1) and HD (the namespace
// ID, HD.1). A primitive data type such as ID is its own first part.
const FIRST_PART_TYPES: ReadonlySet<string> = new Set(['CWE', 'CNE', 'CE', 'HD']);

function takesHolderTable(dataType: string): boolean {
  return FIRST_PART_TYPES.has(dataType) || dataTypeKind(dataType) === 'primitive';
}

/** The table of part n of a data type, inside a holder that may have a table. */
function tableOfPart(holderType: string, holderTable: string | undefined, n: number): string | undefined {
  if (n === 1 && holderTable !== undefined && takesHolderTable(holderType)) return holderTable;
  return own(COMPONENTS, `${holderType}.${n}`);
}

const partCache = new Map<string, string | null>();

/**
 * The code table of one part of a field, by the HL7 v2.9 data types:
 * - component 1 of a field whose data type is coded (CWE, CNE), HD or
 *   primitive (such as ID) has the field's table, for example PID-8.1 has
 *   0001
 * - another component has the table of its data type, for example PID-3.5
 *   (CX.5) has 0203 and MSH-9.2 (MSG.2) has 0003
 * - a sub-component works the same way inside its component, for example
 *   PID-3.4.3 (HD.3) has 0301
 * With comp 1 and no sub, this is also the table of a field's own code.
 * For OBX-5 in a parsed OBX segment, the data type in OBX-2 is used.
 * Undefined when the part has no table.
 */
export function partTable(segment: SegmentRef, field: number, comp: number, sub?: number): string | undefined {
  if (!Number.isInteger(field) || !Number.isInteger(comp) || comp < 1) return undefined;
  if (sub !== undefined && (!Number.isInteger(sub) || sub < 1)) return undefined;
  const name = typeof segment === 'string' ? segment : segment.name;
  const holder = partNamesType(segment, field)?.dataType;
  if (holder === undefined) return undefined;
  const key = `${name}|${field}|${holder}|${comp}|${sub ?? ''}`;
  const cached = partCache.get(key);
  if (cached !== undefined) return cached ?? undefined;
  let table = tableOfPart(holder, getFieldDoc(name, field)?.table, comp);
  if (sub !== undefined) {
    const compType = getComponentDoc(segment, field, comp)?.dataType;
    // The tool has no part names for a few data types, for example VID
    // (MSH-12). Then sub-component 1 of a component with a table holds its
    // code, as in VID.1 (ID) and VID.2 (CWE).
    if (compType) table = tableOfPart(compType, table, sub);
    else if (sub !== 1) table = undefined;
  }
  partCache.set(key, table ?? null);
  return table;
}

/**
 * A calm hint about a code:
 * - two-letters: a country code (table 0399) with two letters. HL7 v2.9
 *   uses the three-letter codes of ISO 3166.
 * - not-in-table: the code is not in an HL7 table (type HL7) whose codes
 *   the tool all knows: the HL7 Terminology list of the table (see
 *   hintCodes in terminology.ts), or else a complete short list.
 */
export type CodeHint = 'two-letters' | 'not-in-table';

// Tables whose codes starting with the letter Z are for local use: message
// types (0076) and trigger events (0003). HL7 v2.9, chapter 2, section
// 2.5.1 (Messages). The standard never defines these codes, so they get no
// hint.
const LOCAL_Z_TABLES: ReadonlySet<string> = new Set(['0003', '0076']);

/**
 * True when a coding system name says that a code comes from another
 * system than the HL7 table. The HL7 name of a table is HL7 and the table
 * number, for example HL70487 (HL7 v2.9, chapter 2A, CWE.3 and CNE.3, and
 * table 0396). An empty name says nothing.
 */
function otherSystem(table: string, system: string | undefined): boolean {
  return system !== undefined && system !== '' && system !== `HL7${table}`;
}

/**
 * The hint for one code in a table, or undefined. There is never a hint
 * for an empty value or for the HL7 null "" (delete the value), and never a
 * not-in-table hint for a User, External or HL7-EXT table.
 *
 * `system` is the name of the coding system that goes with the code, for
 * the first part of a coded value (see codingSystemOf). When it names
 * another system than the HL7 table, there is no not-in-table hint: the
 * code then comes from that system.
 */
export function codeHint(table: string | undefined, code: string, system?: string): CodeHint | undefined {
  if (table === undefined || typeof code !== 'string' || code === '' || code === '""') return undefined;
  if (table === COUNTRY_TABLE) return /^[A-Za-z]{2}$/.test(code) ? 'two-letters' : undefined;
  const doc = getTableDoc(table);
  if (doc?.type !== 'HL7' || otherSystem(table, system)) return undefined;
  if (LOCAL_Z_TABLES.has(table) && code.startsWith('Z')) return undefined;
  const all = hintCodes(table);
  if (all) return all.has(code) ? undefined : 'not-in-table';
  if (!doc.complete || !doc.values) return undefined;
  return doc.values.some((v) => v.code === code) ? undefined : 'not-in-table';
}

// Coded data types: part 1 is the code (identifier) and part 3 the name of
// its coding system.
const CODED_TYPES: ReadonlySet<string> = new Set(['CWE', 'CNE', 'CE']);

/**
 * The name of the coding system that goes with the code of a part, or
 * undefined: for component 1 of a coded field (CWE, CNE or CE) it is
 * component 3, and for sub-component 1 of a coded component it is
 * sub-component 3. Numbers are 1-based. For OBX-5 in a parsed OBX
 * segment, the data type in OBX-2 is used.
 */
export function codingSystemOf(
  segment: HL7Segment,
  field: HL7Field,
  rep: number,
  comp: number,
  sub?: number,
): string | undefined {
  const components = field.repetitions[rep - 1]?.components;
  if (!components) return undefined;
  if (sub === undefined) {
    if (comp !== 1) return undefined;
    const type = partNamesType(segment, field.position)?.dataType;
    return type !== undefined && CODED_TYPES.has(type) ? (components[2]?.value ?? '') : undefined;
  }
  if (sub !== 1) return undefined;
  const type = getComponentDoc(segment, field.position, comp)?.dataType;
  return type !== undefined && CODED_TYPES.has(type) ? (components[comp - 1]?.subComponents[2] ?? '') : undefined;
}

/** A hint at one place in a field. Numbers are 1-based. */
export interface CodeHintAt {
  hint: CodeHint;
  table: string;
  rep: number;
  comp: number;
  /** Only set when the component has sub-components. */
  sub?: number;
}

/**
 * The hints for the codes in one field of a parsed segment, in the order
 * of the field (by repetition, component and sub-component). Each part is
 * checked against its own table (see partTable), with the coding system
 * that goes with it (see codingSystemOf). MSH-1 and MSH-2 hold the
 * delimiters and are skipped.
 */
export function fieldCodeHints(segment: HL7Segment, field: HL7Field): CodeHintAt[] {
  const out: CodeHintAt[] = [];
  if (field.value === '') return out;
  if ((segment.name === 'MSH' || segment.name === 'FHS' || segment.name === 'BHS') && field.position <= 2) return out;
  for (const rep of field.repetitions) {
    for (const comp of rep.components) {
      if (comp.subComponents.length > 1) {
        comp.subComponents.forEach((text, i) => {
          const table = partTable(segment, field.position, comp.position, i + 1);
          if (table === undefined) return;
          const hint = codeHint(table, text, codingSystemOf(segment, field, rep.index, comp.position, i + 1));
          if (hint) out.push({ hint, table, rep: rep.index, comp: comp.position, sub: i + 1 });
        });
      } else {
        const table = partTable(segment, field.position, comp.position);
        if (table === undefined) continue;
        const hint = codeHint(table, comp.value, codingSystemOf(segment, field, rep.index, comp.position));
        if (hint) out.push({ hint, table, rep: rep.index, comp: comp.position });
      }
    }
  }
  return out;
}
