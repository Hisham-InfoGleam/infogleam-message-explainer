// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// The main features of the built page, in a real browser.

import { HAS_FIELD_HISTORY } from '@infogleam/message-explainer-core';
import { expect, test } from '@playwright/test';
import {
  ar,
  arabicName,
  boxText,
  en,
  explain,
  fakeWebsite,
  loadSample,
  messageWithVersion,
  sampleText,
  scrollsSideways,
  SITE_HOME,
  templatePattern,
  watchErrors,
} from './helpers';

test.describe('page load', () => {
  test('loads with no console errors and has the security policy', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await expect(page.locator('h1')).toContainText(en.appName);
    const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
    expect(policy).toContain("connect-src 'none'");
    expect(policy).toContain("default-src 'self'");
    await loadSample(page, 'adt-a01');
    expect(errors).toEqual([]);
  });

  test('the policy blocks network requests from the page', async ({ page }) => {
    await page.goto('./');
    const blocked = await page.evaluate(async () => {
      try {
        await fetch('https://example.com/');
        return false;
      } catch {
        return true;
      }
    });
    expect(blocked).toBe(true);
  });

  test('the English page loads no font file, and the Arabic page loads the Arabic font', async ({ page }) => {
    const fonts: string[] = [];
    page.on('request', (r) => {
      if (r.resourceType() === 'font') fonts.push(new URL(r.url()).pathname);
    });
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    await page.locator('.mv [data-k="2:5"]').click();
    await expect(page.locator('aside.explain')).toBeVisible();
    // The language button says "العربية" in the system font.
    await expect(page.locator('.lang-btn')).toHaveText(en.language);
    await page.evaluate(() => document.fonts.ready);
    expect(fonts).toEqual([]);

    await page.locator('.lang-btn').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect.poll(() => fonts.length).toBeGreaterThan(0);
    for (const font of fonts) expect(font).toMatch(/^\/tools\/message-explainer\/assets\/[^/]+\.woff2$/);
  });
});

