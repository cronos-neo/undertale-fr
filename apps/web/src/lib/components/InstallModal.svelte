<script lang="ts">
  interface Props {
    open: boolean;
    title?: string;
    summaryFormat?: string;
    summaryPatcher?: string;
    onClose: () => void;
  }

  let {
    open,
    title = "Guide d'Installation",
    summaryFormat = "• Jeu Complet (.zip) : si vous n'avez pas le jeu d'origine, téléchargez l'archive prête à jouer.",
    summaryPatcher = "• Patcheur Trilogie : si vous possédez déjà le jeu (Steam, GOG, Itch). Vos sauvegardes restent intactes.",
    onClose
  }: Props = $props();

  let stepIdx = $state(0);

  $effect(() => {
    if (open) stepIdx = 0;
    if (typeof document === 'undefined') return;
    document.documentElement.style.overflow = open ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  });
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && onClose()} />

<div
  id="install-modal"
  class="ut-modal-overlay"
  class:open
  role="dialog"
  aria-modal="true"
  aria-labelledby="install-modal-title"
  tabindex="-1"
  onkeydown={(e) => { if (e.key === 'Escape') onClose(); }}
  onclick={(e) => { if (e.target === e.currentTarget) onClose(); }}
>
  <div class="bg-[#121216] border border-[#282834] rounded-md w-full max-w-[620px] max-h-[85vh] overflow-y-auto shadow-2xl">
    <div class="bg-[#18181f] border-b border-[#1e1e26] px-5 py-4 flex items-center justify-between">
      <span class="text-lg font-semibold text-white" id="install-modal-title">{title}</span>
      <button type="button" class="border border-[#1e1e26] text-[#6c6c78] hover:text-white hover:border-white px-2.5 py-1 rounded cursor-pointer" aria-label="Fermer" onclick={onClose}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/>
        </svg>
      </button>
    </div>

    <div class="p-6 flex flex-col gap-4">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
        {#each ['01 · Format', '02 · Lancement', '03 · En Jeu'] as label, i}
          <button
            type="button"
            onclick={() => (stepIdx = i)}
            class="border rounded px-2.5 py-2 text-sm text-center cursor-pointer transition-colors {stepIdx === i
              ? 'bg-[#181822] border-white text-white font-bold'
              : 'bg-[#101017] border-[#262632] text-[#8b8b9c] hover:border-[#6b6b80] hover:text-white'}"
          >
            {label}
          </button>
        {/each}
      </div>

      <div class="bg-[#0a0a0f] border border-[#272734] rounded p-5 min-h-[158px]">
        {#if stepIdx === 0}
          <h4 class="text-lg text-white mb-2.5">Choisissez votre formule</h4>
          <p class="text-[0.96rem] text-[#a0a0ab] leading-relaxed mb-2">{summaryPatcher}</p>
          <p class="text-[0.96rem] text-[#a0a0ab] leading-relaxed">{summaryFormat}</p>
        {:else if stepIdx === 1}
          <h4 class="text-lg text-white mb-2.5">Lancer l'application</h4>
          <p class="text-[0.96rem] text-[#a0a0ab] leading-relaxed mb-2">
            • <strong class="text-white">Windows</strong> : lancez <code class="text-amber-300">Undertale-Trilogy-Patcher.exe</code> (si SmartScreen s'affiche : <em>Informations complémentaires → Exécuter quand même</em>).
          </p>
          <p class="text-[0.96rem] text-[#a0a0ab] leading-relaxed">
            • <strong class="text-white">Linux &amp; Steam Deck</strong> : ouvrez l'AppImage ou extrayez l'archive fournie sans configuration manuelle.
          </p>
        {:else}
          <h4 class="text-lg text-white mb-2.5">Profitez du jeu en français</h4>
          <p class="text-[0.96rem] text-[#a0a0ab] leading-relaxed mb-2">Sélectionnez votre jeu dans la bibliothèque du patcheur puis cliquez sur <strong class="text-white">Appliquer le patch</strong>.</p>
          <p class="text-sm text-zinc-400">Sur Steam Deck : clic droit → « Ajouter à Steam » pour y jouer directement en mode Gaming.</p>
        {/if}
      </div>

      <div class="flex items-center justify-between pt-3.5 border-t border-[#22222d]">
        <button
          type="button"
          class="bg-[#14141d] border border-[#323242] text-zinc-200 px-3.5 py-1.5 rounded text-sm cursor-pointer disabled:opacity-35 disabled:cursor-default"
          disabled={stepIdx === 0}
          onclick={() => (stepIdx = Math.max(0, stepIdx - 1))}
        >
          ← Précédent
        </button>
        <button
          type="button"
          class="bg-[#14141d] border border-white text-white px-3.5 py-1.5 rounded text-sm cursor-pointer hover:bg-white hover:text-black transition-colors"
          onclick={() => (stepIdx >= 2 ? onClose() : (stepIdx += 1))}
        >
          {stepIdx >= 2 ? 'Terminer ✓' : 'Suivant →'}
        </button>
      </div>
    </div>
  </div>
</div>
