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
  });
</script>

<Navbar />
{@render children()}
<FooterWorld />
<AnthanCodexModal />