test.describe('samples', () => {
  const ids = Object.keys(en.samples as Record<string, string>);

  for (const id of ids) {
    test(`sample ${id} shows its segments`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto('./');
      await loadSample(page, id);
      const names = sampleText(id)
        .split('\r')
        .filter((line) => line !== '')
        .map((line) => line.slice(0, 3));
      await expect(page.locator('.mv-row [role="rowheader"]')).toHaveText(names);
      await expect(page.locator('section.segment h2 .seg-code')).toHaveText(names);
      await expect(page.locator('nav.segments a')).toHaveText(names);
      expect(errors).toEqual([]);
    });
  }

  test('the samples line has a visible label, a placeholder and three groups, lessons first, under the actions', async ({ page }) => {
    await page.goto('./');
    const pick = page.locator('#sample-pick');
    // The label is visible and tied to the list.
    await expect(page.locator('label[for="sample-pick"]')).toHaveText(en.samplePrompt);
    await expect(page.getByLabel(en.samplePrompt)).toHaveCount(1);
    // The placeholder is shown, so the list never looks like a setting.
    await expect(pick).toHaveValue('');
    await expect(pick.locator('option').first()).toHaveText(en.samplePlaceholder);
    await expect(pick.locator('optgroup')).toHaveCount(3);
    expect(await pick.locator('optgroup').evaluateAll((groups) => groups.map((g) => g.getAttribute('label')))).toEqual([
      en.sampleGroups.lessons,
      en.sampleGroups.admission,
      en.sampleGroups.lab,
    ]);
    const values = (n: number) => pick.locator(`optgroup:nth-of-type(${n}) option`).evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
    expect(await values(1)).toEqual(['lesson1-adt-a01']);
    expect(await values(2)).toEqual(['v22-adt-a01', 'v23-adt-a01', 'adt-a01', 'v28-adt-a08', 'v29-adt-a04']);
    expect(await values(3)).toEqual(['v24-orm-o01', 'oru-r01', 'v251-oru-r01', 'v27-oru-r01', 'v29-oml-o21', 'v29-ack-o21']);
    await expect(pick.locator('option[value="lesson1-adt-a01"]')).toHaveText('Lesson 1: patient admission (ADT^A01)');
    // One place for samples: no sample buttons.
    await expect(page.getByRole('button', { name: /sample/i })).toHaveCount(0);
    // The samples line comes after the action row, apart from Explain.
    const actions = await page.locator('.actions').boundingBox();
    const line = await page.locator('.sample-line').boundingBox();
    expect(line!.y).toBeGreaterThanOrEqual(actions!.y + actions!.height);
  });

  test('choosing a sample loads it and explains it at once', async ({ page }) => {
    await page.goto('./');
    await page.locator('#sample-pick').selectOption('v28-adt-a08');
    await expect(page.locator('#message')).toHaveValue(boxText(sampleText('v28-adt-a08')));
    await expect(page.locator('.mv-row')).toHaveCount(4);
    await expect(page.locator('#sample-pick')).toHaveValue('v28-adt-a08');
    await expect(page.locator('.sample-confirm')).toHaveCount(0);
  });

  test('the list shows the placeholder again after an edit or an opened file', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'adt-a01');
    await page.locator('#message').press('Control+End');
    await page.locator('#message').press('X');
    await expect(page.locator('#sample-pick')).toHaveValue('');

    await loadSample(page, 'oru-r01');
    await expect(page.locator('#sample-pick')).toHaveValue('oru-r01');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: en.openFile }).click();
    await (await chooser).setFiles({ name: 'made-up.hl7', mimeType: 'text/plain', buffer: Buffer.from(sampleText('v24-orm-o01')) });
    await expect(page.locator('.mv-row')).toHaveCount(5);
    await expect(page.locator('#sample-pick')).toHaveValue('');
  });

  test('the user\'s own text is not replaced without a yes, and Cancel keeps it', async ({ page }) => {
    await page.goto('./');
    const box = page.locator('#message');
    const pick = page.locator('#sample-pick');
    const question = page.locator('.sample-confirm');
    const own = messageWithVersion('2.5');

    // Typed or pasted text: ask first.
    await box.fill(own);
    await pick.selectOption('adt-a01');
    await expect(question).toBeVisible();
    await expect(question.locator('#sample-confirm-text')).toHaveText(en.sampleReplace);
    // Screen readers read the question with its buttons.
    await expect(page.getByRole('group', { name: en.sampleReplace })).toBeVisible();
    await expect(box).toHaveValue(boxText(own));
    // The safe answer has the focus.
    await expect(question.getByRole('button', { name: en.sampleReplaceNo, exact: true })).toBeFocused();
    await question.getByRole('button', { name: en.sampleReplaceNo, exact: true }).click();
    await expect(question).toHaveCount(0);
    await expect(box).toHaveValue(boxText(own));
    await expect(pick).toHaveValue('');
    await expect(pick).toBeFocused();

    // Escape answers "Cancel" too.
    await pick.selectOption('oru-r01');
    await expect(question).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(question).toHaveCount(0);
    await expect(box).toHaveValue(boxText(own));
    await expect(pick).toHaveValue('');

    // Typing while the question is open closes it, and nothing is replaced.
    await pick.selectOption('oru-r01');
    await expect(question).toBeVisible();
    await box.press('Control+End');
    await box.press('Y');
    await expect(question).toHaveCount(0);
    await expect(pick).toHaveValue('');
    await expect(box).toHaveValue(boxText(own) + 'Y');

    // Replace loads and explains the sample.
    await pick.selectOption('adt-a01');
    await question.getByRole('button', { name: en.sampleReplaceYes, exact: true }).click();
    await expect(box).toHaveValue(boxText(sampleText('adt-a01')));
    await expect(page.locator('.mv-row')).toHaveCount(5);
    await expect(pick).toHaveValue('adt-a01');

    // An unchanged sample is replaced without a question.
    await pick.selectOption('v23-adt-a01');
    await expect(question).toHaveCount(0);
    await expect(box).toHaveValue(boxText(sampleText('v23-adt-a01')));

    // An edited sample is the user's text: ask first.
    await box.press('Control+End');
    await box.press('X');
    await pick.selectOption('v28-adt-a08');
    await expect(question).toBeVisible();
    await question.getByRole('button', { name: en.sampleReplaceNo, exact: true }).click();
    await expect(box).toHaveValue(new RegExp(`X$`));

    // An opened file is the user's text: ask first.
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: en.openFile }).click();
    await (await chooser).setFiles({ name: 'made-up.hl7', mimeType: 'text/plain', buffer: Buffer.from(own) });
    await expect(page.locator('.mv-row')).toHaveCount(3);
    await pick.selectOption('v28-adt-a08');
    await expect(question).toBeVisible();
    await question.getByRole('button', { name: en.sampleReplaceNo, exact: true }).click();
    await expect(box).toHaveValue(boxText(own));

    // An empty box (or only spaces) needs no question.
    await box.fill('   ');
    await pick.selectOption('v28-adt-a08');
    await expect(question).toHaveCount(0);
    await expect(box).toHaveValue(boxText(sampleText('v28-adt-a08')));
  });

  test('the samples line and the question in Arabic', async ({ page }) => {
    await page.goto('./');
    await page.locator('.lang-btn').click();
    await expect(page.locator('label[for="sample-pick"]')).toHaveText(ar.samplePrompt);
    await expect(page.locator('#sample-pick option').first()).toHaveText(ar.samplePlaceholder);
    expect(await page.locator('#sample-pick optgroup').evaluateAll((groups) => groups.map((g) => g.getAttribute('label')))).toEqual([
      ar.sampleGroups.lessons,
      ar.sampleGroups.admission,
      ar.sampleGroups.lab,
    ]);
    await expect(page.locator('#sample-pick option[value="lesson1-adt-a01"]')).toHaveText('الدرس 1: إدخال مريض (ADT^A01)');
    await expect(page.locator('#sample-pick option[value="v29-adt-a04"]')).toHaveText(ar.samples['v29-adt-a04']);
    await expect(page.locator('#message')).toHaveAttribute('placeholder', ar.placeholder);
    await expect(page.locator('p.intro')).toHaveText(ar.intro);
    // The Arabic hint in the empty box reads right to left; a message is left to right.
    const direction = () => page.locator('#message').evaluate((el) => getComputedStyle(el).direction);
    expect(await direction()).toBe('rtl');
    await page.locator('#message').fill(messageWithVersion('2.5'));
    expect(await direction()).toBe('ltr');
    await page.locator('#sample-pick').selectOption('adt-a01');
    await expect(page.locator('#sample-confirm-text')).toHaveText(ar.sampleReplace);
    await expect(page.locator('.sample-confirm button')).toHaveText([ar.sampleReplaceYes, ar.sampleReplaceNo]);
  });
});

