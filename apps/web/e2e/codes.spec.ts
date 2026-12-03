// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// Code tables in the explanation panel: the own table of a clicked
// component, the caption by the type of the table in HL7 v2.9, the calm
// hints about codes, the text "withdrawn in v2.9", and the texts that now
// state v2.9 facts. In English and Arabic, on a wide screen and a phone.

import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { ar, en, explain, loadSample, sampleText, scrollsSideways, watchErrors } from './helpers';

/** The Lesson 1 sample: MSH, EVN, PID and PV1. */
const LESSON = sampleText('lesson1-adt-a01');
/** The Lesson 1 sample with "US" instead of "USA" in PID-11.6. */
const LESSON_US = LESSON.replace('^12345^USA|', '^12345^US|');

type Texts = typeof en;

/** Fill the {placeholders} of a page text. */
function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? '');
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

test.describe('code tables on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });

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
