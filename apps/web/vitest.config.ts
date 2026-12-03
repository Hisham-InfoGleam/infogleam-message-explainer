// SPDX-License-Identifier: AGPL-3.0-only
// Copyright 2026 Hisham Alrashdan (InfoGleam)

import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

// Unit tests for the page logic in src/lib and the text in src/i18n.
// They run in Node. The browser tests are in e2e/ and use Playwright
// (npm run test:e2e), so they are left out here. The Svelte plugin lets a
// test render a small component to HTML (see test/links.test.ts).
export default defineConfig({
  plugins: [svelte()],
  test: {
    include: ['test/**/*.test.ts'],
  },
});
