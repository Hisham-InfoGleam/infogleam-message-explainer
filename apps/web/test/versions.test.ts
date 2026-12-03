// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// "Explain as version": which version the page uses, for every choice and
// many message versions, and when the page shows the v2.9 field facts
// for another version (without the field history): the line under the
// message view, the reference badge and the version mark of a data type.

import {
  getDataTypeDoc,
  getFieldDoc,
  getFieldVersion,
  getSegmentDoc,
  DOCUMENTED_SEGMENTS,
  HAS_FIELD_HISTORY,
  hasFieldFacts,
  HISTORY_VERSIONS,
  parseMessage,
  versionSupport,
} from '@infogleam/message-explainer-core';
import { describe, expect, it } from 'vitest';
import { format, messagesFor } from '../src/i18n';
import {
  AUTO,
  codeNotes,
  codeRemoved,
  codeUntilTag,
  fieldStates,
  LATEST,
  laterValues,
  OLDER_TYPES,
  referenceLine,
  showsLatestFacts,
  showsWithdrawn,
  stateIndex,
  typeMarkVersion,
  versionView,
} from '../src/lib/versions';

const MESSAGE_VERSIONS = [
  undefined,
  '2.3',
  '2.3.1',
  '2.4',
  '2.5.1',
  '2.7',
  '2.9',
  ' 2.4 ',
  '2.2',
  '2.1',
  '2.0',
  '2.10',
  '3.0',
  'abc',
  'v2.5',
  '',
];
const CHOICES = [AUTO, ...HISTORY_VERSIONS, '2.2', '2.10', '', 'bogus', ' 2.5 '];

const allFields = DOCUMENTED_SEGMENTS.flatMap((segment) =>
  Array.from({ length: getSegmentDoc(segment)?.fieldCount ?? 0 }, (_, i) => ({ segment, field: i + 1 })),
);

describe('versionView', () => {
  it('Auto is "auto" and the reference version is 2.9', () => {
    expect(AUTO).toBe('auto');
    expect(LATEST).toBe('2.9');
    expect(HISTORY_VERSIONS.at(-1)).toBe(LATEST);
  });

  for (const message of MESSAGE_VERSIONS) {
    for (const choice of CHOICES) {
      it(`message ${JSON.stringify(message)}, choice ${JSON.stringify(choice)}`, () => {
        const view = versionView(message, choice);
        const support = versionSupport(message);
        const chosen = HISTORY_VERSIONS.includes(choice);
        const auto = support === 'supported' ? message!.trim() : LATEST;
        expect(view.message).toBe(message);
        expect(view.support).toBe(support);
        expect(view.chosen).toBe(chosen);
        expect(view.effective).toBe(chosen ? choice : auto);
        // The page can always explain as the effective version.
        expect(HISTORY_VERSIONS).toContain(view.effective);
        // The field facts are those of the effective version when the tool has them, otherwise v2.9.
        expect(view.factsVersion).toBe(hasFieldFacts(view.effective) ? view.effective : LATEST);
        expect(showsLatestFacts(view)).toBe(view.factsVersion !== view.effective);
        if (chosen) expect(view.warn).toBe(choice);
        else if (support === 'older') expect(view.warn).toBe(message);
        else expect(view.warn).toBe(view.effective);
      });
    }
  }
});

describe('showsLatestFacts (the page shows the v2.9 field facts for another version)', () => {
  it('is true only when the effective version has no field facts', () => {
    for (const v of HISTORY_VERSIONS) {
      for (const view of [versionView(v, AUTO), versionView('2.9', v), versionView(undefined, v)]) {
        expect(showsLatestFacts(view), `${view.message} ${v}`).toBe(!HAS_FIELD_HISTORY && view.effective !== '2.9');
      }
    }
    // Auto for an old, unknown or empty version uses v2.9.
    for (const message of ['2.2', '2.10', undefined, '']) expect(showsLatestFacts(versionView(message, AUTO)), String(message)).toBe(false);
  });

  it.runIf(!HAS_FIELD_HISTORY)('is true for every version but v2.9 when there is no field history', () => {
    expect(showsLatestFacts(versionView('2.3', AUTO))).toBe(true);
    expect(showsLatestFacts(versionView('2.9', '2.5.1'))).toBe(true);
    expect(showsLatestFacts(versionView('2.3', '2.9'))).toBe(false);
    expect(versionView('2.3', AUTO).factsVersion).toBe('2.9');
  });

  it.runIf(HAS_FIELD_HISTORY)('is never true with the field history', () => {
    for (const v of HISTORY_VERSIONS) expect(showsLatestFacts(versionView(v, AUTO)), v).toBe(false);
  });
});

