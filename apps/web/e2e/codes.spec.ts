// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// Code tables in the explanation panel: the own table of a clicked
// component, the caption by the type of the table in HL7 v2.9, the calm
// hints about codes, the full lists from HL7 Terminology, the text
// "withdrawn in v2.9", the texts that now state v2.9 facts, and the
// segments MSA, NTE, SPM and TQ1. In English and Arabic, on a wide screen
// and a phone.

import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page, type Request } from '@playwright/test';
import { ar, en, explain, loadSample, sampleText, scrollsSideways, watchErrors } from './helpers';

/** The Lesson 1 sample: MSH, EVN, PID and PV1. */
const LESSON = sampleText('lesson1-adt-a01');
/** The Lesson 1 sample with "US" instead of "USA" in PID-11.6. */
const LESSON_US = LESSON.replace('^12345^USA|', '^12345^US|');
/** The made-up v2.9 lab order: MSH, PID, PV1, ORC, TQ1, OBR, NTE and SPM. */
const ORDER = sampleText('v29-oml-o21');

type Texts = typeof en;

/** Fill the {placeholders} of a page text. */
function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''));
}

/** The full lists that the page loads (codes and English meanings from HL7 Terminology). */
const THO = JSON.parse(
  readFileSync(new URL('../../../packages/core/src/dictionary/hl7-terminology.json', import.meta.url), 'utf8'),
) as { source: { version: string }; tables: Record<string, [string, string][]> };

/** The number of codes of a table in HL7 Terminology. */
const fullCount = (table: string): number => THO.tables[table]!.length;

/** The second script file of the page, with the full lists. */
const FULL_FILE = /\/tools\/message-explainer\/assets\/hl7-terminology-[\w-]+\.js$/;

/** A segment explanation from the explanation files. */
function segmentText(segment: string): {
  title: { en: string; ar: string };
  fields: Record<string, { summary: { en: string; ar: string } }>;
} {
  const path = `../../../packages/core/src/dictionary/explanations/${segment}.json`;
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

/** A field explanation from the explanation files. */
function fieldText(segment: string, id: string): Record<string, { en: string; ar: string } | string> {
  const path = `../../../packages/core/src/dictionary/explanations/${segment}.json`;
  const doc = JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as {
    fields: Record<string, Record<string, { en: string; ar: string } | string>>;
  };
  return doc.fields[id]!;
}

const panelOf = (page: Page) => page.locator('aside.explain');

/** On a phone the sheet covers the page: close it with Escape. */
async function closeSheet(page: Page): Promise<void> {
  const panel = panelOf(page);
  if ((page.viewportSize()?.width ?? 1280) < 700 && (await panel.getAttribute('class'))?.includes('open')) {
    await page.keyboard.press('Escape');
    await expect(panel).not.toHaveClass(/open/);
  }
}

/**
 * Open the explanation of a place in the message view. A component is
 * clicked. A field is opened with the keyboard (Enter on the field), because
 * a click inside a field with components lands on a component.
 */
async function open(page: Page, key: string, label: string): Promise<Locator> {
  const panel = panelOf(page);
  await closeSheet(page);
  const place = page.locator(`.mv [data-k="${key}"]`);
  if (key.split(':').length > 2) {
    await place.click();
  } else {
    await place.focus();
    await page.keyboard.press('Enter');
  }
  await expect(panel).toHaveClass(/open/);
  await expect(panel.locator('#xp-title')).toContainText(label);
  // A field, not one of its components.
  if (key.split(':').length === 2) await expect(panel.locator('#xp-title')).not.toContainText(`${label}.`);
  return panel;
}

/** The row of a code in a code list. */
const row = (list: Locator, code: string) =>
  list.locator('tbody tr').filter({ has: list.page().locator('code', { hasText: new RegExp(`^${code}$`) }) });

/** The components of the spec: each has its own table, and the message code is marked. */
const PARTS = [
  { key: '0:9:1:2', label: 'MSH-9.2', table: '0003', code: 'A01' },
  { key: '0:9:1:3', label: 'MSH-9.3', table: '0354', code: 'ADT_A01' },
  { key: '2:3:1:5', label: 'PID-3.5', table: '0203', code: 'MR' },
  { key: '2:13:1:2', label: 'PID-13.2', table: '0201', code: 'PRN' },
  { key: '2:13:1:3', label: 'PID-13.3', table: '0202', code: 'PH' },
];

/** Check the own table of a component: caption, one marked row, and no list of the field. */
async function expectOwnTable(panel: Locator, t: Texts, table: string, code: string): Promise<void> {
  const list = panel.locator('.xp-codes table.codes');
  await expect(list).toHaveCount(1);
  await expect(list.locator('caption')).toHaveText(fill(t.codesFrom, { table }));
  await expect(list.locator('tr.current')).toHaveCount(1);
  await expect(row(list, code)).toHaveClass(/current/);
  await expect(row(list, code).locator('.tag-current')).toHaveText(t.inMessage);
  // The list of the field is not repeated under the component.
  await expect(panel.locator('#xp-field table.codes')).toHaveCount(0);
  // A calm list: no warning.
  await expect(panel.locator('.xp-codes .warning')).toHaveCount(0);
}

test.describe('the code table of a component', () => {
  test('MSH-9.2, MSH-9.3, PID-3.5, PID-13.2 and PID-13.3 show their own table, with the code marked', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    for (const p of PARTS) {
      const panel = await open(page, p.key, p.label);
      await expectOwnTable(panel, en, p.table, p.code);
    }
    // MSH-9.2: table 0003 with A01 marked, not the list of MSH-9 (table 0076 with ADT).
    const panel = await open(page, '0:9:1:2', 'MSH-9.2');
    await expect(panel.getByText(fill(en.codesFrom, { table: '0076' }), { exact: true })).toHaveCount(0);
    await expect(row(panel.locator('.xp-codes table.codes'), 'ADT')).toHaveCount(0);

    // In Arabic: the same tables, with Arabic captions.
    await page.locator('.lang-btn').click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    for (const p of PARTS) {
      const arPanel = await open(page, p.key, p.label);
      await expectOwnTable(arPanel, ar, p.table, p.code);
    }
    expect(errors).toEqual([]);
  });

  test('a component without a table shows no list; a field keeps its list', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    // PID-5.1 (family name), PID-3.1 (ID number) and PV1-3.1 (user-defined table without a list).
    for (const [key, label] of [
      ['2:5:1:1', 'PID-5.1'],
      ['2:3:1:1', 'PID-3.1'],
      ['3:3:1:1', 'PV1-3.1'],
    ]) {
      const panel = await open(page, key!, label!);
      await expect(panel.locator('table.codes'), label).toHaveCount(0);
      await expect(panel.locator('.xp-codes'), label).toHaveCount(0);
    }
    // The field MSH-9 keeps its own list (table 0076) with ADT marked.
    const panel = await open(page, '0:9', 'MSH-9');
    const list = panel.locator('#xp-field table.codes');
    await expect(list.locator('caption')).toHaveText(fill(en.codesFrom, { table: '0076' }));
    await expect(row(list, 'ADT')).toHaveClass(/current/);
    await expect(panel.locator('.xp-codes')).toHaveCount(0);
  });

  test('a field and a component with the same table share one list', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    const codesOf = async (list: Locator) => list.locator('tbody tr code').allTextContents();
    const evn = await open(page, '1:1', 'EVN-1');
    const fieldList = await codesOf(evn.locator('#xp-field table.codes'));
    const part = await open(page, '0:9:1:2', 'MSH-9.2');
    expect(await codesOf(part.locator('.xp-codes table.codes'))).toEqual(fieldList);
    expect(fieldList).toContain('A01');
  });
});