test.describe('first screen', () => {
  test('the tagline stays, and the intro line adds something new', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.tagline')).toHaveText(en.tagline);
    await expect(page.locator('p.intro')).toHaveText(en.intro);
    await expect(page.locator('section.start ol.steps li')).toHaveCount(3);
  });

  test('the box hint is short, and the drop tip is in the helper line on wide screens', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('#message')).toHaveAttribute('placeholder', en.placeholder);
    expect(await page.locator('#message').evaluate((el) => getComputedStyle(el).direction)).toBe('ltr');
    await expect(page.locator('.privacy .shortcut', { hasText: en.dropHint })).toBeVisible();
    await expect(page.locator('.privacy .shortcut', { hasText: en.shortcutHint })).toBeVisible();
  });

  test('Mask and Copy show only when the box holds a message', async ({ page }) => {
    await page.goto('./');
    const mask = page.getByRole('button', { name: en.mask, exact: true });
    const copy = page.getByRole('button', { name: en.copyMasked, exact: true });
    await expect(page.getByRole('button', { name: en.explain, exact: true })).toBeVisible();
    await expect(mask).toHaveCount(0);
    await expect(copy).toHaveCount(0);
    await page.locator('#message').fill(messageWithVersion('2.5'));
    await expect(mask).toBeVisible();
    await expect(copy).toBeVisible();
    // Explain stays the one primary button.
    await expect(page.locator('.actions button.primary')).toHaveText(en.explain);
    await expect(page.locator('.actions button')).toHaveCount(3);
    await page.locator('#message').fill('   ');
    await expect(mask).toHaveCount(0);
    await expect(copy).toHaveCount(0);
  });

  test('at 1024 px the action row has no lone wrapped button', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto('./');
    await expect(page.locator('.actions button')).toHaveCount(1);
    await page.locator('#message').fill(messageWithVersion('2.5'));
    const tops = () => page.locator('.actions button').evaluateAll((b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
    expect(await tops()).toHaveLength(3);
    expect(new Set(await tops()).size).toBe(1);
    // The Arabic labels are longer; they fit on one row too.
    await page.locator('.lang-btn').click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    expect(new Set(await tops()).size).toBe(1);
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 375, height: 812 } });

    test('Explain fills the row, and the wide-screen tips are hidden', async ({ page }) => {
      await page.goto('./');
      const explainBox = await page.getByRole('button', { name: en.explain, exact: true }).boundingBox();
      const rowBox = await page.locator('.actions').boundingBox();
      expect(Math.abs(explainBox!.width - rowBox!.width)).toBeLessThanOrEqual(1);
      await expect(page.locator('.privacy .shortcut', { hasText: en.dropHint })).toBeHidden();
      await expect(page.locator('#message')).toHaveAttribute('placeholder', en.placeholder);
      // The list fits the screen.
      const pickBox = await page.locator('#sample-pick').boundingBox();
      expect(pickBox!.x + pickBox!.width).toBeLessThanOrEqual(375);
    });
  });
});

test.describe('links to the InfoGleam website', () => {
  // The accessible names: the visible text (or the symbol's name) and a
  // note for screen readers that a new tab opens.
  const names = (t: typeof en) => ({ logo: `${t.siteLogo} ${t.newTab}`, link: `${t.siteLink} ${t.newTab}` });

  test('the symbol and the text link go to the website in a new tab, in English and Arabic', async ({ page }) => {
    await page.goto('./');
    for (const [t, dir] of [
      [en, 'ltr'],
      [ar, 'rtl'],
    ] as const) {
      if (dir === 'rtl') await page.locator('.lang-btn').click();
      await expect(page.locator('html')).toHaveAttribute('dir', dir);
      const logo = page.getByRole('link', { name: names(t).logo, exact: true });
      const link = page.getByRole('link', { name: names(t).link, exact: true });
      for (const l of [logo, link]) {
        await expect(l).toBeVisible();
        await expect(l).toHaveAttribute('href', SITE_HOME);
        await expect(l).toHaveAttribute('target', '_blank');
        await expect(l).toHaveAttribute('rel', 'noopener');
      }
      // The symbol is the only thing in its link; the visible text says where it goes.
      await expect(logo.locator('.brand-symbol svg')).toBeVisible();
      await expect(link).toHaveText(`${t.siteLink} ${t.newTab}`);
      await expect(link.locator('.sr-only')).toHaveText(t.newTab);
    }
  });

  test('the name and tagline still go to the start of the tool', async ({ page }) => {
    await page.goto('./#/terms');
    const home = page.locator('h1 a');
    await expect(home).toHaveAttribute('href', '#/');
    await expect(home).toContainText(en.appName);
    await expect(home).toContainText(en.tagline);
    // The heading holds only the name and the tagline; the symbol's link is outside it.
    await expect(page.locator('h1 a')).toHaveCount(1);
    await expect(page.locator('h1 .brand-logo')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveAccessibleName(/website/i);
    await home.click();
    await expect(page.locator('#message')).toBeVisible();
  });

  test('the text link looks like a link, and Explain stays the only main button', async ({ page }) => {
    await page.goto('./');
    const style = await page.locator('a.site-link').evaluate((el) => {
      const s = getComputedStyle(el);
      return { underline: s.textDecorationLine, background: s.backgroundColor, border: s.borderStyle };
    });
    expect(style.underline).toContain('underline');
    expect(style.background).toBe('rgba(0, 0, 0, 0)');
    expect(style.border).toBe('none');
    await expect(page.locator('.primary')).toHaveCount(1);
    await expect(page.locator('.primary')).toHaveText(en.explain);
  });

  test('a click opens the website in a new tab, and the message stays in the tool, explained', async ({ page, context }) => {
    await fakeWebsite(context);
    await page.goto('./');
    await explain(page, sampleText('adt-a01'));
    for (const which of ['logo', 'link'] as const) {
      const opened = context.waitForEvent('page');
      await page.getByRole('link', { name: names(en)[which], exact: true }).click();
      const site = await opened;
      await site.waitForLoadState();
      expect(site.url(), which).toBe(SITE_HOME);
      // rel="noopener": the website cannot reach back into the tool.
      expect(await site.evaluate(() => window.opener), which).toBeNull();
      await site.close();
      // The tool did not leave its page.
      await expect(page).toHaveURL(/\/tools\/message-explainer\/$/);
      await expect(page.locator('#message')).toHaveValue(boxText(sampleText('adt-a01')));
      await expect(page.locator('.mv-row')).toHaveCount(5);
    }
  });

  test('the arrow and the order follow the reading direction', async ({ page }) => {
    await page.goto('./');
    const parts = () =>
      page.evaluate(() => {
        const mid = (sel: string) => {
          const r = document.querySelector(sel)!.getBoundingClientRect();
          return r.left + r.width / 2;
        };
        return {
          link: mid('a.site-link'),
          arrow: mid('a.site-link .icon'),
          lang: mid('.lang-btn'),
          transform: getComputedStyle(document.querySelector('a.site-link .icon')!).transform,
        };
      });
    // English: the arrow after the text, pointing right; the language button at the far right.
    const ltr = await parts();
    expect(ltr.arrow).toBeGreaterThan(ltr.link);
    expect(ltr.lang).toBeGreaterThan(ltr.link);
    expect(ltr.transform).toBe('none');
    // Arabic: all mirrored, and the arrow points left.
    await page.locator('.lang-btn').click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    const rtl = await parts();
    expect(rtl.arrow).toBeLessThan(rtl.link);
    expect(rtl.lang).toBeLessThan(rtl.link);
    expect(rtl.transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 375, height: 812 } });

    test('the text link sits next to the language button, so the header does not grow', async ({ page }) => {
      await page.goto('./');
      for (const dir of ['ltr', 'rtl']) {
        if (dir === 'rtl') await page.locator('.lang-btn').click();
        await expect(page.locator('html')).toHaveAttribute('dir', dir);
        const link = page.locator('a.site-link');
        const linkBox = (await link.boundingBox())!;
        const langBox = (await page.locator('.lang-btn').boundingBox())!;
        // One row: the middles are at the same height.
        expect(Math.abs(linkBox.y + linkBox.height / 2 - (langBox.y + langBox.height / 2)), dir).toBeLessThanOrEqual(2);
        // Both fit on the screen.
        for (const box of [linkBox, langBox]) {
          expect(box.x, dir).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, dir).toBeLessThanOrEqual(375);
        }
        // The header is as tall as without the link.
        const height = () => page.locator('header').evaluate((el) => el.getBoundingClientRect().height);
        const withLink = await height();
        await link.evaluate((el) => (el.style.display = 'none'));
        const withoutLink = await height();
        await link.evaluate((el) => (el.style.display = ''));
        expect(withLink - withoutLink, dir).toBeLessThanOrEqual(2);
        expect(await scrollsSideways(page), dir).toBe(false);
      }
    });
  });
});