describe('referenceLine (the line under the message view)', () => {
  const en = messagesFor('en');
  const ar = messagesFor('ar');

  it.runIf(!HAS_FIELD_HISTORY)('Auto, an older message version: names the message version, in English and Arabic', () => {
    expect(referenceLine(versionView('2.5.1', AUTO), en)).toBe(
      'This message says v2.5.1. Names, data types and repeat rules below follow HL7 v2.9. In older versions some of them differ.',
    );
    expect(referenceLine(versionView('2.5.1', AUTO), ar)).toBe(
      'تذكر هذه الرسالة الإصدار v2.5.1. الأسماء وأنواع البيانات وقواعد التكرار أدناه تتبع HL7 v2.9. وفي الإصدارات الأقدم يختلف بعضها.',
    );
    // MSH-12 with spaces: the version without them.
    expect(referenceLine(versionView(' 2.4 ', AUTO), en)).toBe(format(en.referenceAuto, { version: '2.4', latest: '2.9' }));
  });

  it.runIf(!HAS_FIELD_HISTORY)('a chosen older version: names the chosen version, in English and Arabic', () => {
    expect(referenceLine(versionView('2.9', '2.3'), en)).toBe(
      'You chose v2.3. Names, data types and repeat rules below follow HL7 v2.9. In older versions some of them differ.',
    );
    expect(referenceLine(versionView('2.9', '2.3'), ar)).toBe(
      'الإصدار المختار: v2.3. الأسماء وأنواع البيانات وقواعد التكرار أدناه تتبع HL7 v2.9. وفي الإصدارات الأقدم يختلف بعضها.',
    );
    // A message older than v2.3, or with an unknown version, and a chosen version.
    expect(referenceLine(versionView('2.2', '2.4'), en)).toBe(format(en.referenceChosen, { version: '2.4', latest: '2.9' }));
    expect(referenceLine(versionView('2.10', '2.8.2'), en)).toBe(format(en.referenceChosen, { version: '2.8.2', latest: '2.9' }));
    // The same version as the message, chosen: still "you chose".
    expect(referenceLine(versionView('2.5.1', '2.5.1'), en)).toBe(format(en.referenceChosen, { version: '2.5.1', latest: '2.9' }));
  });

  it('no line for v2.9, by Auto or chosen', () => {
    for (const t of [en, ar]) {
      expect(referenceLine(versionView('2.9', AUTO), t)).toBe('');
      expect(referenceLine(versionView('2.3', '2.9'), t)).toBe('');
    }
  });

  it('no line for a version newer than v2.9 or unknown: the page explains it as v2.9', () => {
    for (const message of ['2.10', '3.0', 'abc', 'v2.5', '', undefined, '2.2', '2.0']) {
      expect(referenceLine(versionView(message, AUTO), en), String(message)).toBe('');
    }
    // A version the page never uses, given straight to the function.
    const view = versionView('2.9', AUTO);
    for (const effective of ['2.10', '3.0', '']) {
      expect(referenceLine({ ...view, effective, factsVersion: '2.9' }, en), effective).toBe('');
    }
  });

  it('shows exactly when the page shows the v2.9 facts for an older version, for every message and choice', () => {
    for (const message of MESSAGE_VERSIONS) {
      for (const choice of CHOICES) {
        const view = versionView(message, choice);
        const line = referenceLine(view, en);
        const older = HISTORY_VERSIONS.indexOf(view.effective) < HISTORY_VERSIONS.indexOf(LATEST);
        expect(line !== '', `${message} ${choice}`).toBe(showsLatestFacts(view) && older);
        if (line) {
          expect(line).toBe(format(view.chosen ? en.referenceChosen : en.referenceAuto, { version: view.effective, latest: LATEST }));
        }
      }
    }
  });

  it.runIf(HAS_FIELD_HISTORY)('no line with the field history: the names follow the version itself', () => {
    for (const v of HISTORY_VERSIONS) {
      expect(referenceLine(versionView(v, AUTO), en), v).toBe('');
      expect(referenceLine(versionView('2.9', v), en), v).toBe('');
    }
  });

  it('the badge text names v2.9', () => {
    expect(format(en.reference, { latest: LATEST })).toBe('Reference: HL7 v2.9');
    expect(format(ar.reference, { latest: LATEST })).toBe('المرجع: HL7 v2.9');
  });
});

