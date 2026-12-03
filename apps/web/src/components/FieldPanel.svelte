<!-- SPDX-License-Identifier: AGPL-3.0-only -->
<!-- Copyright 2026 Hisham Alrashdan (InfoGleam) -->
<script lang="ts">
  import { fieldVersionWarning, fullListSize, LATEST_VERSION, type FieldDoc } from '@infogleam/message-explainer-core';
  import { dirFor, format, type Lang, type Messages } from '../i18n';
  import { offersFullList, sourceLine, tableCaption, type HintLine } from '../lib/codes';
  import { pick, repeatText, typeInfo } from '../lib/text';
  import { fieldStates, showsWithdrawn, stateIndex, typeMarkVersion, type VersionView } from '../lib/versions';
  import CodeTable from './CodeTable.svelte';
  import FullCodeList from './FullCodeList.svelte';
  import TypeMark from './TypeMark.svelte';

  interface Props {
    doc: FieldDoc;
    lang: Lang;
    t: Messages;
    /** The HL7 version the page explains the message as. */
    ver: VersionView;
    /** Codes in this field (component 1 of each repetition). */
    codes: string[];
    id: string;
    /** Show the data type. The panel header shows it already for a field. */
    showType?: boolean;
    /**
     * Show the code list of the field. Off when a component is selected:
     * the panel then shows the component's own table, never this one.
     */
    showCodes?: boolean;
    /** Calm hints about the codes in the field (see fieldHints). */
    hints?: HintLine[];
  }

  let { doc, lang, t, ver, codes, id, showType = true, showCodes = true, hints = [] }: Props = $props();

  const info = $derived(typeInfo(doc, t));
  // The HL7 version of the data type, for the small mark beside it ('' for no mark).
  const markVersion = $derived(typeMarkVersion(doc));
  // A field that HL7 v2.9 withdrew: a calm "withdrawn in v2.9" instead of the mark.
  const withdrawn = $derived(showsWithdrawn(doc));
  const addedLater = $derived(fieldVersionWarning(doc, ver.warn) === 'added-later');
  // The source of an External table, for a field without a code list.
  const source = $derived(doc.values ? '' : sourceLine(doc.table, t, lang));
  // The full list of the table from HL7 Terminology, when it has more codes than the short list.
  const full = $derived(offersFullList(doc.table, doc.values) ? doc.table : undefined);
  // The version history, shown when the field history file has the field
  // and something changed between v2.3 and v2.9. Without it, there is none.
  const states = $derived(fieldStates(doc));
  const current = $derived(stateIndex(doc, states));
</script>

<div class="field-panel" {id} {lang} dir={dirFor(lang)}>
  {#if states.length > 1}
    <div class="fp-block fp-history">
      <strong>{t.versionHistory}</strong>
      <ol class="history">
        {#each states as s, i (s.from)}
          <li class:current={i === current}>
            <bdi class="hist-version" dir="ltr">v{s.from}</bdi>
            <span class="hist-facts">
              <bdi lang="en" dir="ltr" class:changed={s.changed.includes('name')}>{s.name}</bdi>
              (<bdi dir="ltr" class:changed={s.changed.includes('dataType')}>{s.dataType}</bdi>)
              <span class="xp-dot" aria-hidden="true">·</span>
              <span class:changed={s.changed.includes('opt')}>{t.opt[s.opt]}</span>
              {#if s.max !== 1 || s.changed.includes('max')}
                <span class="xp-dot" aria-hidden="true">·</span>
                <span class:changed={s.changed.includes('max')}>{repeatText(s.max, t) || t.singleValue}</span>
              {/if}
              {#if i === current}
                <span class="tag tag-current">{format(t.appliesTo, { version: ver.effective })}</span>
              {/if}
            </span>
          </li>
        {/each}
      </ol>
    </div>
  {/if}

  {#if doc.summary}
    <p class="fp-summary">{pick(doc.summary, lang)}</p>
  {/if}
  {#if doc.details}
    <p>{pick(doc.details, lang)}</p>
  {/if}

  <p class="fp-meta">
    {#if lang === 'ar'}
      <span>{t.hl7Name}: <bdi lang="en">{doc.name}</bdi></span>
    {/if}
    {#if info && showType}
      <span
        >{t.dataType}: <bdi dir="ltr">{info}</bdi>{#if markVersion}<TypeMark version={markVersion} {t} />{:else if withdrawn}<span
            class="withdrawn-note"
            title={format(t.optTitle, { version: LATEST_VERSION })}>{format(t.withdrawnIn, { version: LATEST_VERSION })}</span
          >{/if}</span
      >
    {/if}
    {#if showType && doc.opt}
      <span class="tag" class:tag-warn={doc.opt === 'W'} title={format(t.optTitle, { version: ver.effective })}>
        {doc.opt === 'W' ? format(t.withdrawnIn, { version: ver.effective }) : t.opt[doc.opt]}
      </span>
    {/if}
    {#if doc.otherNames}
      <span>{t.otherNames}: <bdi lang="en">{doc.otherNames.join(', ')}</bdi></span>
    {/if}
    {#if doc.since}
      <span class="tag" class:tag-warn={addedLater}>{format(t.addedIn, { since: doc.since })}</span>
    {/if}
  </p>

  {#if addedLater && doc.since && ver.warn}
    <p class="warning" role="note">
      {format(ver.chosen ? t.addedLaterChosen : t.addedLater, { since: doc.since, version: ver.warn })}
    </p>
  {/if}

  {#if doc.versionNote}
    <div class="fp-block">
      <strong>{t.versionNote}</strong>
      <p>{pick(doc.versionNote, lang)}</p>
    </div>
  {/if}

  {#if doc.tip}
    <div class="fp-block fp-tip">
      <strong>{t.tip}</strong> <span class="hint">({t.tipHint})</span>
      <p>{pick(doc.tip, lang)}</p>
    </div>
  {/if}

  {#if doc.example}
    <p>{t.example}: <code dir="ltr">{doc.example}</code></p>
  {/if}

  {#if showCodes}
    {#if doc.values}
      <CodeTable values={doc.values} caption={tableCaption(doc.table, t, lang)} {codes} {lang} {t} {ver} />
    {:else if source}
      <p class="code-source">{source}</p>
    {/if}
    {#if full}
      {#key full}
        <FullCodeList table={full} count={fullListSize(full)} alone={!doc.values} {codes} {lang} {t} />
      {/key}
    {/if}
    {#each hints as h, i (i)}
      <p class="hint code-hint" role="note">{#if h.places}<bdi dir="ltr">{h.places}</bdi>{': '}{/if}{h.text}</p>
    {/each}
  {/if}
</div>
