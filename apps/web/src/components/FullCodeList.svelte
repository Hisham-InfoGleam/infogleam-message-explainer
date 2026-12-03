<!-- SPDX-License-Identifier: AGPL-3.0-only -->
<!-- Copyright 2026 Hisham Alrashdan (InfoGleam) -->
<script lang="ts">
  import { getTableDoc, loadFullList, TERMINOLOGY_SOURCE, type FullCode } from '@infogleam/message-explainer-core';
  import { dirFor, format, type Lang, type Messages } from '../i18n';

  interface Props {
    /** The table number, for example "0003". */
    table: string;
    /** The number of codes in the full list (see fullListSize in the core). */
    count: number;
    /** True when no short list is shown above: the button then names the table. */
    alone: boolean;
    /** Codes in the message, to mark in the list. */
    codes: readonly string[];
    lang: Lang;
    t: Messages;
  }

  let { table, count, alone, codes, lang, t }: Props = $props();

  // A list with more codes than this gets a filter box, and it scrolls in a
  // box of fixed height, so the panel does not jump while a user filters.
  const LONG = 12;

  const id = $props.id();
  const user = $derived(getTableDoc(table)?.type === 'User');
  const long = $derived(count > LONG);
  const label = $derived(
    format(alone ? (user ? t.fullShowTableUser : t.fullShowTable) : user ? t.fullShowUser : t.fullShow, { count, table }),
  );
  const title = $derived(format(user ? t.fullTitleUser : t.fullTitle, { table }));

  let open = $state(false);
  // The full list, loaded the first time a user opens it (a separate file of
  // the page, from the same site).
  let list = $state<readonly FullCode[] | undefined>(undefined);
  let failed = $state(false);
  let query = $state('');
  let box = $state<HTMLElement | undefined>(undefined);

  async function toggle(): Promise<void> {
    open = !open;
    if (!open || list) return;
    failed = false;
    try {
      list = (await loadFullList(table)) ?? [];
    } catch {
      failed = true;
    }
  }

  const needle = $derived(query.trim().toLowerCase());
  const shown = $derived(
    !list || needle === ''
      ? (list ?? [])
      : list.filter((c) => c.code.toLowerCase().includes(needle) || c.display.toLowerCase().includes(needle)),
  );

  // When the list is there, scroll the first code of the message into view
  // inside the box (not the page).
  $effect(() => {
    if (!open || !list || !box || !long) return;
    const row = box.querySelector<HTMLElement>('tr.current');
    if (!row) return;
    box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 3;
  });
</script>

<div class="full-codes">
  <button type="button" class="full-toggle" aria-expanded={open} aria-controls={id + '-list'} onclick={toggle}>
    {open ? t.fullHide : label}
  </button>
  {#if open}
    <div class="full-list" id={id + '-list'}>
      <p class="full-title" id={id + '-title'}>{title}</p>
      <p class="hint full-note">{t.fullNote}</p>
      {#if lang === 'ar'}
        <p class="hint full-note">{t.fullEnglish}</p>
      {/if}
      {#if long}
        <div class="search-row full-search">
          <label class="sr-only" for={id + '-filter'}>{t.fullFilter}</label>
          <input
            id={id + '-filter'}
            type="search"
            dir="auto"
            autocomplete="off"
            spellcheck="false"
            placeholder={t.fullFilter}
            aria-describedby={id + '-count'}
            disabled={!list}
            bind:value={query}
          />
          <span id={id + '-count'} class="search-count" role="status"
            >{list ? format(t.fullCount, { shown: shown.length, count: list.length }) : ''}</span
          >
        </div>
      {/if}
      <!-- A long list scrolls in its box. Keyboard users focus the box to scroll it. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        class="full-box"
        class:full-box-long={long}
        bind:this={box}
        role={long ? 'region' : undefined}
        aria-labelledby={long ? id + '-title' : undefined}
        tabindex={long ? 0 : undefined}
      >
        {#if failed}
          <p class="warning" role="alert">{t.fullError}</p>
        {:else if !list}
          <p class="hint" role="status">{t.fullLoading}</p>
        {:else}
          <table class="codes full-table" aria-labelledby={id + '-title'}>
            <thead>
              <tr>
                <th scope="col">{t.code}</th>
                <th scope="col">{t.meaning}</th>
              </tr>
            </thead>
            <tbody>
              {#each shown as c (c.code)}
                {@const inMessage = codes.includes(c.code)}
                <tr class:current={inMessage}>
                  <td class="full-code"><code dir="ltr">{c.code}</code></td>
                  <td lang="en" dir="ltr"
                    >{c.display}{#if inMessage}
                      <span class="tag tag-current" lang={lang} dir={dirFor(lang)}>{t.inMessage}</span>{/if}</td
                  >
                </tr>
              {/each}
            </tbody>
          </table>
          {#if shown.length === 0}
            <p class="hint full-none">{t.fullNone}</p>
          {/if}
        {/if}
      </div>
      <p class="hint full-note full-source">{format(t.fullSource, { version: TERMINOLOGY_SOURCE.version })}</p>
    </div>
  {/if}
</div>