test.describe('explain as version', () => {
  test('a v2.3 message: the reference badge, one line under the message view, and no history list without the field history', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'v23-adt-a01');
    const select = page.locator('#explain-as');
    await expect(select).toHaveValue('auto');
    await expect(select.locator('option[value="auto"]')).toContainText('2.3');
    const badge = page.locator('.info-bar .ref-tag');
    const line = page.locator('.ref-line');
    // The badge is always there, in the calm style of the small labels.
    await expect(badge).toHaveText('Reference: HL7 v2.9');
    await expect(badge).toHaveClass(/\btag\b/);
    await expect(badge).not.toHaveClass(/tag-warn/);
    // The old notes are gone.
    await expect(page.locator('.facts-note, .names-note')).toHaveCount(0);

    const pid = await page.locator('.mv-row').evaluateAll((rows) => rows.findIndex((r) => r.textContent?.startsWith('PID')));
    await page.locator(`.mv [data-k="${pid}:8"]`).click();
    const panel = page.locator('aside.explain');
    await expect(panel).toHaveClass(/open/);
    await expect(panel.locator('#xp-title')).toContainText('PID-8');

    if (HAS_FIELD_HISTORY) {
      await expect(line).toHaveCount(0);
    } else {
      // The v2.9 name and data type, with one calm line right under the message box.
      await expect(line).toHaveText(
        'This message says v2.3. Names, data types and repeat rules below follow HL7 v2.9. In older versions some of them differ.',
      );
      expect(await line.evaluate((el) => el.previousElementSibling?.classList.contains('mv-wrap'))).toBe(true);
      await expect(line.locator('svg')).toHaveCount(0);
      await expect(panel.locator('#xp-title')).toContainText('Administrative Sex');
      await expect(panel.locator('.xp-meta')).toContainText('CWE');
      // No history list, no later names, no rule tag of an older version, no empty box.
      await expect(panel.locator('.fp-history')).toHaveCount(0);
      await expect(panel.locator('.xp-later')).toHaveCount(0);
      await expect(page.locator(`[title="${en.optTitle.replace('{version}', '2.3')}"]`)).toHaveCount(0);
    }

    // Explain as 2.9: no line, the badge stays.
    await select.selectOption('2.9');
    await expect(line).toHaveCount(0);
    await expect(badge).toHaveText('Reference: HL7 v2.9');
    await expect(panel.locator('#xp-title')).toContainText('Administrative Sex');
    await expect(panel.locator('.xp-meta')).toContainText('CWE');

    // A chosen older version: the line says so.
    await select.selectOption('2.5.1');
    if (!HAS_FIELD_HISTORY) {
      await expect(line).toHaveText(
        'You chose v2.5.1. Names, data types and repeat rules below follow HL7 v2.9. In older versions some of them differ.',
      );
    }

    // Back to Auto, and in Arabic.
    await select.selectOption('auto');
    await expect(line).toHaveCount(HAS_FIELD_HISTORY ? 0 : 1);
    await page.locator('.lang-btn').click();
    await expect(badge).toHaveText('المرجع: HL7 v2.9');
    if (!HAS_FIELD_HISTORY) {
      await expect(line).toHaveText(
        'تذكر هذه الرسالة الإصدار v2.3. الأسماء وأنواع البيانات وقواعد التكرار أدناه تتبع HL7 v2.9. وفي الإصدارات الأقدم يختلف بعضها.',
      );
      await select.selectOption('2.4');
      await expect(line).toHaveText(
        'الإصدار المختار: v2.4. الأسماء وأنواع البيانات وقواعد التكرار أدناه تتبع HL7 v2.9. وفي الإصدارات الأقدم يختلف بعضها.',
      );
    }
  });

  test('the line shows for every picked version but 2.9, when there is no field history', async ({ page }) => {
    test.skip(HAS_FIELD_HISTORY, 'The field history has the facts of every version.');
    await page.goto('./');
    await loadSample(page, 'adt-a01');
    const line = page.locator('.ref-line');
    await expect(line).toHaveText(en.referenceAuto.replace('{version}', '2.5.1').replace('{latest}', '2.9'));
    for (const version of ['2.3', '2.4', '2.7', '2.8.2']) {
      await page.locator('#explain-as').selectOption(version);
      await expect(line, version).toHaveText(en.referenceChosen.replace('{version}', version).replace('{latest}', '2.9'));
    }
    await page.locator('#explain-as').selectOption('2.9');
    await expect(line).toHaveCount(0);
    // A message of v2.9, of a newer or unknown version, of an old version or with no version: the page
    // explains it as v2.9, so there is no line. The badge is always there.
    for (const version of ['2.9', '2.10', 'v2.5', '2.2', '']) {
      await explain(page, messageWithVersion(version));
      await expect(line, version).toHaveCount(0);
      await expect(page.locator('.info-bar .ref-tag'), version).toHaveText('Reference: HL7 v2.9');
    }
  });

  test('the data type mark: v2.9 beside the data type of a field and of a component, in English and Arabic', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    const panel = page.locator('aside.explain');
    // EVN-2, a field: the mark is beside its data type.
    await page.locator('.mv [data-k="1:2"]').click();
    await expect(panel.locator('#xp-title')).toContainText('EVN-2');
    await expect(panel.locator('.xp-meta')).toContainText('DTM');
    await expect(panel.locator('.xp-meta .type-mark')).toHaveText('v2.9');
    await expect(panel.getByRole('img', { name: 'Data type in HL7 v2.9', exact: true })).toHaveCount(1);
    // PV1-3.1, a component: the mark beside HD, and beside PL in "About the field".
    await page.locator('.mv [data-k="3:3:1:1"]').click();
    await expect(panel.locator('#xp-title')).toContainText('PV1-3.1');
    await expect(panel.locator('#xp-title')).toContainText('Point of Care');
    await expect(panel.locator('.xp-meta')).toContainText('HD');
    await expect(panel.locator('.xp-meta .type-mark')).toHaveText('v2.9');
    await expect(panel.locator('.fp-meta')).toContainText('PL');
    await expect(panel.locator('.fp-meta .type-mark')).toHaveText('v2.9');
    await expect(panel.getByRole('img', { name: 'Data type in HL7 v2.9', exact: true })).toHaveCount(2);
    // The old note about component names is gone.
    await expect(panel.locator('.xp-note')).toHaveCount(0);
    // A calm mark: no warning colour, no icon.
    await expect(panel.locator('.type-mark.tag-warn, .type-mark svg')).toHaveCount(0);
    // Arabic: the same marks, always left to right, with the Arabic name.
    await page.locator('.lang-btn').click();
    await expect(panel.getByRole('img', { name: 'نوع البيانات في HL7 v2.9', exact: true })).toHaveCount(2);
    for (const mark of await panel.locator('.type-mark').all()) {
      await expect(mark).toHaveText('v2.9');
      expect(await mark.evaluate((el) => getComputedStyle(el).direction)).toBe('ltr');
    }
  });

  test('no data type mark for a data type that v2.9 no longer has', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'v24-orm-o01');
    const panel = page.locator('aside.explain');
    // ORC-7 is TQ, a data type that v2.9 no longer has. TQ.6 (Priority) is ST.
    await page.locator('.mv [data-k="3:7:1:6"]').click();
    await expect(panel.locator('#xp-title')).toContainText('ORC-7.6');
    await expect(panel.locator('.xp-meta')).toContainText('ST');
    await expect(panel.locator('.fp-meta')).toContainText('TQ');
    await expect(panel.locator('.type-mark')).toHaveCount(0);
    // ORC-1 has a v2.9 data type: the mark is there.
    await page.locator('.mv [data-k="3:1"]').click();
    await expect(panel.locator('#xp-title')).toContainText('ORC-1');
    await expect(panel.locator('.xp-meta .type-mark')).toHaveText('v2.9');
  });

  test('MSH-9.1 shows "Message Code"', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'v23-adt-a01');
    await page.locator('.mv [data-k="0:9:1:1"]').click();
    const panel = page.locator('aside.explain');
    await expect(panel.locator('#xp-title')).toContainText('MSH-9.1');
    await expect(panel.locator('#xp-title')).toContainText('Message Code');
    // The part names come from the v2.9 data type MSG: a v2.9 mark beside the data type.
    await expect(panel.locator('.xp-meta .type-mark')).toHaveText('v2.9');
    // Without the field history, no note.
    if (!HAS_FIELD_HISTORY) await expect(panel.locator('.xp-note')).toHaveCount(0);
  });

  test('a field added later shows a warning', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'v23-adt-a01');
    // EVN-7 is from v2.4; the sample fills it on purpose.
    const evn = page.locator('section.segment').filter({ has: page.locator('.seg-code', { hasText: 'EVN' }) });
    await expect(evn.locator('.tag-warn')).toContainText('2.4');
    await page.locator('.mv [data-k="1:7"]').click();
    await expect(page.locator('aside.explain .warning')).toContainText('2.4');
  });

  test('a code that later versions removed shows "until" and a warning', async ({ page }) => {
    await page.goto('./');
    // OBX-2 code CE exists only up to v2.5.1. Made-up message in v2.6.
    const msh = 'MSH|^~\\&|DEMO_APP|DEMO HOSPITAL|DEMO_RECEIVER|DEMO HOSPITAL|20261108093000||ORU^R01|MSG90002|P|2.6';
    await explain(page, msh + '\rOBX|1|CE|TEST-1^Made-up test^L||POS^Positive^L||||||F');
    await page.locator('.mv [data-k="1:2"]').click();
    const panel = page.locator('aside.explain');
    const row = (code: string) => panel.locator('table.codes tbody tr').filter({ has: page.locator('code', { hasText: new RegExp(`^${code}$`) }) });
    const fill = (text: string, version: string) => text.replace('{code}', 'CE').replace('{until}', '2.5.1').replace('{version}', version);

    await expect(row('CE').locator('.tag-warn')).toHaveText(en.codeUntil.replace('{until}', '2.5.1'));
    await expect(row('TS').locator('.tag-warn')).toHaveText(en.codeUntil.replace('{until}', '2.5.1'));
    await expect(row('NM').locator('.tag')).toHaveCount(0);
    await expect(panel.getByText(fill(en.codeRemoved, '2.6'))).toBeVisible();

    await page.locator('.lang-btn').click();
    await expect(row('CE').locator('.tag-warn')).toHaveText(ar.codeUntil.replace('{until}', '2.5.1'));
    await expect(panel.getByText(fill(ar.codeRemoved, '2.6'))).toBeVisible();
    await page.locator('.lang-btn').click();

    // In v2.5.1 the code exists: the tag stays, without the mark and the warning.
    await page.locator('#explain-as').selectOption('2.5.1');
    await expect(row('CE').locator('.tag')).toHaveText([en.codeUntil.replace('{until}', '2.5.1'), en.inMessage]);
    await expect(row('CE').locator('.tag-warn')).toHaveCount(0);
    await expect(panel.locator('.warning')).toHaveCount(0);

    // A picked version after v2.5.1 uses the "you picked" text.
    await page.locator('#explain-as').selectOption('2.7');
    await expect(panel.getByText(fill(en.codeRemovedChosen, '2.7'))).toBeVisible();
  });

  test('a message older than v2.3 shows a note', async ({ page }) => {
    await page.goto('./');
    for (const version of ['2.2', '2.1']) {
      await explain(page, messageWithVersion(version));
      await expect(page.locator('.info-note')).toHaveText(en.olderNote);
      await expect(page.locator('.tag.support-older')).toHaveText(en.support.older);
      await expect(page.locator('#explain-as option[value="auto"]')).toHaveText(en.autoLatest);
    }
  });

  test('a message newer than v2.9, or with no version, shows a note', async ({ page }) => {
    await page.goto('./');
    for (const version of ['2.10', '3.0', 'v2.5']) {
      await explain(page, messageWithVersion(version));
      await expect(page.locator('.info-note')).toHaveText(en.unknownNote);
      await expect(page.locator('.tag.support-unknown')).toHaveText(en.support.unknown);
    }
    await explain(page, messageWithVersion(''));
    await expect(page.locator('.info-note')).toHaveText(en.noVersion);
  });

  test('a message without MSH shows a problem in the message checks', async ({ page }) => {
    await page.goto('./');
    await explain(page, 'PID|1||TEST9001||DOE^JANE');
    // The parse warnings moved into the message checks (check S1).
    await expect(page.locator('#checks-summary')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.checks-items .chk-sentence').first()).toHaveText(en.checks.sentences['S1-not-first']);
  });

  test('a message with a BOM and MLLP frame characters is explained, with a hint', async ({ page }) => {
    await page.goto('./');
    const plain = sampleText('adt-a01');
    await explain(page, plain);
    const plainChecks = await page.locator('#checks-summary').innerText();
    await expect(page.locator('p.summary')).not.toContainText(en.bomNote);
    await expect(page.locator('p.summary')).not.toContainText(en.mllpNote);

    await explain(page, '﻿\u000B' + plain + '\u001C\r');
    await expect(page.locator('.mv-row')).toHaveCount(5);
    await expect(page.locator('.mv-row').first()).toHaveText(/^MSH\|/);
    await expect(page.locator('p.summary')).toContainText(en.bomNote);
    await expect(page.locator('p.summary')).toContainText(en.mllpNote);
    // The same checks as the message without the frame: no S1 problem.
    await expect(page.locator('#checks-summary')).toHaveText(plainChecks);
  });
});