test.describe('captions by the type of the table in HL7 v2.9', () => {
  test('HL7, user-defined and outside tables, in English and Arabic', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    for (const t of [en, ar]) {
      if (t === ar) await page.locator('.lang-btn').click();
      // PV1-2 (table 0004) and PID-8 (table 0001) are user-defined tables.
      for (const [key, label, table] of [
        ['3:2', 'PV1-2', '0004'],
        ['2:8', 'PID-8', '0001'],
      ]) {
        const panel = await open(page, key!, label!);
        await expect(panel.locator('#xp-field table.codes caption')).toHaveText(fill(t.codesUser, { table: table! }));
      }
      // EVN-1 (table 0003) is an HL7 table.
      const evn = await open(page, '1:1', 'EVN-1');
      await expect(evn.locator('#xp-field table.codes caption')).toHaveText(fill(t.codesFrom, { table: '0003' }));
      // PID-11.6 (table 0399): the outside source, and no list.
      const country = await open(page, '2:11:1:6', 'PID-11.6');
      const source = t === en ? 'ISO 3166 country codes with three letters' : 'رموز الدول المكوّنة من ثلاثة أحرف وفق معيار ISO 3166';
      await expect(country.locator('.xp-codes .code-source')).toHaveText(fill(t.codesExternal, { table: '0399', source }));
      await expect(country.locator('table.codes')).toHaveCount(0);
      await expect(country.locator('.code-hint')).toHaveCount(0);
    }
  });
});

