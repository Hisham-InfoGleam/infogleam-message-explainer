<!-- SPDX-License-Identifier: AGPL-3.0-only -->
<!-- Copyright 2026 Hisham Alrashdan (InfoGleam) -->
<script lang="ts">
  import type { CodeValue } from '@infogleam/message-explainer-core';
  import type { Lang, Messages } from '../i18n';
  import { codeNotes, codeRemoved, codeUntilTag, type VersionView } from '../lib/versions';

  interface Props {
    /** The common codes of the table. */
    values: readonly CodeValue[];
    /** The caption, by the type of the table (see tableCaption). */
    caption: string;
    /** Codes in the message, to mark in the list. */
    codes: readonly string[];
    lang: Lang;
    t: Messages;
    /** The HL7 version the page explains the message as. */
    ver: VersionView;
  }

  let { values, caption, codes, lang, t, ver }: Props = $props();

  const showSince = $derived(values.some((v) => v.since));
  // Notes about codes in the message that are not in the version in use.
  const notes = $derived(codeNotes(values, codes, ver, t));
</script>

<table class="codes">
  <caption>{caption}</caption>
  <thead>
    <tr>
      <th>{t.code}</th>
      <th>{t.meaning}</th>
      {#if showSince}<th>{t.since}</th>{/if}
    </tr>
  </thead>
  <tbody>
    {#each values as v, i (i)}
      {@const inMessage = codes.includes(v.code)}
      <tr class:current={inMessage}>
        <td><code dir="ltr">{v.code}</code></td>
        <td>
          {lang === 'ar' ? v.ar : v.en}
          {#if v.until}<span class="tag" class:tag-warn={codeRemoved(v, ver)}>{codeUntilTag(v, t)}</span>{/if}
          {#if inMessage}<span class="tag tag-current">{t.inMessage}</span>{/if}
        </td>
        {#if showSince}<td dir="ltr">{v.since ?? ''}</td>{/if}
      </tr>
    {/each}
  </tbody>
</table>
{#each notes as note, i (i)}
  <p class="warning" role="note">{note}</p>
{/each}
