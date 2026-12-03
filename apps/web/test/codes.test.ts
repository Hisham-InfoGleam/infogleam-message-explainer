// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// Code tables in the panel (lib/codes.ts): the caption by the type of the
// table in HL7 v2.9, the own table of a clicked component, and the calm
// hints about codes.

import { getFieldDoc, getTableDoc, parseMessage, type ParsedMessage } from '@infogleam/message-explainer-core';
import { describe, expect, it } from 'vitest';
import { format, messagesFor, type Lang } from '../src/i18n';
import { fieldHints, hintText, partCode, partCodes, sourceLine, tableCaption } from '../src/lib/codes';
import { SAMPLES } from '../src/lib/samples';
import { partInfo, type Selection } from '../src/lib/selection';

const LANGS: Lang[] = ['en', 'ar'];
const en = messagesFor('en');
const ar = messagesFor('ar');

/** The Lesson 1 sample: MSH, EVN, PID, PV1. */
const LESSON = SAMPLES['lesson1-adt-a01'];
/** The Lesson 1 sample with "US" instead of "USA" in PID-11.6. */
const LESSON_US = LESSON.replace('^12345^USA|', '^12345^US|');

function part(m: ParsedMessage, key: string): ReturnType<typeof partInfo> {
  const [seg = 0, field = 0, rep = 1, comp, sub] = key.split(':').map(Number);
  const sel: Selection = { seg, field, rep, comp, sub };
  return partInfo(m, sel, '2.5.1');
}

describe('tableCaption (by the type of the table in HL7 v2.9)', () => {
  it('names an HL7 table, a user-defined table and an outside source', () => {
    expect(tableCaption('0003', en, 'en')).toBe('Common codes from HL7 table 0003');
    expect(tableCaption('0004', en, 'en')).toBe('Codes HL7 suggests for user-defined table 0004');
    expect(tableCaption('0399', en, 'en')).toBe('Table 0399: ISO 3166 country codes with three letters');
    // HL7-EXT works like an HL7 table.
    expect(tableCaption('0396', en, 'en')).toBe('Common codes from HL7 table 0396');
    // A table that v2.9 does not have, and no table at all.
    expect(tableCaption('0053', en, 'en')).toBe('Common codes from HL7 table 0053');
    expect(tableCaption(undefined, en, 'en')).toBe(en.codes);
    expect(tableCaption('0003', ar, 'ar')).toBe(format(ar.codesFrom, { table: '0003' }));
    expect(tableCaption('0004', ar, 'ar')).toBe(format(ar.codesUser, { table: '0004' }));
    expect(tableCaption('0399', ar, 'ar')).toBe('الجدول 0399: رموز الدول المكوّنة من ثلاثة أحرف وفق معيار ISO 3166');
  });

  it('gives the user-defined caption to the user-defined tables of the field lists', () => {
    // Tables that the page captioned as "HL7 table" before.
    for (const table of ['0001', '0004', '0052', '0063', '0069', '0127', '0128', '0131']) {
      expect(getTableDoc(table)?.type, table).toBe('User');
      for (const lang of LANGS) {
        const t = messagesFor(lang);
        expect(tableCaption(table, t, lang), table).toBe(format(t.codesUser, { table }));
      }
    }
  });

  it('gives a source line only for an External table', () => {
    expect(sourceLine('0399', en, 'en')).toBe(tableCaption('0399', en, 'en'));
    expect(sourceLine('0340', en, 'en')).toBe('Table 0340: procedure code modifiers, defined outside HL7');
    for (const table of ['0003', '0004', '0396', '0053', undefined]) expect(sourceLine(table, en, 'en'), String(table)).toBe('');
  });
});

