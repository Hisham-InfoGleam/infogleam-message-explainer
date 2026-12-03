// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026 Hisham Alrashdan (InfoGleam)

import {
  fieldVersionWarning,
  getComponentDoc,
  getFieldVersion,
  hasFieldFacts,
  HISTORY_VERSIONS,
  LATEST_VERSION,
  partNamesType,
  versionSupport,
  type CodeValue,
  type FieldDoc,
  type FieldFact,
  type FieldState,
  type SegmentRef,
  type VersionSupport,
} from '@infogleam/message-explainer-core';
import { format, type Messages } from '../i18n';

/** The "Explain as version" choice that follows MSH-12. */
export const AUTO = 'auto';

/** The version the page uses when MSH-12 has no version it knows. */
export const LATEST = LATEST_VERSION;

/** Which HL7 version the page explains a message as. */
export interface VersionView {
  /** The version in MSH-12, if any. */
  message: string | undefined;
  support: VersionSupport;
  /** True when the user picked a version, false for Auto. */
  chosen: boolean;
  /** The version the page explains the message as. */
  effective: string;
  /**
   * The version whose field names, data types and rules the page shows:
   * `effective` when the tool has the field facts of that version, and
   * otherwise v2.9. When it is not `effective`, the page says so.
   */
  factsVersion: string;
  /** The version that the "added in a later version" warnings compare with. */
  warn: string | undefined;
}

/**
 * Auto uses MSH-12 for versions 2.3 to 2.9, and v2.9 for any other value.
 * For an old version (2.0 to 2.2) the warnings still compare with the
 * message version, as before.
 */
export function versionView(message: string | undefined, choice: string): VersionView {
  const support = versionSupport(message);
  const chosen = choice !== AUTO && HISTORY_VERSIONS.includes(choice);
  const auto = support === 'supported' && message ? message.trim() : LATEST;
  const effective = chosen ? choice : auto;
  const factsVersion = hasFieldFacts(effective) ? effective : LATEST;
  const warn = chosen ? choice : support === 'older' ? message : effective;
  return { message, support, chosen, effective, factsVersion, warn };
}

/**
 * True when the page shows the v2.9 field names, data types and rules for
 * an older version, because the tool has no field facts for it. The page
 * then shows one line under the message view (see referenceLine).
 */
export function showsLatestFacts(ver: VersionView): boolean {
  return ver.factsVersion !== ver.effective;
}

/**
 * The line under the message view when the page explains the message as a
 * version older than v2.9, but shows the v2.9 names, data types and repeat
 * rules. With Auto it names the message version, and otherwise the version
 * the user chose. Empty for v2.9, for a version the tool does not know, and
 * when the tool has the field facts of the version (the field history).
 */
export function referenceLine(ver: VersionView, t: Messages): string {
  if (!showsLatestFacts(ver)) return '';
  const at = HISTORY_VERSIONS.indexOf(ver.effective);
  if (at === -1 || at >= HISTORY_VERSIONS.indexOf(ver.factsVersion)) return '';
  return format(ver.chosen ? t.referenceChosen : t.referenceAuto, { version: ver.effective, latest: ver.factsVersion });
}

/**
 * Data types that HL7 v2.9 no longer has, but whose parts the tool still
 * names (see getComponentDoc in the core). The parts come from an older
 * version, and the tool does not say which one.
 */
export const OLDER_TYPES: readonly string[] = ['CE', 'SPS', 'TQ', 'TS'];

/**
 * True when the panel says "withdrawn in v2.9" beside the data type of a
 * field: HL7 v2.9 withdrew the field (W in its attribute table), and the
 * panel shows the v2.9 facts. The field list keeps the data type of an
 * older version for such a field, so there is no "v2.9" mark. False when
 * the field facts already say W (the page then shows its own tag).
 */
export function showsWithdrawn(doc: FieldDoc): boolean {
  return doc.withdrawnInLatest === true && doc.opt !== 'W' && (doc.factsVersion ?? LATEST) === LATEST;
}