test.describe('messages copied from emails and logs', () => {
  const lines = () => sampleText('adt-a01').split('\r').filter((line) => line !== '');

  test('segment ends written as the text \\r: a hint, and a button that fixes them', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    const all = lines();
    const oneLine = all.join('\\r') + '\\r';
    await explain(page, oneLine);
    await expect(page.locator('.mv-row')).toHaveCount(1);
    const hint = page.locator('.text-ends');
    await expect(hint.locator('#text-ends-note')).toHaveText(en.textEndsNote.replace('{code}', '\\r'));
    await expect(hint.locator('code')).toHaveText('\\r');
    await expect(page.getByRole('group', { name: en.textEndsNote.replace('{code}', '\\r') })).toBeVisible();
    // The page does not change the text on its own.
    await expect(page.locator('#message')).toHaveValue(oneLine);
    // In Arabic, the code stays left to right.
    await page.locator('.lang-btn').click();
    await expect(hint.locator('#text-ends-note')).toHaveText(ar.textEndsNote.replace('{code}', '\\r'));
    await expect(hint.locator('code')).toHaveAttribute('dir', 'ltr');
    await expect(hint.getByRole('button')).toHaveText(ar.textEndsFix);
    await page.locator('.lang-btn').click();

    await hint.getByRole('button', { name: en.textEndsFix, exact: true }).click();
    await expect(page.locator('.mv-row')).toHaveCount(all.length);
    await expect(page.locator('.mv-row [role="rowheader"]')).toHaveText(all.map((line) => line.slice(0, 3)));
    // The text box shows real line ends now (a text box shows CR as LF).
    await expect(page.locator('#message')).toHaveValue(all.join('\n') + '\n');
    await expect(hint).toHaveCount(0);
    await expect(page.locator('p.status')).toHaveText(en.textEndsDone.replace('{count}', String(all.length)));
    expect(errors).toEqual([]);
  });

  test('no hint for a message with real segment ends', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'adt-a01');
    await expect(page.locator('.text-ends')).toHaveCount(0);
  });

  test('lines that start with spaces are read, with a note for each such line', async ({ page }) => {
    await page.goto('./');
    const all = lines();
    // MSH and PID start with spaces, as in a message copied from an email.
    await explain(page, all.map((line, i) => (i === 0 || i === 2 ? '    ' + line : line)).join('\n'));
    await expect(page.locator('.mv-row')).toHaveCount(all.length);
    await expect(page.locator('.mv-row [role="rowheader"]')).toHaveText(all.map((line) => line.slice(0, 3)));
    await expect(page.locator('.mv-row').first()).toHaveText(all[0]!);
    // Only notes: no problem with MSH, and the list starts folded.
    await expect(page.locator('#checks-summary')).toHaveClass(/chk-sum-note/);
    await page.locator('#checks-summary').click();
    const notes = page.locator('.checks-items .chk-item').filter({ hasText: en.checks.sentences.S8 });
    await expect(notes).toHaveCount(2);
    await expect(notes.locator('.chk-line')).toHaveText([en.checks.line.replace('{line}', '1'), en.checks.line.replace('{line}', '3')]);
    await expect(notes.locator('.chk-pos')).toHaveText(['MSH', 'PID']);
    await expect(page.locator('.mv-row').nth(2).locator('[role="rowheader"]')).toHaveClass(/chk-note/);
  });

  test('several MLLP-framed messages: each MSH is read, with the note about more than one message', async ({ page }) => {
    await page.goto('./');
    const one = sampleText('adt-a01');
    await explain(page, '\u000B' + one + '\u001C\r\u000B' + one + '\u001C\r');
    const names = lines().map((line) => line.slice(0, 3));
    await expect(page.locator('.mv-row [role="rowheader"]')).toHaveText([...names, ...names]);
    await expect(page.locator('p.summary')).toContainText(en.mllpNote);
    await page.locator('#checks-summary').click();
    await expect(page.locator('.checks-items .chk-sentence').filter({ hasText: en.checks.sentences.S7.replace('{count}', '2') })).toHaveCount(1);
    await expect(page.locator('.checks-items .chk-tag.chk-problem')).toHaveCount(0);
  });
});

