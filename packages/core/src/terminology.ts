// SPDX-License-Identifier: MPL-2.0
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// Full code lists of HL7 tables from HL7 Terminology (THO), the code lists
// that HL7 publishes under CC0-1.0. scripts/build-terminology.mjs makes the
// two data files:
// - dictionary/hl7-terminology-codes.json comes with the core: the codes of
//   the HL7 tables that get the "not in table" hint (see codeHint in
//   tables.ts), and the size of each full list.
// - dictionary/hl7-terminology.json has every code with its English
//   display. It is a separate file, loaded only when loadFullList() is
//   called, so the page does not load it before a user asks for a list.

import terminology from './dictionary/hl7-terminology-codes.json' with { type: 'json' };

/** One code of a full list: the code and its English display, as HL7 Terminology gives them. */
export interface FullCode {
  code: string;
  /** The display in English. Empty when HL7 Terminology gives none. */
  display: string;
}

/** The source of the full lists: HL7 Terminology and its version, for example "7.5.0". */
export const TERMINOLOGY_SOURCE: { readonly name: string; readonly version: string } = {
  name: terminology.source.name,
  version: terminology.source.version,
};

const COUNTS: Record<string, number> = terminology.counts;
const CODES: Record<string, readonly string[]> = terminology.codes;

function own<T>(record: Record<string, T>, key: string): T | undefined {
  return typeof key === 'string' && Object.hasOwn(record, key) ? record[key] : undefined;
}

/**
 * The number of codes in the full list of a table, for example 384 for
 * table 0003. 0 when the tool has no full list for the table: External
 * tables, tables that HL7 Terminology does not have, and tables that the
 * tool does not show.
 */
export function fullListSize(table: string): number {
  return own(COUNTS, table) ?? 0;
}

const hintSets = new Map<string, ReadonlySet<string>>();

/**
 * Every code of an HL7 table that gets the "not in table" hint, from HL7
 * Terminology. Undefined for any other table. Each of these lists holds
 * every code that HL7 v2.9 lists for the table (checked when the list was
 * added, see scripts/build-terminology.mjs).
 */
export function hintCodes(table: string): ReadonlySet<string> | undefined {
  const cached = hintSets.get(table);
  if (cached) return cached;
  const list = own(CODES, table);
  if (!list) return undefined;
  const set = new Set(list);
  hintSets.set(table, set);
  return set;
}

type FullTables = Record<string, readonly (readonly string[])[]>;

let fullTables: Promise<FullTables> | undefined;

function loadTables(): Promise<FullTables> {
  if (!fullTables) {
    const loading = import('./dictionary/hl7-terminology.json', { with: { type: 'json' } }).then(
      (m) => m.default.tables as FullTables,
    );
    // After a failed load, the next call tries again.
    loading.catch(() => {
      if (fullTables === loading) fullTables = undefined;
    });
    fullTables = loading;
  }
  return fullTables;
}

/**
 * The full list of a table: every code with its English display, in the
 * order of HL7 Terminology. The data file is loaded the first time a list
 * is asked for. Resolves to undefined when the tool has no full list for
 * the table (see fullListSize), and rejects when the file cannot be loaded.
 */
export async function loadFullList(table: string): Promise<readonly FullCode[] | undefined> {
  if (fullListSize(table) === 0) return undefined;
  const list = own(await loadTables(), table);
  return list?.map(([code = '', display = '']) => ({ code, display }));
}
