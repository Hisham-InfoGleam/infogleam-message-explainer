<!-- SPDX-License-Identifier: AGPL-3.0-only -->
<!-- Copyright 2026 Hisham Alrashdan (InfoGleam) -->
<script lang="ts">
  import { format, type Messages } from '../i18n';

  interface Props {
    /** The HL7 version of the data type beside the mark, for example "2.9". */
    version: string;
    t: Messages;
  }

  let { version, t }: Props = $props();

  const label = $derived(format(t.typeMark, { version }));
</script>

<!-- A small mark such as "v2.9" beside a data type. Screen readers read its full meaning. -->
<span class="type-mark" dir="ltr" role="img" aria-label={label} title={label}>v{version}</span>