describe('typeMarkVersion (the version mark beside a data type)', () => {
  const doc = (segment: string, field: number, version = '2.5.1') => getFieldDoc(segment, field, version)!;

  it('gives the version of the field facts for a field', () => {
    expect(typeMarkVersion(doc('PID', 5))).toBe(doc('PID', 5).factsVersion);
    expect(typeMarkVersion(doc('EVN', 2, '2.9'))).toBe('2.9');
    // A doc without a version has the v2.9 facts.
    expect(typeMarkVersion(getFieldDoc('PV1', 3)!)).toBe('2.9');
    for (const { segment, field } of allFields) {
      const d = getFieldDoc(segment, field, '2.9')!;
      const withdrawn = d.opt === 'W' || d.withdrawnInLatest === true;
      const expected = d.dataType === '' || OLDER_TYPES.includes(d.dataType) || withdrawn ? '' : '2.9';
      expect(typeMarkVersion(d), d.id).toBe(expected);
    }
  });

  it.runIf(!HAS_FIELD_HISTORY)('is v2.9 for every field of an older version without the field history', () => {
    expect(typeMarkVersion(doc('PID', 8, '2.3'))).toBe('2.9');
    expect(typeMarkVersion(doc('EVN', 2, '2.5.1'))).toBe('2.9');
  });

  it('no mark for a field without a data type, a withdrawn field, or a data type that v2.9 no longer has', () => {
    expect(typeMarkVersion({ ...doc('PID', 8, '2.9'), dataType: '' })).toBe('');
    // The field list keeps the data type of an older version for a withdrawn field.
    expect(typeMarkVersion({ ...doc('PID', 8, '2.9'), opt: 'W' })).toBe('');
    for (const [segment, field, type] of [['ORC', 7, 'TQ'], ['OBR', 15, 'SPS'], ['OBR', 27, 'TQ'], ['DG1', 7, 'CE']] as const) {
      const d = doc(segment, field, '2.9');
      expect(d.dataType, d.id).toBe(type);
      expect(typeMarkVersion(d), d.id).toBe('');
    }
  });

  it('gives v2.9 for a component or sub-component found through v2.9 data types', () => {
    // PV1-3.1 is PL.1 Point of Care, data type HD.
    expect(typeMarkVersion(doc('PV1', 3), 1)).toBe('2.9');
    // PID-3.4.1 is HD.1 inside CX.4.
    expect(typeMarkVersion(doc('PID', 3), 4, 1)).toBe('2.9');
    expect(typeMarkVersion(doc('PID', 5, '2.3'), 1)).toBe('2.9');
  });

  it('no mark for the parts of a data type that v2.9 no longer has, or for a part without a data type', () => {
    // ORC-7 is TQ: TQ.4 is TS, and TS.1 is DTM.
    expect(typeMarkVersion(doc('ORC', 7), 4)).toBe('');
    expect(typeMarkVersion(doc('ORC', 7), 4, 1)).toBe('');
    // TQ.1 is CQ, a data type of v2.9, but its place in TQ is not.
    expect(typeMarkVersion(doc('ORC', 7), 1, 1)).toBe('');
    // OBR-15 is SPS, DG1-7 is CE.
    expect(typeMarkVersion(doc('OBR', 15), 1)).toBe('');
    expect(typeMarkVersion(doc('OBR', 15), 1, 1)).toBe('');
    expect(typeMarkVersion(doc('DG1', 7), 1)).toBe('');
    // MSH-12 is VID: the tool has no part names for it.
    expect(typeMarkVersion(doc('MSH', 12), 1)).toBe('');
    // A part past the end of the data type.
    expect(typeMarkVersion(doc('PV1', 3), 99)).toBe('');
    // A primitive data type has no parts.
    expect(typeMarkVersion(doc('EVN', 2), 1)).toBe('');
  });

  it('no v2.9 mark for a field that v2.9 withdrew, nor for its parts: "withdrawn in v2.9" instead', () => {
    // PID-13 (XTN), PID-20 (DLN), ORC-22 (XAD) and DG1-12 (NM) are W in the v2.9 attribute tables.
    for (const [segment, field] of [['PID', 13], ['PID', 20], ['ORC', 22], ['DG1', 12], ['EVN', 1]] as const) {
      for (const version of ['2.9', '2.5.1', '2.3']) {
        const d = doc(segment, field, version);
        if (d.factsVersion !== '2.9') continue;
        expect(showsWithdrawn(d), `${d.id} ${version}`).toBe(true);
        expect(typeMarkVersion(d), `${d.id} ${version}`).toBe('');
        expect(typeMarkVersion(d, 1), `${d.id}.1 ${version}`).toBe('');
      }
    }
    expect(typeMarkVersion(doc('PID', 13, '2.9'), 2)).toBe('');
    // Fields that v2.9 keeps: the mark, and no "withdrawn".
    for (const [segment, field] of [['PID', 11], ['PID', 3], ['MSH', 9], ['PID', 40]] as const) {
      const d = doc(segment, field, '2.9');
      expect(showsWithdrawn(d), d.id).toBe(false);
      expect(typeMarkVersion(d), d.id).toBe('2.9');
    }
    expect(typeMarkVersion(doc('PID', 11, '2.9'), 6)).toBe('2.9');
    // When the field facts already say W, the page shows its own tag instead.
    expect(showsWithdrawn({ ...doc('PID', 13, '2.9'), opt: 'W' })).toBe(false);
    // Only for the v2.9 facts.
    expect(showsWithdrawn({ ...doc('PID', 13, '2.9'), factsVersion: '2.5.1' })).toBe(false);
  });

  it('for every field: "withdrawn in v2.9" exactly for the fields that v2.9 withdrew', () => {
    const shown = allFields.filter(({ segment, field }) => showsWithdrawn(getFieldDoc(segment, field, '2.9')!));
    expect(shown.length).toBe(50);
    for (const { segment, field } of shown) expect(getFieldDoc(segment, field)!.withdrawnInLatest, `${segment}-${field}`).toBe(true);
  });

  it('gives v2.9 for a part of OBX-5 when OBX-2 names a v2.9 data type (with the parsed segment)', () => {
    const obx = (type: string) =>
      parseMessage(['MSH|^~\\&|A|B|C|D|20261108||ORU^R01|1|P|2.5.1', `OBX|1|${type}|T^Test^L||POS^Positive^L`].join('\r')).segments[1]!;
    const d = doc('OBX', 5, '2.9');
    // Without the segment, OBX-5 is "varies": no part names, no mark.
    expect(typeMarkVersion(d, 1)).toBe('');
    expect(typeMarkVersion(d, 1, undefined, obx('CWE'))).toBe('2.9');
    expect(typeMarkVersion(d, 3, undefined, obx('CWE'))).toBe('2.9');
    // CE is a data type that v2.9 no longer has.
    expect(typeMarkVersion(d, 1, undefined, obx('CE'))).toBe('');
    // The tool has no part names for VID, and none for an unknown code.
    expect(typeMarkVersion(d, 1, undefined, obx('VID'))).toBe('');
    expect(typeMarkVersion(d, 1, undefined, obx('ZZ'))).toBe('');
  });

  it('lists only data types whose parts the tool has, and no v2.9 data type uses them for a part', () => {
    for (const type of OLDER_TYPES) expect(getDataTypeDoc(type)?.components.length, type).toBeGreaterThan(0);
    for (const { segment, field } of allFields) {
      const type = getFieldDoc(segment, field, '2.9')!.dataType;
      if (OLDER_TYPES.includes(type)) continue;
      for (const c of getDataTypeDoc(type)?.components ?? []) expect(OLDER_TYPES, `${type} ${c.id}`).not.toContain(c.dataType);
    }
  });
});

