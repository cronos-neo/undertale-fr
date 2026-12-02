<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import FooterWorld from '$lib/components/FooterWorld.svelte';
  import AnthanCodexModal from '$lib/components/AnthanCodexModal.svelte';
  import { codexStore } from '$lib/anthan/codex.svelte';

  let { children } = $props();

  onMount(() => {
    codexStore.init();
    const heart = [
      '   ████   ████   ',
      '  ██████ ██████  ',
      ' ███████████████ ',
      ' ███████████████ ',
      '  █████████████  ',
      '    █████████    ',
      '      █████      ',
      '        █        ',
    ].join('\n');
    console.log(
      `%c${heart}\n%c UNDERTALE FR %c Traduction française — Undertale, Yellow & Red & Yellow\n%c ♥ Restez déterminé. · https://github.com/cronos-neo/undertale-fr`,
      'color: #f43f5e; font-family: monospace; font-size: 11px; line-height: 1.15;',
      'background: #fbbf24; color: #09090b; font-weight: 800; padding: 2px 6px; border-radius: 3px;',
      'color: #e4e4e7; font-weight: 600;',
      'color: #a1a1aa; font-size: 11px;'
    );
  });
</script>

<Navbar />
{@render children()}
<FooterWorld />
<AnthanCodexModal />
