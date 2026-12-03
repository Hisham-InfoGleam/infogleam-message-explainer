<!-- SPDX-License-Identifier: AGPL-3.0-only -->
<!-- Copyright 2026 Hisham Alrashdan (InfoGleam) -->
<script lang="ts">
  import type { Messages } from '../i18n';
  import { learnLinkList, type LearnLinks } from '../lib/site';
  import Icon from './Icon.svelte';

  interface Props {
    links: LearnLinks;
    t: Messages;
  }

  let { links, t }: Props = $props();

  const id = $props.id();
  const shown = $derived(learnLinkList(links));
  const TEXTS = { lesson: 'learnLesson', course: 'learnCourse', services: 'learnServices' } as const;
</script>

<!-- A small box with links to InfoGleam lessons, the course and services.
     Only the links that are set; nothing when none is set. They open a new
     tab, so the user's message stays in the tool. -->
{#if shown.length > 0}
  <nav class="learn" aria-labelledby={id}>
    <h2 class="learn-title" {id}>{t.learnTitle}</h2>
    <ul>
      {#each shown as link (link.key)}
        <li>
          <a href={link.href} target="_blank" rel="noopener noreferrer"
            >{t[TEXTS[link.key]]}<Icon name="arrow" size={14} /><span class="sr-only">{` ${t.newTab}`}</span></a
          >
        </li>
      {/each}
    </ul>
  </nav>
{/if}