test.describe('calm hints about codes', () => {
  test('two letters: a hint for US, none for USA, and a note in the message checks', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await explain(page, LESSON_US);
    const hint = fill(en.hintTwoLetters, { table: '0399', version: '2.9' });
    expect(hint).toBe(
      'Two letters. In HL7 v2.9, table 0399 uses the three-letter ISO 3166 codes, for example USA instead of US. Many systems send two letters, so check what the receiver expects.',
    );
    // The component panel.
    let panel = await open(page, '2:11:1:6', 'PID-11.6');
    const partHint = panel.locator('.xp-codes .code-hint');
    await expect(partHint).toHaveText(hint);
    await expect(partHint).toHaveAttribute('role', 'note');
    // Calm: no warning style and no icon.
    await expect(panel.locator('.warning, .code-hint svg, .code-hint .tag-warn')).toHaveCount(0);
    expect(await partHint.evaluate((el) => el.classList.contains('hint'))).toBe(true);
    // The field panel: the place and the hint.
    panel = await open(page, '2:11', 'PID-11');
    await expect(panel.locator('#xp-field .code-hint')).toHaveText(`PID-11.6: ${hint}`);
    await expect(panel.locator('.warning')).toHaveCount(0);
    // The message checks: only a note, at PID-11.6, with a "Why?" text and its source.
    await expect(page.locator('.mv [data-k="2:11:1:6"]')).toHaveClass(/chk-note/);
    const summary = page.locator('#checks-summary');
    // Only notes: the list starts folded.
    await expect(summary).toHaveAttribute('aria-expanded', 'false');
    await summary.click();
    const items = page.locator('.checks-items .chk-item');
    await expect(items).toHaveCount(1);
    const item = items.filter({ has: page.locator('.chk-pos', { hasText: /^PID-11\.6$/ }) });
    await expect(item.locator('.chk-sentence')).toHaveText(fill(en.checks.sentences.C1, { latest: '2.9', table: '0399' }));
    await item.locator('.chk-why summary').click();
    await expect(item.locator('.chk-why')).toContainText(en.checks.rules.C1);
    await expect(item.locator('.chk-why')).toContainText('HL7 v2.9, chapter 2C, table 0399');

    // Arabic.
    await page.locator('.lang-btn').click();
    panel = await open(page, '2:11:1:6', 'PID-11.6');
    await expect(panel.locator('.xp-codes .code-hint')).toHaveText(fill(ar.hintTwoLetters, { table: '0399', version: '2.9' }));
    await expect(item.locator('.chk-sentence')).toContainText(fill(ar.checks.sentences.C1, { latest: '2.9', table: '0399' }));

    // USA: no hint and no note.
    await page.locator('.lang-btn').click();
    await explain(page, LESSON);
    panel = await open(page, '2:11:1:6', 'PID-11.6');
    await expect(panel.locator('.code-hint')).toHaveCount(0);
    panel = await open(page, '2:11', 'PID-11');
    await expect(panel.locator('.code-hint')).toHaveCount(0);
    await expect(page.locator('.mv [data-k="2:11:1:6"]')).not.toHaveClass(/chk-note/);
    expect(errors).toEqual([]);
  });

  test('not in the table: only for a complete HL7 list, never for "" or a user-defined table', async ({ page }) => {
    await page.goto('./');
    // Made-up changes: PRX in PID-13.2 (table 0201, complete) and ZZ in PV1-2 (table 0004, user-defined).
    await explain(page, LESSON.replace('555-0101^PRN^PH', '555-0101^PRX^PH').replace('PV1|1|I|', 'PV1|1|ZZ|'));
    const hint = fill(en.hintNotInTable, { table: '0201', version: '2.9' });
    expect(hint).toBe('This code is not in HL7 table 0201 (v2.9).');
    let panel = await open(page, '2:13:1:2', 'PID-13.2');
    const list = panel.locator('.xp-codes table.codes');
    await expect(list.locator('caption')).toHaveText(fill(en.codesFrom, { table: '0201' }));
    await expect(list.locator('tr.current')).toHaveCount(0);
    await expect(panel.locator('.xp-codes .code-hint')).toHaveText(hint);
    await expect(panel.locator('.warning')).toHaveCount(0);
    // The code of a complete list in the same field: no hint.
    panel = await open(page, '2:13:1:3', 'PID-13.3');
    await expect(panel.locator('.code-hint')).toHaveCount(0);
    // The field panel and the message checks.
    panel = await open(page, '2:13', 'PID-13');
    await expect(panel.locator('#xp-field .code-hint')).toHaveText(`PID-13.2: ${hint}`);
    await expect(page.locator('.mv [data-k="2:13:1:2"]')).toHaveClass(/chk-note/);
    // A user-defined table never gets the hint.
    panel = await open(page, '3:2', 'PV1-2');
    await expect(panel.locator('.code-hint')).toHaveCount(0);
    await expect(page.locator('.mv [data-k="3:2"]')).not.toHaveClass(/chk-note/);
    // Arabic.
    await page.locator('.lang-btn').click();
    panel = await open(page, '2:13:1:2', 'PID-13.2');
    await expect(panel.locator('.xp-codes .code-hint')).toHaveText(fill(ar.hintNotInTable, { table: '0201', version: '2.9' }));

    // The HL7 null "" is not a code: no hint.
    await page.locator('.lang-btn').click();
    await explain(page, LESSON.replace('555-0101^PRN^PH', '555-0101^""^PH'));
    panel = await open(page, '2:13:1:2', 'PID-13.2');
    await expect(panel.locator('.code-hint')).toHaveCount(0);
  });

  test('the hints show for every version, because they name v2.9', async ({ page }) => {
    await page.goto('./');
    await explain(page, LESSON_US);
    const hint = fill(en.hintTwoLetters, { table: '0399', version: '2.9' });
    for (const version of ['2.3', '2.7', '2.9', 'auto']) {
      await page.locator('#explain-as').selectOption(version);
      const panel = await open(page, '2:11:1:6', 'PID-11.6');
      await expect(panel.locator('.xp-codes .code-hint'), version).toHaveText(hint);
    }
  });
});

