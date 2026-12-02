<script lang="ts">
  import { avatarUrl, ENTRIES, TIERS, type AnthanEntry } from '$lib/anthan/anthanData';
  import { codexStore } from '$lib/anthan/codex.svelte';

  let filter = $state<string>('all');

  const sortedEntries = $derived(
    [...ENTRIES].sort((a, b) => a.tier.rank - b.tier.rank || a.weight - b.weight || a.id - b.id)
  );
  const preview = $derived(codexStore.hoveredEntry ?? codexStore.currentEntry);
  const previewUnlocked = $derived((codexStore.state.unlocked[preview.name] || 0) > 0);
  const progressPct = $derived(Math.round((codexStore.unlockedCount / codexStore.totalCount) * 100));

  function matchesFilter(item: AnthanEntry): boolean {
    const unlocked = (codexStore.state.unlocked[item.name] || 0) > 0;
    return filter === 'all' || (filter === 'unlocked' && unlocked) || item.tier.id === filter;
  }

  $effect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.style.overflow = codexStore.modalOpen ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  });
</script>

<svelte:window onkeydown={(e) => { if (codexStore.modalOpen && e.key === 'Escape') codexStore.modalOpen = false; }} />

<div
  id="anthan-codex-modal"
  class="ut-modal-overlay"
  class:open={codexStore.modalOpen}
  role="dialog"
  aria-modal="true"
  aria-labelledby="anthan-analytics-title"
  tabindex="-1"
  onkeydown={(e) => { if (e.key === 'Escape') codexStore.modalOpen = false; }}
  onclick={(e) => { if (e.target === e.currentTarget) codexStore.modalOpen = false; }}
>
  <div class="w-full max-w-[920px] max-h-[88vh] flex flex-col bg-[#121216] border border-[#282834] rounded-md shadow-2xl overflow-hidden">
    <div class="bg-[#18181f] border-b border-[#1e1e26] px-5 py-3.5 flex items-center justify-between gap-3">
      <div>
        <h3 class="text-white font-semibold text-base" id="anthan-analytics-title">Analytique d'Anhtna ({codexStore.totalCount} formes)</h3>
        <span class="text-xs text-[#6c6c78]">{codexStore.totalCount} avatars uniques · effets plein-carte</span>
      </div>
      <button type="button" class="border border-[#282834] text-[#a0a0ab] hover:text-white hover:border-white px-2.5 py-1 rounded text-sm cursor-pointer" aria-label="Fermer" onclick={() => (codexStore.modalOpen = false)}>×</button>
    </div>

    <div class="p-4 sm:p-5 flex flex-col gap-3 overflow-y-auto">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0d0e17] border border-[#242636] rounded p-3">
        <div class="flex items-center gap-3 min-w-0">
          {#if previewUnlocked}
            <img src={avatarUrl(preview.avatarKey)} alt={preview.name} width="56" height="56" class="w-14 h-14 rounded object-cover border border-[#2d3042] shrink-0" />
          {:else}
            <div class="w-14 h-14 rounded border border-[#2d3042] bg-[#161822] flex items-center justify-center text-[#6c6c78] text-xl shrink-0">?</div>
          {/if}
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <strong style:color={preview.tier.color} class="text-sm">{previewUnlocked ? preview.name : 'Forme verrouillée'}</strong>
              <span style:color={preview.tier.color} class="text-xs px-2 py-0.5 rounded bg-[#141522] border border-[#282834]">{preview.tier.label} · {preview.dropPct.toFixed(2)}%</span>
            </div>
            <p class="text-xs text-[#a0a0ab] mt-1">{previewUnlocked ? preview.hint : 'Cliquez sur Anthan pour débloquer cette variante.'}</p>
          </div>
        </div>
        <button type="button" id="anthan-roll-now-btn" class="px-4 py-2 rounded bg-white text-black font-semibold text-sm hover:bg-zinc-200 cursor-pointer shrink-0" onclick={() => codexStore.roll()}>Tirer un pseudo</button>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2.5 text-[#a0a0ab]">
          <span class="px-2 py-1 rounded bg-[#18181f] border border-[#282834] text-white font-semibold">{codexStore.unlockedCount}/{codexStore.totalCount} ({progressPct}%)</span>
          <span>{codexStore.state.totalRolls} tirage(s)</span>
        </div>
        <select bind:value={filter} class="bg-[#121216] border border-[#282834] text-white px-2.5 py-1 rounded text-xs cursor-pointer">
          <option value="all">Toutes ({codexStore.totalCount})</option>
          <option value="unlocked">Débloquées ({codexStore.unlockedCount})</option>
          {#each TIERS as t}
            <option value={t.id}>{t.label}</option>
          {/each}
        </select>
      </div>

      <div class="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-12 gap-1.5" id="anthan-cards-grid">
        {#each sortedEntries as item (item.id)}
          {@const unlocked = (codexStore.state.unlocked[item.name] || 0) > 0}
          {@const visible = matchesFilter(item)}
          {@const selected = codexStore.state.lastRolled === item.name}
          <button
            type="button"
            class="aspect-square rounded border flex items-center justify-center overflow-hidden transition cursor-pointer {unlocked ? 'bg-[#141522]' : 'bg-[#0b0c12] text-[#444450]'} {visible ? '' : 'opacity-20'} {selected ? 'ring-2 ring-white' : ''}"
            style:border-color={unlocked ? item.tier.color : '#1e1e26'}
            onmouseenter={() => (codexStore.hoveredEntry = item)}
            onclick={() => unlocked && codexStore.selectEntry(item)}
          >
            {#if unlocked}
              <img src={avatarUrl(item.avatarKey)} alt={item.name} width="56" height="56" loading="lazy" class="w-full h-full object-cover" />
            {:else}
              <span>?</span>
            {/if}
          </button>
        {/each}
      </div>
    </div>
  </div>
</div>
