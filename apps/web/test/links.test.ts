// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026 Hisham Alrashdan (InfoGleam)

// The small box with links to InfoGleam lessons, the course and services.
// The component is rendered to HTML on the server side of Svelte.

import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import LinksBox from '../src/components/LinksBox.svelte';
import { messagesFor, type Lang } from '../src/i18n';
import { LEARN_LINKS, learnLinkList, PAGE_LEARN_LINKS, type LearnLinks } from '../src/lib/site';

const NONE: LearnLinks = { lesson: '', course: '', services: '' };
const ALL: LearnLinks = {
  lesson: 'https://example.com/lesson',
  course: 'https://example.com/course',
  services: 'https://example.com/services',
};

function box(links: LearnLinks, lang: Lang = 'en'): string {
  return render(LinksBox, { props: { links, t: messagesFor(lang) } }).body;
}

/** The attributes of each link in the HTML, by name. */
function anchors(html: string): Record<string, string>[] {
  return [...html.matchAll(/<a\s([^>]*)>/g)].map((m) =>
    Object.fromEntries([...m[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1]!, a[2]!])),
  );
}

describe('learnLinkList', () => {
  it('lists only the links that are set, in the order lesson, course, services', () => {
    expect(learnLinkList(NONE)).toEqual([]);
    expect(learnLinkList({ ...NONE, services: 'https://example.com/s', lesson: 'https://example.com/l' })).toEqual([
      { key: 'lesson', href: 'https://example.com/l' },
      { key: 'services', href: 'https://example.com/s' },
    ]);
    // Spaces only count as not set.
    expect(learnLinkList({ ...NONE, course: '  ' })).toEqual([]);
  });

  it('has no link set yet, so the page shows no box', () => {
    expect(learnLinkList(LEARN_LINKS)).toEqual([]);
    // Without the preview switch of the dev server, the page uses LEARN_LINKS.
    expect(PAGE_LEARN_LINKS).toBe(LEARN_LINKS);
  });
});

describe('the links box', () => {
  it('shows nothing when no link is set', () => {
    for (const lang of ['en', 'ar'] as const) {
      const html = box(NONE, lang);
      expect(html).not.toContain('<nav');
      expect(html).not.toContain('<a');
      expect(html).not.toContain(messagesFor(lang).learnTitle);
    }
  });

  it('shows the links that are set, each opening a new tab with noopener noreferrer', () => {
    const t = messagesFor('en');
    const html = box(ALL);
    expect(html).toContain(t.learnTitle);
    const links = anchors(html);
    expect(links.map((a) => a.href)).toEqual([ALL.lesson, ALL.course, ALL.services]);
    for (const a of links) {
      expect(a.target).toBe('_blank');
      expect(a.rel).toBe('noopener noreferrer');
    }
    for (const text of [t.learnLesson, t.learnCourse, t.learnServices, t.newTab]) expect(html).toContain(text);
    // The heading names the box for screen readers.
    const id = /<nav[^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`id="${id}"`);
  });

  it('shows only one link when only one is set, in Arabic too', () => {
    const t = messagesFor('ar');
    const html = box({ ...NONE, course: 'https://example.com/course' }, 'ar');
    expect(anchors(html).map((a) => a.href)).toEqual(['https://example.com/course']);
    expect(html).toContain(t.learnCourse);
    expect(html).not.toContain(t.learnLesson);
    expect(html).not.toContain(t.learnServices);
  });
});