test.describe('fields that HL7 v2.9 withdrew', () => {
  test('show "withdrawn in v2.9" instead of the v2.9 mark, in English and Arabic', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    for (const t of [en, ar]) {
      if (t === ar) await page.locator('.lang-btn').click();
      const note = fill(t.withdrawnIn, { version: '2.9' });
      // PID-13 is withdrawn in v2.9: the note, no mark.
      let panel = await open(page, '2:13', 'PID-13');
      await expect(panel.locator('.xp-meta .withdrawn-note')).toHaveText(note);
      await expect(panel.locator('.xp-meta .type-mark')).toHaveCount(0);
      // Calm: no warning style and no icon.
      await expect(panel.locator('.withdrawn-note.tag-warn, .withdrawn-note svg')).toHaveCount(0);
      // Its component: no mark; "About the field" says it.
      panel = await open(page, '2:13:1:2', 'PID-13.2');
      await expect(panel.locator('.xp-meta .type-mark, .xp-meta .withdrawn-note')).toHaveCount(0);
      await expect(panel.locator('#xp-field .fp-meta .withdrawn-note')).toHaveText(note);
      // EVN-1 is withdrawn too; PID-11 is not.
      panel = await open(page, '1:1', 'EVN-1');
      await expect(panel.locator('.xp-meta .withdrawn-note')).toHaveText(note);
      panel = await open(page, '2:11', 'PID-11');
      await expect(panel.locator('.xp-meta .type-mark')).toHaveText('v2.9');
      await expect(panel.locator('.withdrawn-note')).toHaveCount(0);
    }
  });
});

test.describe('texts that state v2.9 facts', () => {
  test('PID-13, PID-11 and the ORM message type, in English and Arabic', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    const pid13 = fieldText('PID', 'PID-13');
    const pid11 = fieldText('PID', 'PID-11');
    for (const lang of ['en', 'ar'] as const) {
      if (lang === 'ar') await page.locator('.lang-btn').click();
      let panel = await open(page, '2:13', 'PID-13');
      const details = (pid13.details as { en: string; ar: string })[lang];
      await expect(panel.locator('#xp-field')).toContainText(details);
      await expect(panel.locator('#xp-field code', { hasText: '^PRN^PH^^1^555^5550100' })).toHaveCount(1);
      panel = await open(page, '2:11', 'PID-11');
      await expect(panel.locator('#xp-field')).toContainText((pid11.details as { en: string; ar: string })[lang]);
    }
    expect((pid13.details as { en: string }).en).toContain('Component 1 (number as text) is withdrawn in v2.9, but many systems still send it.');
    expect((pid11.details as { en: string }).en).toContain('6 country (table 0399: the three-letter ISO 3166 code, for example USA)');

    // An ORM^O01 message now has a meaning in the information bar.
    await page.locator('.lang-btn').click();
    await loadSample(page, 'v24-orm-o01');
    await expect(page.locator('.info-bar')).toContainText('Order message (deprecated in v2.9)');
    await page.locator('.lang-btn').click();
    await expect(page.locator('.info-bar')).toContainText('رسالة طلب (متروكة في v2.9)');
  });
});

/** The full list area of a code table: the button and, when open, the list. */
const fullArea = (scope: Locator) => scope.locator('.full-codes');

/** Open the full list and wait until it is there. */
async function openFull(area: Locator, t: Texts, rows: number): Promise<Locator> {
  const button = area.locator('button.full-toggle');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(button).toHaveText(t.fullHide);
  const list = area.locator('table.full-table');
  await expect(list.locator('tbody tr')).toHaveCount(rows);
  return list;
}

/** The codes and meanings of a table that hold the text, as the filter finds them. */
function matches(table: string, text: string): number {
  const needle = text.toLowerCase();
  return THO.tables[table]!.filter(([code, display]) => code.toLowerCase().includes(needle) || display.toLowerCase().includes(needle)).length;
}