describe('partCodes (the own table of a clicked component)', () => {
  const m = parseMessage(LESSON);

  it('MSH-9.2 has table 0003 with A01, the list of EVN-1', () => {
    const c = partCodes(part(m, '0:9:1:2')!, en, 'en')!;
    expect([c.table, c.caption, c.code, c.hint]).toEqual(['0003', 'Common codes from HL7 table 0003', 'A01', '']);
    expect(c.values).toBe(getFieldDoc('EVN', 1)!.values);
    expect(c.values!.map((v) => v.code)).toContain('A01');
  });

  it('MSH-9.3 has table 0354 with ADT_A01', () => {
    const c = partCodes(part(m, '0:9:1:3')!, en, 'en')!;
    expect([c.table, c.caption, c.code]).toEqual(['0354', 'Common codes from HL7 table 0354', 'ADT_A01']);
    expect(c.values!.map((v) => v.code)).toEqual(expect.arrayContaining(['ADT_A01', 'ORU_R01', 'OML_O21', 'SIU_S12', 'DFT_P03', 'MDM_T01']));
  });

  it('MSH-9.1, MSH-11.1 and MSH-12.1 share the list of their field', () => {
    for (const [key, field, table] of [['0:9:1:1', 9, '0076'], ['0:11:1:1', 11, '0103'], ['0:12:1:1', 12, '0104']] as const) {
      const p = part(parseMessage(LESSON.replace('|P|2.5.1', '|P^T|2.5.1^USA')), key)!;
      const c = partCodes(p, en, 'en')!;
      expect(c.table, key).toBe(table);
      expect(c.values, key).toBe(getFieldDoc('MSH', field)!.values);
    }
  });

  it('PID-3.5 has 0203 with MR, PID-13.2 0201 with PRN, PID-13.3 0202 with PH', () => {
    const cases = [
      ['2:3:1:5', '0203', 'MR'],
      ['2:13:1:2', '0201', 'PRN'],
      ['2:13:1:3', '0202', 'PH'],
    ] as const;
    for (const [key, table, code] of cases) {
      const c = partCodes(part(m, key)!, en, 'en')!;
      expect([c.table, c.code, c.caption], key).toEqual([table, code, `Common codes from HL7 table ${table}`]);
      expect(c.values!.some((v) => v.code === code), key).toBe(true);
    }
  });

  it('a component without a table shows no list, never the list of its field', () => {
    // PID-5.1 (family name), PID-13.1 (withdrawn telephone number), PID-3.1 (ID number).
    for (const key of ['2:5:1:1', '2:13:1:1', '2:3:1:1', '3:7:1:2']) expect(partCodes(part(m, key)!, en, 'en'), key).toBeUndefined();
    // PV1-3.1 has user-defined table 0302, which has no list: nothing to show.
    expect(partCodes(part(m, '3:3:1:1')!, en, 'en')).toBeUndefined();
    // A field is not a component.
    expect(partCodes(part(m, '0:9')!, en, 'en')).toBeUndefined();
  });

  it('PID-11.6 names the outside source of table 0399, with no list', () => {
    const c = partCodes(part(m, '2:11:1:6')!, en, 'en')!;
    expect([c.table, c.caption, c.values, c.code, c.hint]).toEqual([
      '0399',
      'Table 0399: ISO 3166 country codes with three letters',
      undefined,
      'USA',
      '',
    ]);
  });

  it('PID-11.6 with US: the calm two-letter hint, in English and Arabic', () => {
    const us = parseMessage(LESSON_US);
    for (const lang of LANGS) {
      const t = messagesFor(lang);
      const c = partCodes(part(us, '2:11:1:6')!, t, lang)!;
      expect(c.hint).toBe(format(t.hintTwoLetters, { table: '0399', version: '2.9' }));
    }
    expect(partCodes(part(us, '2:11:1:6')!, en, 'en')!.hint).toBe(
      'Two letters. In HL7 v2.9, table 0399 uses the three-letter ISO 3166 codes, for example USA instead of US. Many systems send two letters, so check what the receiver expects.',
    );
  });

  it('marks the code of a component, or its first sub-component', () => {
    const sub = parseMessage(LESSON.replace('778899^^^DEMO_HOSP^MR', '778899^^^DEMO_HOSP&1.2.3&ISO^MR'));
    expect(partCode(part(sub, '2:3:1:4')!)).toBe('DEMO_HOSP');
    expect(partCode(part(sub, '2:3:1:4:3')!)).toBe('ISO');
    expect(partCodes(part(sub, '2:3:1:4:3')!, en, 'en')!.table).toBe('0301');
    expect(partCode(part(m, '2:3:1:5')!)).toBe('MR');
  });

  it('a code that is not in a complete HL7 list gets the calm hint; other tables do not', () => {
    const odd = parseMessage(LESSON.replace('555-0101^PRN^PH', '555-0101^PRX^PH').replace('^Demo City^^12345^USA', '^Demo City^^12345^USA^Q'));
    expect(partCodes(part(odd, '2:13:1:2')!, en, 'en')!.hint).toBe('This code is not in HL7 table 0201 (v2.9).');
    // 0190 (address type) has a short list, not the whole table: no hint.
    expect(partCodes(part(odd, '2:11:1:7')!, en, 'en')!.hint).toBe('');
    // 0003 is not complete: no hint for an unknown event.
    const event = parseMessage(LESSON.replace('ADT^A01^ADT_A01', 'ADT^Z99^ADT_A01'));
    expect(partCodes(part(event, '0:9:1:2')!, en, 'en')!.hint).toBe('');
  });
});

