// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026 Hisham Alrashdan (InfoGleam)

export const SITE_URL = 'https://infogleam.com';

/**
 * The header links to the InfoGleam website (the symbol and the text link).
 * They open a new tab, so the user's message stays in the tool: the Back
 * button brings the message back only when the browser kept the page in its
 * back/forward cache, and that is not always the case.
 */
export const SITE_LINK = {
  href: `${SITE_URL}/`,
  target: '_blank',
  rel: 'noopener',
} as const;

/** The links of the small box "Learn with InfoGleam". */
export interface LearnLinks {
  /** A free lesson: HL7 v2 basics. */
  lesson: string;
  /** The full course. */
  course: string;
  /** InfoGleam integration services. */
  services: string;
}

/**
 * The addresses of the links box. Empty for now: the page shows only the
 * links that are set, and no box at all when none is set. Put a full
 * https:// address here when its page exists.
 */
export const LEARN_LINKS: LearnLinks = {
  lesson: '',
  course: '',
  services: '',
};

/**
 * The links the page uses. To see the box before the pages exist, start
 * the dev server with VITE_PREVIEW_LINKS=1: then the links are made-up
 * addresses on the page itself. The production build never has them,
 * because import.meta.env.DEV is false there (scripts/check-build.mjs
 * checks it).
 */
export const PAGE_LEARN_LINKS: LearnLinks =
  import.meta.env.DEV && import.meta.env.VITE_PREVIEW_LINKS === '1'
    ? { lesson: '#lesson', course: '#course', services: '#services' }
    : LEARN_LINKS;

/** The links that are set, in the order of the box: lesson, course, services. */
export function learnLinkList(links: LearnLinks): { key: keyof LearnLinks; href: string }[] {
  return (['lesson', 'course', 'services'] as const)
    .map((key) => ({ key, href: links[key].trim() }))
    .filter((link) => link.href !== '');
}

/** Public source code of this web page (required by the AGPL). */
export const SOURCE_URL = 'https://github.com/Hisham-InfoGleam/infogleam-message-explainer';

/** HL7's required trademark notice. Do not change or translate the wording. */
export const HL7_NOTICE =
  'HL7® is the registered trademark of Health Level Seven International and the use does not constitute endorsement by HL7.';