test.describe('the full list of a table from HL7 Terminology', () => {
  test('MSH-9.2: loads only when opened, marks the code, filters and hides, in English and Arabic', async ({ page, context, baseURL }) => {
    const errors = watchErrors(page);
    const requests: Request[] = [];
    context.on('request', (r) => requests.push(r));
    const loads = () => requests.filter((r) => FULL_FILE.test(r.url()));
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    // The first visit does not load the full lists.
    let panel = await open(page, '0:9:1:2', 'MSH-9.2');
    let area = fullArea(panel.locator('.xp-codes'));
    const count = fullCount('0003');
    expect(count).toBe(384);
    await expect(area.locator('button.full-toggle')).toHaveText(fill(en.fullShow, { count }));
    expect(loads()).toEqual([]);

    let list = await openFull(area, en, count);
    // One GET request for the second file of the page, from the same site.
    expect(loads().map((r) => [r.method(), new URL(r.url()).origin])).toEqual([['GET', new URL(baseURL!).origin]]);
    await expect(area.locator('.full-title')).toHaveText(fill(en.fullTitle, { table: '0003' }));
    await expect(list).toHaveAccessibleName(fill(en.fullTitle, { table: '0003' }));
    await expect(area.locator('.full-note')).toHaveText([en.fullNote, fill(en.fullSource, { version: THO.source.version })]);
    // A01 is marked, and its meaning is in English.
    await expect(list.locator('tr.current')).toHaveCount(1);
    await expect(row(list, 'A01')).toHaveClass(/current/);
    await expect(row(list, 'A01').locator('.tag-current')).toHaveText(en.inMessage);
    await expect(row(list, 'A01').locator('td').nth(1)).toHaveAttribute('lang', 'en');
    await expect(row(list, 'A01').locator('td').nth(1)).toHaveAttribute('dir', 'ltr');
    // The short list above stays as it was.
    await expect(panel.locator('.xp-codes table.codes').first().locator('caption')).toHaveText(fill(en.codesFrom, { table: '0003' }));

    // The filter: codes and meanings, the count, and a line when nothing matches.
    const filter = area.getByRole('searchbox', { name: en.fullFilter });
    const status = area.locator('.search-count');
    await expect(status).toHaveText(fill(en.fullCount, { shown: count, count }));
    const box = area.locator('.full-box');
    const height = (await box.boundingBox())!.height;
    await filter.fill('O21');
    const found = matches('0003', 'O21');
    expect(found).toBeGreaterThan(0);
    await expect(list.locator('tbody tr')).toHaveCount(found);
    await expect(status).toHaveText(fill(en.fullCount, { shown: found, count }));
    await expect(row(list, 'O21')).toHaveCount(1);
    // The box keeps its height, so the panel does not jump.
    expect((await box.boundingBox())!.height).toBe(height);
    await filter.fill('no code has this text');
    await expect(list.locator('tbody tr')).toHaveCount(0);
    await expect(area.locator('.full-none')).toHaveText(en.fullNone);
    await filter.fill('');
    await expect(list.locator('tbody tr')).toHaveCount(count);

    // Hide it.
    await area.locator('button.full-toggle').click();
    await expect(area.locator('button.full-toggle')).toHaveAttribute('aria-expanded', 'false');
    await expect(area.locator('table.full-table')).toHaveCount(0);

    // In Arabic: Arabic texts, and the meanings stay in English, left to right.
    await page.locator('.lang-btn').click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    panel = await open(page, '0:9:1:2', 'MSH-9.2');
    area = fullArea(panel.locator('.xp-codes'));
    await expect(area.locator('button.full-toggle')).toHaveText(fill(ar.fullShow, { count }));
    list = await openFull(area, ar, count);
    await expect(area.locator('.full-title')).toHaveText(fill(ar.fullTitle, { table: '0003' }));
    await expect(area.locator('.full-note')).toHaveText([ar.fullNote, ar.fullEnglish, fill(ar.fullSource, { version: THO.source.version })]);
    await expect(area.getByRole('searchbox', { name: ar.fullFilter })).toBeEnabled();
    await expect(area.locator('.search-count')).toHaveText(fill(ar.fullCount, { shown: count, count }));
    const meaning = row(list, 'A01').locator('td').nth(1);
    await expect(meaning).toHaveAttribute('lang', 'en');
    await expect(meaning).toHaveAttribute('dir', 'ltr');
    await expect(row(list, 'A01').locator('.tag-current')).toHaveText(ar.inMessage);
    await expect(row(list, 'A01').locator('.tag-current')).toHaveAttribute('lang', 'ar');
    // The file is loaded once.
    expect(loads()).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  test('no button when the short list holds every code; the button alone when there is no short list', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    // PID-13.3 (table 0202): the short list has all 10 codes.
    let panel = await open(page, '2:13:1:3', 'PID-13.3');
    await expect(panel.locator('.xp-codes table.codes')).toHaveCount(1);
    await expect(panel.locator('.full-codes')).toHaveCount(0);
    // MSA-1 (table 0008): the field list has all 6 codes.
    await loadSample(page, 'v29-ack-o21');
    panel = await open(page, '1:1', 'MSA-1');
    await expect(panel.locator('#xp-field table.codes caption')).toHaveText(fill(en.codesFrom, { table: '0008' }));
    await expect(panel.locator('.full-codes')).toHaveCount(0);

    // SPM-11 (user-defined table 0369) has no short list: the button names the table.
    const role = ORDER.replace('HL70488||||||||||2026', 'HL70488||||P||||||2026');
    expect(role).not.toBe(ORDER);
    await explain(page, role);
    for (const t of [en, ar]) {
      if (t === ar) await page.locator('.lang-btn').click();
      panel = await open(page, '7:11', 'SPM-11');
      const area = fullArea(panel.locator('#xp-field'));
      await expect(panel.locator('#xp-field table.codes')).toHaveCount(0);
      await expect(area.locator('button.full-toggle')).toHaveText(fill(t.fullShowTableUser, { count: 12, table: '0369' }));
      const list = await openFull(area, t, fullCount('0369'));
      await expect(area.locator('.full-title')).toHaveText(fill(t.fullTitleUser, { table: '0369' }));
      // A short list: no filter box and no box of fixed height.
      await expect(area.getByRole('searchbox')).toHaveCount(0);
      await expect(area.locator('.full-box-long')).toHaveCount(0);
      await expect(row(list, 'P')).toHaveClass(/current/);
      await area.locator('button.full-toggle').click();
    }

    // The field SPM-4 (table 0487) has a short list and a full list.
    await page.locator('.lang-btn').click();
    panel = await open(page, '7:4', 'SPM-4');
    const area = fullArea(panel.locator('#xp-field'));
    await expect(area.locator('button.full-toggle')).toHaveText(fill(en.fullShow, { count: fullCount('0487') }));
    const list = await openFull(area, en, fullCount('0487'));
    await expect(row(list, 'BLD')).toHaveClass(/current/);
  });

  test('the list works with the keyboard', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    const panel = await open(page, '0:9:1:3', 'MSH-9.3');
    const area = fullArea(panel.locator('.xp-codes'));
    const button = area.locator('button.full-toggle');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(area.locator('table.full-table tbody tr')).toHaveCount(fullCount('0354'));
    // Tab goes to the filter box, then to the box of the list, which scrolls with the keys.
    await page.keyboard.press('Tab');
    await expect(area.getByRole('searchbox', { name: en.fullFilter })).toBeFocused();
    await page.keyboard.type('ADT_A0');
    await expect(area.locator('table.full-table tbody tr')).toHaveCount(matches('0354', 'ADT_A0'));
    await page.keyboard.press('Tab');
    const box = area.getByRole('region', { name: fill(en.fullTitle, { table: '0354' }) });
    await expect(box).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(button).toBeFocused();
    await page.keyboard.press('Space');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('the calm hint for more HL7 tables', () => {
  test('SPM-4 with a made-up code gets the hint and a note; another coding system gets neither', async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('./');
    // A made-up specimen type in SPM-4, with the HL7 name of table 0487 as its coding system.
    await explain(page, ORDER.replace('BLD^Whole blood^HL70487', 'XYZ^Made-up specimen^HL70487'));
    const hint = fill(en.hintNotInTable, { table: '0487', version: '2.9' });
    expect(hint).toBe('This code is not in HL7 table 0487 (v2.9).');
    let panel = await open(page, '7:4:1:1', 'SPM-4.1');
    await expect(panel.locator('.xp-codes .code-hint')).toHaveText(hint);
    await expect(panel.locator('.xp-codes table.codes tr.current')).toHaveCount(0);
    await expect(panel.locator('.warning')).toHaveCount(0);
    // The field panel and the message checks: one note at SPM-4.1.
    panel = await open(page, '7:4', 'SPM-4');
    await expect(panel.locator('#xp-field .code-hint')).toHaveText(`SPM-4.1: ${hint}`);
    await expect(page.locator('.mv [data-k="7:4:1:1"]')).toHaveClass(/chk-note/);
    const summary = page.locator('#checks-summary');
    await expect(summary).toHaveText('Checked against HL7 v2.9: 1 note');
    await summary.click();
    const item = page.locator('.checks-items .chk-item');
    await expect(item).toHaveCount(1);
    await expect(item.locator('.chk-pos')).toHaveText('SPM-4.1');
    await expect(item.locator('.chk-sentence')).toHaveText(fill(en.checks.sentences.C2, { latest: '2.9', table: '0487' }));
    await item.locator('.chk-why summary').click();
    await expect(item.locator('.chk-why')).toContainText(en.checks.rules.C2);
    // Arabic.
    await page.locator('.lang-btn').click();
    panel = await open(page, '7:4:1:1', 'SPM-4.1');
    await expect(panel.locator('.xp-codes .code-hint')).toHaveText(fill(ar.hintNotInTable, { table: '0487', version: '2.9' }));
    await expect(item.locator('.chk-sentence')).toHaveText(fill(ar.checks.sentences.C2, { latest: '2.9', table: '0487' }));
    await page.locator('.lang-btn').click();

    // The same code with a local coding system: no hint and no note.
    await explain(page, ORDER.replace('BLD^Whole blood^HL70487', 'XYZ^Made-up specimen^L'));
    panel = await open(page, '7:4:1:1', 'SPM-4.1');
    await expect(panel.locator('.code-hint')).toHaveCount(0);
    await expect(page.locator('.mv [data-k="7:4:1:1"]')).not.toHaveClass(/chk-note/);
    await expect(summary).toHaveText(fill(en.checks.summaryNone, { version: '2.9' }));
    expect(errors).toEqual([]);
  });

  test('an event type that HL7 does not have gets the hint, a local Z event does not', async ({ page }) => {
    await page.goto('./');
    await explain(page, ORDER.replace('OML^O21^OML_O21', 'OML^X21^OML_O21'));
    let panel = await open(page, '0:9:1:2', 'MSH-9.2');
    await expect(panel.locator('.xp-codes .code-hint')).toHaveText(fill(en.hintNotInTable, { table: '0003', version: '2.9' }));
    await explain(page, ORDER.replace('OML^O21^OML_O21', 'OML^Z21^OML_O21'));
    panel = await open(page, '0:9:1:2', 'MSH-9.2');
    await expect(panel.locator('.code-hint')).toHaveCount(0);
  });
});

test.describe('the segments MSA, NTE, SPM and TQ1', () => {
  /** The heading of a segment in the field list. */
  const heading = (page: Page, name: string) =>
    page.locator('section.segment').filter({ has: page.locator('.seg-code', { hasText: new RegExp(`^${name}$`) }) });

  test('the acknowledgment sample: MSA is explained and checked, in English and Arabic', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await loadSample(page, 'v29-ack-o21');
    const msa = segmentText('MSA');
    for (const t of [en, ar]) {
      const lang = t === en ? 'en' : 'ar';
      if (t === ar) await page.locator('.lang-btn').click();
      await expect(page.locator('#checks-summary')).toHaveText(fill(t.checks.summaryNone, { version: '2.9' }));
      await expect(heading(page, 'MSA').locator('.seg-title')).toHaveText(msa.title[lang]);
      // No "not checked yet" note on the segment.
      await expect(page.locator('.mv-row').nth(1).locator('[role="rowheader"]')).not.toHaveClass(/chk-note/);
      // MSA-1: its explanation and table 0008 with CA marked.
      let panel = await open(page, '1:1', 'MSA-1');
      await expect(panel.locator('#xp-field')).toContainText(msa.fields['MSA-1']!.summary[lang]);
      const list = panel.locator('#xp-field table.codes');
      await expect(list.locator('caption')).toHaveText(fill(t.codesFrom, { table: '0008' }));
      await expect(row(list, 'CA')).toHaveClass(/current/);
      // MSA-2 names the message it answers.
      panel = await open(page, '1:2', 'MSA-2');
      await expect(panel.locator('#xp-field')).toContainText(msa.fields['MSA-2']!.summary[lang]);
    }
    expect(errors).toEqual([]);
  });

  test('the lab order sample: TQ1, NTE and SPM are explained, with no differences', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await loadSample(page, 'v29-oml-o21');
    const rows = { TQ1: 4, NTE: 6, SPM: 7 } as const;
    for (const t of [en, ar]) {
      const lang = t === en ? 'en' : 'ar';
      if (t === ar) await page.locator('.lang-btn').click();
      await expect(page.locator('#checks-summary')).toHaveText(fill(t.checks.summaryNone, { version: '2.9' }));
      for (const [name, index] of Object.entries(rows)) {
        await expect(heading(page, name).locator('.seg-title'), name).toHaveText(segmentText(name).title[lang]);
        await expect(page.locator('.mv-row').nth(index).locator('[role="rowheader"]'), name).not.toHaveClass(/chk-note/);
      }
      // TQ1-9 (user-defined table 0485): R marked, and the full list offers the codes HL7 suggests.
      let panel = await open(page, '4:9', 'TQ1-9');
      await expect(panel.locator('#xp-field')).toContainText(segmentText('TQ1').fields['TQ1-9']!.summary[lang]);
      await expect(panel.locator('#xp-field table.codes caption')).toHaveText(fill(t.codesUser, { table: '0485' }));
      await expect(row(panel.locator('#xp-field table.codes'), 'R')).toHaveClass(/current/);
      await expect(fullArea(panel.locator('#xp-field')).locator('button.full-toggle')).toHaveText(
        fill(t.fullShowUser, { count: fullCount('0485') }),
      );
      // NTE-3: the note itself.
      panel = await open(page, '6:3', 'NTE-3');
      await expect(panel.locator('#xp-field')).toContainText(segmentText('NTE').fields['NTE-3']!.summary[lang]);
      // SPM-4: table 0487 with BLD marked.
      panel = await open(page, '7:4', 'SPM-4');
      await expect(panel.locator('#xp-field')).toContainText(segmentText('SPM').fields['SPM-4']!.summary[lang]);
      await expect(panel.locator('#xp-field table.codes caption')).toHaveText(fill(t.codesFrom, { table: '0487' }));
      await expect(row(panel.locator('#xp-field table.codes'), 'BLD')).toHaveClass(/current/);
    }
    expect(errors).toEqual([]);
  });
});

test.describe('code tables on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('the full list fits the sheet and filters, with no sideways scroll, in English and Arabic', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    for (const t of [en, ar]) {
      if (t === ar) await page.locator('.lang-btn').click();
      const panel = await open(page, '0:9:1:3', 'MSH-9.3');
      await expect(panel).toBeInViewport();
      const area = fullArea(panel.locator('.xp-codes'));
      await area.locator('button.full-toggle').scrollIntoViewIfNeeded();
      const list = await openFull(area, t, fullCount('0354'));
      const box = area.locator('.full-box');
      await box.scrollIntoViewIfNeeded();
      await expect(box).toBeInViewport();
      // The marked code is inside the box.
      const inBox = await box.boundingBox();
      const marked = await row(list, 'ADT_A01').boundingBox();
      expect(marked!.y).toBeGreaterThanOrEqual(inBox!.y - 1);
      expect(marked!.y + marked!.height).toBeLessThanOrEqual(inBox!.y + inBox!.height + 1);
      expect(await scrollsSideways(page), t === en ? 'en' : 'ar').toBe(false);
      await area.getByRole('searchbox', { name: t.fullFilter }).fill('ADT_A0');
      await expect(list.locator('tbody tr')).toHaveCount(matches('0354', 'ADT_A0'));
      expect(await scrollsSideways(page)).toBe(false);
      await area.locator('button.full-toggle').click();
      await closeSheet(page);
    }
    expect(errors).toEqual([]);
  });

  test('MSA-1 and the hint on SPM-4.1 fit the sheet, in English and Arabic', async ({ page }) => {
    await page.goto('./');
    await explain(page, sampleText('v29-ack-o21'));
    for (const t of [en, ar]) {
      if (t === ar) await page.locator('.lang-btn').click();
      const panel = await open(page, '1:1', 'MSA-1');
      await expect(panel).toBeInViewport();
      await expect(panel.locator('#xp-field table.codes caption')).toHaveText(fill(t.codesFrom, { table: '0008' }));
      expect(await scrollsSideways(page)).toBe(false);
    }
    await closeSheet(page);
    await page.locator('.lang-btn').click();
    await explain(page, ORDER.replace('BLD^Whole blood^HL70487', 'XYZ^Made-up specimen^HL70487'));
    for (const t of [en, ar]) {
      if (t === ar) await page.locator('.lang-btn').click();
      const panel = await open(page, '7:4:1:1', 'SPM-4.1');
      const hint = panel.locator('.xp-codes .code-hint');
      await hint.scrollIntoViewIfNeeded();
      await expect(hint).toBeInViewport();
      await expect(hint).toHaveText(fill(t.hintNotInTable, { table: '0487', version: '2.9' }));
      expect(await scrollsSideways(page)).toBe(false);
    }
  });

  test('the own table of a component and the two-letter hint fit the sheet, in English and Arabic', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    for (const t of [en, ar]) {
      if (t === ar) await page.locator('.lang-btn').click();
      for (const p of [PARTS[0]!, PARTS[2]!]) {
        const panel = await open(page, p.key, p.label);
        await expect(panel).toBeInViewport();
        await expectOwnTable(panel, t, p.table, p.code);
        await panel.locator('.xp-codes').scrollIntoViewIfNeeded();
        await expect(panel.locator('.xp-codes table.codes')).toBeInViewport();
        expect(await scrollsSideways(page), `${p.label} ${t === en ? 'en' : 'ar'}`).toBe(false);
      }
    }
    // The two-letter hint, in English and in Arabic. The helper presses the English Explain button.
    await closeSheet(page);
    await page.locator('.lang-btn').click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await explain(page, LESSON_US);
    for (const t of [en, ar]) {
      if (t === ar) await page.locator('.lang-btn').click();
      const panel = await open(page, '2:11:1:6', 'PID-11.6');
      const hint = panel.locator('.xp-codes .code-hint');
      await hint.scrollIntoViewIfNeeded();
      await expect(hint).toBeInViewport();
      await expect(hint).toHaveText(fill(t.hintTwoLetters, { table: '0399', version: '2.9' }));
      expect(await scrollsSideways(page)).toBe(false);
    }
    expect(errors).toEqual([]);
  });

  test('withdrawn in v2.9 fits the sheet', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    for (const t of [en, ar]) {
      if (t === ar) await page.locator('.lang-btn').click();
      const panel = await open(page, '2:13', 'PID-13');
      await expect(panel.locator('.xp-meta .withdrawn-note')).toHaveText(fill(t.withdrawnIn, { version: '2.9' }));
      await expect(panel.locator('.xp-meta .withdrawn-note')).toBeInViewport();
      expect(await scrollsSideways(page)).toBe(false);
    }
  });
});