describe('fieldHints (calm hints in the field panel)', () => {
  const seg = (text: string, index: number) => parseMessage(text).segments[index]!;
  const fieldOf = (text: string, index: number, field: number) => seg(text, index).fields.find((f) => f.position === field)!;

  it('PID-11 with US: one hint at PID-11.6; none with USA', () => {
    const us = parseMessage(LESSON_US);
    expect(fieldHints(us.segments[2]!, fieldOf(LESSON_US, 2, 11), en)).toEqual([
      { places: 'PID-11.6', text: hintText('two-letters', '0399', en) },
    ]);
    expect(fieldHints(parseMessage(LESSON).segments[2]!, fieldOf(LESSON, 2, 11), en)).toEqual([]);
  });

  it('lists all the places of one hint in one line', () => {
    const text = LESSON.replace('^12345^USA|', '^12345^US~1 Other St^^Demo City^^12345^GB|');
    expect(fieldHints(seg(text, 2), fieldOf(text, 2, 11), ar)).toEqual([
      { places: 'PID-11.6, PID-11[2].6', text: format(ar.hintTwoLetters, { table: '0399', version: '2.9' }) },
    ]);
  });

  it('a field without parts: no place, just the hint', () => {
    const text = LESSON.replace('|P|2.5.1', '|P|2.5.1|||XX');
    expect(fieldHints(seg(text, 0), fieldOf(text, 0, 15), en)).toEqual([{ places: '', text: 'This code is not in HL7 table 0155 (v2.9).' }]);
    // MSH-17 (country, table 0399) with two letters.
    const country = LESSON.replace('|P|2.5.1', '|P|2.5.1|||||US');
    expect(fieldHints(seg(country, 0), fieldOf(country, 0, 17), en)).toEqual([{ places: '', text: hintText('two-letters', '0399', en) }]);
  });

  it('no hint for an empty value, the HL7 null, a code of the table, or a user-defined table', () => {
    for (const value of ['AL', '""']) {
      const text = LESSON.replace('|P|2.5.1', `|P|2.5.1|||${value}`);
      expect(fieldHints(seg(text, 0), fieldOf(text, 0, 15), en), value).toEqual([]);
    }
    // PV1-2 (table 0004, user-defined, with every suggested code in the list).
    const text = LESSON.replace('PV1|1|I|', 'PV1|1|ZZ|');
    expect(fieldHints(seg(text, 3), fieldOf(text, 3, 2), en)).toEqual([]);
  });
});