/**
 * The HL7 version of the data type that the panel shows for a field, or
 * for one of its components or sub-components, for the small mark beside
 * it, for example "2.9". Empty when the panel shows no mark because the
 * tool cannot name the version:
 * - there is no data type
 * - the tool knows that the field is withdrawn (W), in the version of the
 *   field facts or in v2.9 (see showsWithdrawn): the field list keeps the
 *   data type of an older version for such a field, and its parts follow
 *   that data type
 * - the data type, or a data type on the way to the part, is one that
 *   v2.9 no longer has (OLDER_TYPES)
 * A field's data type comes from the field facts (factsVersion). The data
 * type of a part comes from the v2.9 data type list. Give the parsed
 * segment for the parts of OBX-5, whose data type OBX-2 names.
 */
export function typeMarkVersion(doc: FieldDoc, comp?: number, sub?: number, segment?: SegmentRef): string {
  if (showsWithdrawn(doc)) return '';
  if (comp === undefined) {
    const version = doc.factsVersion ?? LATEST;
    if (!doc.dataType || doc.opt === 'W') return '';
    return version === LATEST && OLDER_TYPES.includes(doc.dataType) ? '' : version;
  }
  const ref = segment ?? doc.segment;
  const part = getComponentDoc(ref, doc.field, comp, sub, doc.version);
  if (!part?.dataType) return '';
  // The data types whose lists give the part its data type.
  const holders = [partNamesType(ref, doc.field, doc.version)?.dataType ?? ''];
  if (sub !== undefined) holders.push(getComponentDoc(ref, doc.field, comp, undefined, doc.version)?.dataType ?? '');
  return holders.some((type) => type === '' || OLDER_TYPES.includes(type)) ? '' : LATEST;
}

/**
 * The history entries of a field, oldest first. Empty when there is none,
 * for example when the field history file is empty.
 */
export function fieldStates(doc: FieldDoc): readonly FieldState[] {
  return getFieldVersion(doc.segment, doc.field, LATEST)?.states ?? [];
}

/**
 * Index of the history entry that applies to the doc's version, or -1
 * when the field does not exist yet in that version.
 */
export function stateIndex(doc: FieldDoc, states: readonly FieldState[]): number {
  if (doc.exists === false) return -1;
  const at = HISTORY_VERSIONS.indexOf(doc.version ?? LATEST);
  let index = -1;
  states.forEach((s, i) => {
    if (HISTORY_VERSIONS.indexOf(s.from) <= at) index = i;
  });
  return index;
}

export interface LaterValue {
  from: string;
  value: string;
}

/**
 * The later values of a fact after the entry in use, for example the later
 * names of a field that HL7 renamed. Empty when there is no history.
 */
export function laterValues(doc: FieldDoc, fact: Extract<FieldFact, 'name' | 'dataType'>): LaterValue[] {
  const states = fieldStates(doc);
  const start = Math.max(stateIndex(doc, states), 0);
  return states
    .slice(start + 1)
    .filter((s) => s.changed.includes(fact))
    .map((s) => ({ from: s.from, value: s[fact] }));
}

/** True when the code no longer exists in the version that the warnings compare with. */
export function codeRemoved(value: CodeValue, ver: VersionView): boolean {
  return fieldVersionWarning(value, ver.warn) === 'removed';
}

/** The tag of a code that later versions removed, for example "Until v2.5.1". Empty when the code has no end. */
export function codeUntilTag(value: CodeValue, t: Messages): string {
  return value.until ? format(t.codeUntil, { until: value.until }) : '';
}

/**
 * The notes about codes in the message that do not exist in the version
 * that the warnings compare with: added in a later version, or removed in
 * an earlier one. One note per code, in the order of the code table.
 * When MSH-12 has no version the page knows, the page compares with v2.9.
 * Then the note names the version the page uses, not the message version.
 */
export function codeNotes(values: readonly CodeValue[], codes: readonly string[], ver: VersionView, t: Messages): string[] {
  const notes: string[] = [];
  for (const value of values) {
    if (!codes.includes(value.code)) continue;
    const warning = fieldVersionWarning(value, ver.warn);
    const version = ver.warn ?? '';
    if (warning === 'added-later') {
      notes.push(format(ver.chosen ? t.codeAddedLaterChosen : t.codeAddedLater, { code: value.code, since: value.since ?? '', version }));
    } else if (warning === 'removed') {
      const fromMessage = ver.message !== undefined && ver.message.trim() === version.trim();
      const text = ver.chosen ? t.codeRemovedChosen : fromMessage ? t.codeRemoved : t.codeRemovedAuto;
      notes.push(format(text, { code: value.code, until: value.until ?? '', version }));
    }
  }
  return notes;
}
