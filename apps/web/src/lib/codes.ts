// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// Code tables in the panel: the caption of a table by its type in HL7
// v2.9, the table of a clicked component, the size of its full list from
// HL7 Terminology, and the calm hints about codes (see tables.ts in the
// core). The hints name v2.9, so they show for every message version.

import {
  codeHint,
  codingSystemOf,
  fieldCodeHints,
  fullListSize,
  getTableDoc,
  LATEST_VERSION,
  partTable,
  type CodeHint,
  type CodeValue,
  type HL7Field,
  type HL7Segment,
} from '@infogleam/message-explainer-core';
import { format, type Lang, type Messages } from '../i18n';
import { hasParts } from './rows';
import { safePath, type PartInfo } from './selection';
import { pick } from './text';

/**
 * The caption of a code table, by the type of the table in HL7 v2.9:
 * - HL7 and HL7-EXT: "Common codes from HL7 table 0003"
 * - User: "Codes HL7 suggests for user-defined table 0004"
 * - External: "Table 0399: ISO 3166 country codes with three letters"
 * A table that HL7 v2.9 does not have gets the HL7 caption. Without a
 * table number, the caption is "Common codes".
 */
export function tableCaption(table: string | undefined, t: Messages, lang: Lang): string {
  if (table === undefined) return t.codes;
  const doc = getTableDoc(table);
  if (doc?.type === 'User') return format(t.codesUser, { table });
  if (doc?.type === 'External' && doc.source) return format(t.codesExternal, { table, source: pick(doc.source, lang) });
  return format(t.codesFrom, { table });
}

/**
 * The line for a field that has a table but no code list: the caption of
 * an External table, which names the outside source. Empty for other
 * tables, which show nothing without a list.
 */
export function sourceLine(table: string | undefined, t: Messages, lang: Lang): string {
  return table !== undefined && getTableDoc(table)?.type === 'External' ? tableCaption(table, t, lang) : '';
}

/** The text of a calm hint about a code. */
export function hintText(hint: CodeHint, table: string, t: Messages): string {
  return format(hint === 'two-letters' ? t.hintTwoLetters : t.hintNotInTable, { table, version: LATEST_VERSION });
}

/** A hint in the field panel: the places it is about, and the text. */
export interface HintLine {
  /** Position labels, for example "PID-11.6, PID-11[2].6". Empty when the field has no parts. */
  places: string;
  text: string;
}

/**
 * The calm hints about the codes of a field, one line per kind of hint and
 * table, with the places it is about. Empty for an empty field.
 */
export function fieldHints(segment: HL7Segment, field: HL7Field, t: Messages): HintLine[] {
  const lines = new Map<string, string[]>();
  const parts = hasParts(segment, field);
  for (const h of fieldCodeHints(segment, field)) {
    const text = hintText(h.hint, h.table, t);
    const places = lines.get(text) ?? [];
    if (parts) places.push(safePath(segment, field.position, h.rep, h.comp, h.sub).label);
    lines.set(text, places);
  }
  return [...lines].map(([text, places]) => ({ places: places.join(', '), text }));
}

/** What the panel shows about the code table of a clicked component or sub-component. */
export interface PartCodes {
  table: string;
  caption: string;
  /** The common codes of the table. Undefined when the tool has none. */
  values?: readonly CodeValue[] | undefined;
  /** The number of codes in the full list of the table (see fullListSize), or 0. */
  fullCount: number;
  /** The code of the part, to mark in the list. */
  code: string;
  /** A calm hint about the code, or ''. */
  hint: string;
}

/**
 * True when the page offers the full list of a table: HL7 Terminology has
 * more codes for it than the short list shows. A short list that already
 * holds every code needs no full list.
 */
export function offersFullList(table: string | undefined, values: readonly CodeValue[] | undefined): boolean {
  return table !== undefined && fullListSize(table) > (values?.length ?? 0);
}

/**
 * The code of a part: its value, or sub-component 1 when a component has
 * sub-components (for example the identifier of a CWE inside a component).
 */
export function partCode(info: PartInfo): string {
  if (info.sel.comp === undefined || info.sel.sub !== undefined) return info.value;
  const comp = info.field.repetitions[info.sel.rep - 1]?.components[info.sel.comp - 1];
  return comp && comp.subComponents.length > 1 ? (comp.subComponents[0] ?? '') : info.value;
}

/**
 * The name of the coding system that goes with the code of a part (see
 * codingSystemOf in the core). The code of a component with sub-components
 * is its first sub-component (see partCode).
 */
export function partSystem(info: PartInfo): string | undefined {
  const { sel } = info;
  if (sel.comp === undefined) return undefined;
  const comp = info.field.repetitions[sel.rep - 1]?.components[sel.comp - 1];
  const sub = sel.sub ?? (comp && comp.subComponents.length > 1 ? 1 : undefined);
  return codingSystemOf(info.segment, info.field, sel.rep, sel.comp, sub);
}

/**
 * The code table of a clicked component or sub-component: its own table,
 * never the table of the field around it (see partTable in the core). A
 * component and a field with the same table share the code list. Undefined
 * for a field, for a part without a table, and for a part whose table has
 * no list, no full list, no source line and no hint.
 */
export function partCodes(info: PartInfo, t: Messages, lang: Lang): PartCodes | undefined {
  const { sel } = info;
  if (sel.comp === undefined) return undefined;
  const table = partTable(info.segment, sel.field, sel.comp, sel.sub);
  if (table === undefined) return undefined;
  const fieldDoc = info.fieldDoc;
  const values = fieldDoc?.table === table && fieldDoc.values ? fieldDoc.values : getTableDoc(table)?.values;
  const code = partCode(info);
  const hint = codeHint(table, code, partSystem(info));
  const fullCount = fullListSize(table);
  if (!values && !hint && fullCount === 0 && sourceLine(table, t, lang) === '') return undefined;
  return { table, caption: tableCaption(table, t, lang), values, fullCount, code, hint: hint ? hintText(hint, table, t) : '' };
}