test.describe('search', () => {
  const rows = (page: import('@playwright/test').Page) => page.locator('table.fields tbody td.pos');

  test('finds fields by English name, Arabic name and position', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'v23-adt-a01');
    const search = page.locator('#field-search');

    await search.fill('Patient Name');
    await expect(rows(page).filter({ hasText: /^PID-5\b/ }).first()).toBeVisible();
    await expect(page.locator('#search-count')).not.toHaveText(en.noMatches);

    // The v2.9 name also finds the field in a v2.3 message.
    await search.fill('Administrative Sex');
    await expect(rows(page).first()).toHaveText(/PID-8/);

    await search.fill(arabicName('PID', 'PID-5'));
    await expect(rows(page).first()).toHaveText(/PID-5/);

    await search.fill('PID-3.1');
    await expect(rows(page).filter({ hasText: 'PID-3.1' })).toHaveCount(1);
    await expect(page.locator('#search-count')).toHaveText(en.matchesOne);

    // Arabic-Indic digits work too.
    await search.fill('PID-٣.١');
    await expect(rows(page).filter({ hasText: 'PID-3.1' })).toHaveCount(1);
    await expect(page.locator('#search-count')).toHaveText(en.matchesOne);

    await search.fill('zzqqxx');
    await expect(page.locator('#search-count')).toHaveText(en.noMatches);
    await expect(rows(page)).toHaveCount(0);

    await search.fill('');
    await expect(page.locator('#search-count')).toHaveText('');
    expect(await rows(page).count()).toBeGreaterThan(10);
  });
});