describe('fieldStates and stateIndex', () => {
  it.runIf(HAS_FIELD_HISTORY)('give the history entry that applies, for every field and version', () => {
    const problems: string[] = [];
    for (const { segment, field } of allFields) {
      for (const v of HISTORY_VERSIONS) {
        const doc = getFieldDoc(segment, field, v)!;
        const states = fieldStates(doc);
        const fv = getFieldVersion(segment, field, v)!;
        if (states !== fv.states) problems.push(`${doc.id} v${v}: states differ`);
        const i = stateIndex(doc, states);
        if (!doc.exists) {
          if (i !== -1) problems.push(`${doc.id} v${v}: index ${i} for a field that does not exist`);
          continue;
        }
        const s = states[i];
        if (!s || s.name !== doc.name || s.dataType !== doc.dataType || s.opt !== doc.opt || s.max !== doc.max) {
          problems.push(`${doc.id} v${v}: index ${i} does not match the version`);
        }
        if (states[i + 1] && HISTORY_VERSIONS.indexOf(states[i + 1]!.from) <= HISTORY_VERSIONS.indexOf(v)) {
          problems.push(`${doc.id} v${v}: a later entry also applies`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('uses the latest entry for a doc without a version', () => {
    const doc = getFieldDoc('PID', 8)!;
    const states = fieldStates(doc);
    expect(stateIndex(doc, states)).toBe(states.length - 1);
  });

  it.runIf(!HAS_FIELD_HISTORY)('give no history without the field history file, so the page shows no history list', () => {
    for (const { segment, field } of allFields) {
      for (const v of HISTORY_VERSIONS) {
        const doc = getFieldDoc(segment, field, v)!;
        expect(fieldStates(doc), `${doc.id} v${v}`).toEqual([]);
        expect(laterValues(doc, 'name'), `${doc.id} v${v}`).toEqual([]);
        expect(laterValues(doc, 'dataType'), `${doc.id} v${v}`).toEqual([]);
      }
    }
  });
});

describe('laterValues', () => {
  it('has nothing later for v2.9', () => {
    for (const { segment, field } of allFields) {
      const doc = getFieldDoc(segment, field, '2.9')!;
      expect(laterValues(doc, 'name'), doc.id).toEqual([]);
      expect(laterValues(doc, 'dataType'), doc.id).toEqual([]);
    }
  });

  it('ends with the v2.9 name and data type, for every field and version', () => {
    const problems: string[] = [];
    for (const { segment, field } of allFields) {
      const latest = getFieldDoc(segment, field)!;
      for (const v of HISTORY_VERSIONS) {
        const doc = getFieldDoc(segment, field, v)!;
        const names = laterValues(doc, 'name');
        const types = laterValues(doc, 'dataType');
        if ((names.at(-1)?.value ?? doc.name) !== latest.name) problems.push(`${doc.id} v${v}: last name`);
        if ((types.at(-1)?.value ?? doc.dataType) !== latest.dataType) problems.push(`${doc.id} v${v}: last data type`);
        for (const later of [...names, ...types]) {
          if (HISTORY_VERSIONS.indexOf(later.from) <= HISTORY_VERSIONS.indexOf(v)) problems.push(`${doc.id} v${v}: ${later.from} is not later`);
        }
        const froms = names.map((n) => n.from);
        if (new Set(froms).size !== froms.length) problems.push(`${doc.id} v${v}: a version twice`);
      }
    }
    expect(problems).toEqual([]);
  });
});

describe('codes with an end version (OBX-2 CE and TS, until v2.5.1)', () => {
  const en = messagesFor('en');
  const ar = messagesFor('ar');
  const values = getFieldDoc('OBX', 2)!.values!;
  const ce = values.find((v) => v.code === 'CE')!;
  const nm = values.find((v) => v.code === 'NM')!;
  const cwe = values.find((v) => v.code === 'CWE')!;

  it('shows "until" only for codes with an end', () => {
    expect(codeUntilTag(ce, en)).toBe('Until v2.5.1');
    expect(codeUntilTag(ce, ar)).toBe('حتى v2.5.1');
    expect(codeUntilTag(nm, en)).toBe('');
    expect(codeUntilTag(cwe, ar)).toBe('');
  });

  it('marks the code when the version in use is later than its end', () => {
    expect(codeRemoved(ce, versionView('2.5.1', AUTO))).toBe(false);
    expect(codeRemoved(ce, versionView('2.3', AUTO))).toBe(false);
    expect(codeRemoved(ce, versionView('2.6', AUTO))).toBe(true);
    expect(codeRemoved(ce, versionView('2.5.1', '2.9'))).toBe(true);
    expect(codeRemoved(ce, versionView('2.9', '2.4'))).toBe(false);
    // No version in MSH-12: the page uses v2.9.
    expect(codeRemoved(ce, versionView(undefined, AUTO))).toBe(true);
    expect(codeRemoved(nm, versionView('2.9', AUTO))).toBe(false);
  });

  it('says when the message holds such a code, in English and Arabic', () => {
    expect(codeNotes(values, ['CE'], versionView('2.6', AUTO), en)).toEqual([
      'Code CE was removed after v2.5.1, but the message says v2.6.',
    ]);
    expect(codeNotes(values, ['TS'], versionView('2.5.1', '2.7'), en)).toEqual([
      'Code TS was removed after v2.5.1. It does not exist in v2.7, the version you picked.',
    ]);
    expect(codeNotes(values, ['CE'], versionView('2.6', AUTO), ar)).toEqual([
      'حُذف الرمز CE بعد الإصدار v2.5.1، لكن الرسالة تذكر الإصدار v2.6.',
    ]);
    expect(codeNotes(values, ['TS'], versionView('2.5.1', '2.7'), ar)).toEqual([
      'حُذف الرمز TS بعد الإصدار v2.5.1. وهو غير موجود في الإصدار v2.7 الذي اخترته.',
    ]);
  });

  it('names the version the page uses when MSH-12 has no version it knows', () => {
    for (const message of [undefined, '', '2.10', 'abc']) {
      expect(codeNotes(values, ['CE'], versionView(message, AUTO), en), String(message)).toEqual([
        'Code CE was removed after v2.5.1. It does not exist in v2.9, the version the page uses.',
      ]);
      expect(codeNotes(values, ['CE'], versionView(message, AUTO), ar), String(message)).toEqual([
        'حُذف الرمز CE بعد الإصدار v2.5.1. وهو غير موجود في الإصدار v2.9 الذي تستخدمه الصفحة.',
      ]);
    }
    // A message version with spaces around it still counts as the message version.
    expect(codeNotes(values, ['CE'], versionView(' 2.6 ', AUTO), en)).toEqual([
      'Code CE was removed after v2.5.1, but the message says v2.6.',
    ]);
    // An old version (v2.2) still has CE and TS.
    expect(codeNotes(values, ['CE', 'TS'], versionView('2.2', AUTO), en)).toEqual([]);
  });

  it('says nothing when the code exists in the version in use, or is not in the message', () => {
    for (const v of ['2.3', '2.4', '2.5', '2.5.1']) {
      expect(codeNotes(values, ['CE', 'TS'], versionView(v, AUTO), en), v).toEqual([]);
    }
    expect(codeNotes(values, ['NM'], versionView('2.9', AUTO), en)).toEqual([]);
    expect(codeNotes(values, [], versionView('2.9', AUTO), en)).toEqual([]);
  });

  it('keeps the note for codes added later, in the order of the code table', () => {
    // A v2.5.1 message chosen as v2.3 cannot hold CWE (added in v2.6). And
    // a v2.6 message cannot hold CE, but can hold CWE.
    expect(codeNotes(values, ['CWE'], versionView('2.5.1', AUTO), en)).toEqual([
      format(en.codeAddedLater, { code: 'CWE', since: '2.6', version: '2.5.1' }),
    ]);
    expect(codeNotes(values, ['CWE', 'CE'], versionView('2.6', AUTO), en)).toEqual([
      format(en.codeRemoved, { code: 'CE', until: '2.5.1', version: '2.6' }),
    ]);
    expect(codeNotes(values, ['TS', 'CWE'], versionView('2.9', '2.5'), ar)).toEqual([
      format(ar.codeAddedLaterChosen, { code: 'CWE', since: '2.6', version: '2.5' }),
    ]);
  });
});