test.describe('Arabic', () => {
  test('switches to Arabic and back to English', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await loadSample(page, 'adt-a01');
    await page.locator('.lang-btn').click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('label[for="message"]')).toHaveText(ar.inputLabel);
    await expect(page.getByRole('button', { name: ar.explain, exact: true })).toBeVisible();
    await expect(page.locator('.lang-btn')).toHaveText(ar.language);
    await expect(page.locator('label[for="explain-as"]')).toHaveText(ar.explainAs);
    // A field name in Arabic in the field list.
    await expect(page.locator('table.fields button.field-name', { hasText: arabicName('PID', 'PID-5') })).toBeVisible();
    // The panel in Arabic.
    await page.locator('.mv [data-k="2:5"]').click();
    await expect(page.locator('#xp-field')).toHaveAttribute('dir', 'rtl');

    await page.locator('.lang-btn').click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('label[for="message"]')).toHaveText(en.inputLabel);
    expect(errors).toEqual([]);
  });
});

test.describe('mask and copy', () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test('masks patient data in the text box and the view', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'adt-a01');
    await page.getByRole('button', { name: en.mask, exact: true }).click();
    const text = await page.locator('#message').inputValue();
    expect(text).toContain('MASKED^PATIENT');
    expect(text).not.toContain('TEST^PATIENT');
    expect(text).not.toContain('19800101');
    await expect(page.locator('p.status')).toHaveText(templatePattern(en.maskedSummary));
    expect(await page.locator('.mv .f.masked').count()).toBeGreaterThan(3);
    await expect(page.locator('table.fields .badge').first()).toHaveText(en.maskedBadge);
    const marks = await page.locator('.mv .f.masked').count();
    const badges = await page.locator('table.fields .badge').count();
    // Masking again changes nothing. The page says so, and the marks stay.
    await page.getByRole('button', { name: en.mask, exact: true }).click();
    await expect(page.locator('p.status')).toHaveText(en.maskedAlready);
    expect(await page.locator('#message').inputValue()).toBe(text);
    await expect(page.locator('.mv .f.masked')).toHaveCount(marks);
    await expect(page.locator('table.fields .badge')).toHaveCount(badges);
    // Also after Explain, which clears the marks: the masked fields get them back.
    await page.getByRole('button', { name: en.explain, exact: true }).click();
    await expect(page.locator('.mv .f.masked')).toHaveCount(0);
    await page.getByRole('button', { name: en.mask, exact: true }).click();
    await expect(page.locator('p.status')).toHaveText(en.maskedAlready);
    await expect(page.locator('.mv .f.masked')).toHaveCount(marks);
    // In Arabic.
    await page.locator('.lang-btn').click();
    await page.getByRole('button', { name: ar.mask, exact: true }).click();
    await expect(page.locator('p.status')).toHaveText(ar.maskedAlready);
  });

  test('says when a message has no field to mask', async ({ page }) => {
    await page.goto('./');
    await explain(page, 'MSH|^~\\&|DEMO_APP|DEMO HOSPITAL|||20261108093000||ORU^R01|MSG90003|P|2.5.1\rOBX|1|ST|TEST-1^Made-up test^L||Made-up text');
    await page.getByRole('button', { name: en.mask, exact: true }).click();
    await expect(page.locator('p.status')).toHaveText(en.maskedNone);
    await expect(page.locator('.mv .f.masked')).toHaveCount(0);
  });

  test('copies the masked message and leaves the text box alone', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'adt-a01');
    const before = await page.locator('#message').inputValue();
    await page.getByRole('button', { name: en.copyMasked, exact: true }).click();
    await expect(page.locator('p.status')).toHaveText(en.maskedCopied);
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('MASKED^PATIENT');
    expect(copied).not.toContain('TEST^PATIENT');
    // The text box keeps line endings as LF, so the copy has LF too.
    expect(copied.split('\n').length).toBe(before.split('\n').length);
    expect(await page.locator('#message').inputValue()).toBe(before);
  });

  test('copies Mirth paths from the panel and from the field list', async ({ page }) => {
    await page.goto('./');
    await loadSample(page, 'oru-r01');
    // The second OBX, field 5.
    const obx2 = await page.locator('.mv-row').evaluateAll((rows) => rows.findIndex((r) => r.textContent?.startsWith('OBX|2|')));
    await page.locator(`.mv [data-k="${obx2}:5"]`).click();
    await page.locator('aside.explain .xp-copy').click();
    // A plain value: Mirth stores it as component 1 (checked in Mirth 4.5.2).
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("msg['OBX'][1]['OBX.5']['OBX.5.1']");
    await expect(page.locator('aside.explain .xp-copy')).toContainText(en.copied);

    await page.getByRole('button', { name: en.copyMirthFor.replace('{label}', 'PID-5') }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("msg['PID']['PID.5']");
  });

  test('pasting a message explains it', async ({ page }) => {
    await page.goto('./');
    const text = sampleText('v24-orm-o01');
    await page.evaluate((t) => navigator.clipboard.writeText(t), text);
    await page.locator('#message').click();
    await page.keyboard.press('Control+V');
    await expect(page.locator('.mv-row')).toHaveCount(5);
  });

  test('says when there is no message', async ({ page }) => {
    await page.goto('./');
    // Mask and Copy show only with a message; Explain says what to do.
    await page.getByRole('button', { name: en.explain, exact: true }).click();
    await expect(page.locator('p.status')).toHaveText(en.noMessage);
  });
});

test.describe('open a file', () => {
  test('reads a made-up .hl7 file with a BOM and CRLF endings', async ({ page }) => {
    await page.goto('./');
    const text = '﻿' + sampleText('adt-a01').split('\r').join('\r\n');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: en.openFile }).click();
    await (await chooser).setFiles({ name: 'made-up.hl7', mimeType: 'text/plain', buffer: Buffer.from(text, 'utf8') });
    await expect(page.locator('.mv-row')).toHaveCount(5);
    await expect(page.locator('.mv-row').first()).toHaveText(/^MSH\|/);
    await expect(page.locator('p.warning')).toHaveCount(0);
  });
});

test.describe('legal pages', () => {
  for (const [hash, title] of [
    ['#/terms', 'Terms of use'],
    ['#/privacy', 'Privacy'],
    ['#/credits', 'Credits'],
  ] as const) {
    test(`${hash} shows its text and a way back`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto('./' + hash);
      await expect(page.locator('main.legal h2').first()).toContainText(title);
      await page.getByRole('link', { name: en.back }).click();
      await expect(page.locator('#message')).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
});

test.describe('the reference version on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('the badge, the line and the data type mark fit the screen, in English and Arabic', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await loadSample(page, 'lesson1-adt-a01');
    const badge = page.locator('.info-bar .ref-tag');
    const line = page.locator('.ref-line');
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText('Reference: HL7 v2.9');
    if (!HAS_FIELD_HISTORY) {
      await expect(line).toBeVisible();
      await expect(line).toHaveText(en.referenceAuto.replace('{version}', '2.5.1').replace('{latest}', '2.9'));
    }
    expect(await scrollsSideways(page)).toBe(false);
    // EVN-2 opens the sheet, with the mark beside the data type.
    await page.locator('.mv [data-k="1:2"]').click();
    const panel = page.locator('aside.explain');
    await expect(panel).toHaveClass(/open/);
    await expect(panel).toBeInViewport();
    const mark = panel.getByRole('img', { name: 'Data type in HL7 v2.9', exact: true });
    await expect(mark).toBeVisible();
    await expect(mark).toHaveText('v2.9');
    expect(await scrollsSideways(page)).toBe(false);
    // In Arabic.
    await page.locator('.lang-btn').click();
    await expect(badge).toHaveText('المرجع: HL7 v2.9');
    if (!HAS_FIELD_HISTORY) await expect(line).toHaveText(ar.referenceAuto.replace('{version}', '2.5.1').replace('{latest}', '2.9'));
    await expect(panel.getByRole('img', { name: 'نوع البيانات في HL7 v2.9', exact: true })).toBeVisible();
    expect(await scrollsSideways(page)).toBe(false);
    expect(errors).toEqual([]);
  });
});

test.describe('the links box (lesson, course, services)', () => {
  // No link is set yet (src/lib/site.ts), so the built page shows no box.
  const texts = (t: typeof en) => [t.learnTitle, t.learnLesson, t.learnCourse, t.learnServices];

  for (const viewport of [
    { width: 1366, height: 900 },
    { width: 375, height: 812 },
  ]) {
    test(`is not shown while no link is set, ${viewport.width} px wide`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('./');
      for (const t of [en, ar]) {
        if (t === ar) await page.locator('.lang-btn').click();
        await expect(page.locator('.learn')).toHaveCount(0);
        await loadSample(page, 'lesson1-adt-a01');
        await expect(page.locator('.learn')).toHaveCount(0);
        for (const text of texts(t)) await expect(page.getByText(text, { exact: true })).toHaveCount(0);
      }
    });
  }
});
