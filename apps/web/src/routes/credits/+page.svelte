<script lang="ts">
  import '$lib/styles/cronos-elevator.css';
  import { onDestroy, onMount } from 'svelte';
  import { bindElevatorTriggers } from '$lib/elevator/main.js';
  import { codexStore } from '$lib/anthan/codex.svelte';
  import { avatarUrl } from '$lib/anthan/anthanData';
  import { stopAnthanMusic } from '$lib/anthan/anthanAudio';
  import { AnthanCardFxRenderer } from '$lib/anthan/anthanCanvas';

  let fxCanvas = $state<HTMLCanvasElement | null>(null);
  let fxRenderer: AnthanCardFxRenderer | null = null;

  const entry = $derived(codexStore.currentEntry);

  function rollCard() {
    const picked = codexStore.roll();
    fxRenderer?.burst(picked.tier.color);
    fxRenderer?.start(picked.cardFx);
  }

  $effect(() => {
    const cur = codexStore.currentEntry;
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('anthan-horror-mode', cur.cardFx === 'fx-evil');
    }
    if (fxRenderer && cur.cardFx) {
      fxRenderer.start(cur.cardFx);
    }
  });

  onMount(() => {
    bindElevatorTriggers();
    fxRenderer = new AnthanCardFxRenderer(() => fxCanvas);
    if (codexStore.currentEntry.cardFx) {
      fxRenderer.start(codexStore.currentEntry.cardFx);
    }
  });

  onDestroy(() => {
    fxRenderer?.stop();
    stopAnthanMusic();
    if (typeof document !== 'undefined') {
      document.body.classList.remove('anthan-horror-mode');
    }
  });
</script>

<svelte:head>
  <title>Crédits &amp; Équipe • Undertale FR</title>
  <meta name="description" content="Équipe de traduction et développement d'Undertale FR : Arvix, Anthan, Cronos, ainsi que les créateurs originaux." />
</svelte:head>

<main class="relative z-1 max-w-[1240px] mx-auto px-4 sm:px-6 pt-10 pb-20 w-full">
  <nav class="flex items-center gap-2 text-base text-[#6c6c78] mb-6">
    <a href="/" class="text-[#a0a0ab] hover:text-white">Accueil</a><span>/</span><span class="text-white">L'Équipe du Projet</span>
  </nav>

  <section class="mb-11">
    <h1 class="text-3xl sm:text-4xl text-white tracking-wide mb-3">L'Équipe du Projet</h1>
    <p class="text-base sm:text-lg text-[#a0a0ab] max-w-[760px] leading-relaxed">
      Développeurs, traducteurs et contributeurs bénévoles ayant coordonné et réalisé les adaptations françaises complètes pour Undertale Yellow et Undertale Red &amp; Yellow.
    </p>
  </section>

  <div class="mistral-section-tab-bar">
    <div class="mistral-tab-badge tab-badge-yellow"><span class="text-xs leading-none">■</span><span>UNDERTALE YELLOW · TRADUCTION FRANÇAISE</span></div>
    <div class="mistral-tab-line tab-line-yellow"></div>
  </div>
  <div class="grid grid-cols-1 gap-7 mb-12">
    <div class="ut-card p-6 flex flex-col sm:flex-row gap-5 items-start">
      <div class="w-[68px] h-[68px] bg-[#08080c] border border-[#282834] rounded-md overflow-hidden shrink-0">
        <img src="/assets/images/arvix_pp.webp" alt="Avatar Arvix" width="72" height="72" class="w-full h-full object-cover pixel-art" loading="lazy">
      </div>
      <div class="flex-1 min-w-0">
        <h3 class="text-2xl font-semibold text-white mb-1.5">Arvix</h3>
        <span class="inline-block text-sm font-semibold text-zinc-200 bg-[#181822] border border-[#282834] rounded px-2.5 py-0.5 mb-3">Undertale Yellow FR</span>
        <p class="text-base text-[#a0a0ab] leading-relaxed mb-3.5">Traducteur et développeur d'Undertale Yellow en français : adaptation intégrale de la préquelle, dialogues, jeux de mots et intégration complète du projet.</p>
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-xs text-[#a0a0ab] bg-[#13131b] border border-[#282834] px-2.5 py-1 rounded-xs">Traducteur</span>
          <span class="text-xs text-[#a0a0ab] bg-[#13131b] border border-[#282834] px-2.5 py-1 rounded-xs">Développeur</span>
        </div>
      </div>
    </div>
  </div>

  <div class="mistral-section-tab-bar">
    <div class="mistral-tab-badge tab-badge-red"><span class="text-xs leading-none">■</span><span>UNDERTALE RED &amp; YELLOW · ADAPTATION FRANÇAISE</span></div>
    <div class="mistral-tab-line tab-line-red"></div>
  </div>
  <div class="grid grid-cols-1 gap-7 mb-12">
    <div
      class="ut-card p-6 flex flex-col gap-3.5 cursor-pointer {codexStore.impactClass}"
      id="anthan-card-root"
      data-fx={entry.cardFx}
      role="button"
      tabindex="0"
      onclick={rollCard}
      onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && rollCard()}
    >
      <canvas bind:this={fxCanvas} class="anthan-fx-canvas" id="anthan-fx-canvas" aria-hidden="true"></canvas>
      <div class="flex items-start gap-4 w-full">
        <div class="anthan-avatar-frame w-[74px] h-[74px] bg-[#08080c] border border-[#282834] rounded-md overflow-hidden shrink-0" style:border-color={entry.tier.color}>
          <img src={avatarUrl(entry.avatarKey)} alt={entry.name} width="74" height="74" class="w-full h-full object-cover" loading="lazy">
        </div>
        <div class="flex-1 min-w-0 flex flex-col gap-1.5">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <h3 class="text-2xl font-semibold text-white">
              <span class="anthan-glitch-target anthan-font-{entry.fontStyle}">{entry.name}</span>
            </h3>
            <div class="flex items-center flex-wrap gap-2.5" id="anthan-live-desc">
              <span
                class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-mono text-xs font-semibold bg-[#12121c]/90 border"
                id="anthan-rarity-chip"
                style:color={entry.tier.color}
                style:border-color={entry.tier.color}
              >
                {entry.tier.label}
              </span>
              <span class="text-sm text-zinc-200">{entry.hint}</span>
            </div>
          </div>
          <div class="flex items-center flex-wrap gap-2">
            <span class="text-xs font-semibold text-zinc-200 bg-[#181822] border border-[#282834] rounded px-2.5 py-0.5">Undertale Red &amp; Yellow FR</span>
            <span class="text-xs text-[#a0a0ab] bg-[#13131b] border border-[#282834] px-2.5 py-0.5 rounded-xs">Traducteur</span>
          </div>
        </div>
      </div>
      <p class="text-base text-[#a0a0ab] leading-relaxed">Réalisation de la majorité de la traduction et de l'adaptation d'Undertale Red &amp; Yellow en langue française : dialogues croisés entre Clover et Chara et fidélité au texte original.</p>
      <div class="flex items-center gap-2.5">
        <button
          type="button"
          class="bg-[#14141d] border border-[#2e2e3d] hover:border-white text-zinc-200 hover:text-white text-xs sm:text-sm px-3 py-1.5 rounded-xs cursor-pointer transition-colors"
          id="open-anthan-codex-btn"
          onclick={(e) => { e.stopPropagation(); codexStore.modalOpen = true; }}
        >
          Analytique Anhtna ({codexStore.unlockedCount}/{codexStore.totalCount})
        </button>
      </div>
    </div>
  </div>

  <div class="mistral-section-tab-bar" id="outils">
    <div class="mistral-tab-badge tab-badge-cyan"><span class="text-xs leading-none">■</span><span>INFRASTRUCTURE TECHNIQUE &amp; OUTILLAGE COMMUN</span></div>
    <div class="mistral-tab-line tab-line-cyan"></div>
  </div>
  <div class="grid grid-cols-1 gap-7 mb-12">
    <div class="ut-card p-6 flex flex-col sm:flex-row gap-5 items-start cursor-pointer" id="cronos-card-trigger">
      <div class="w-[68px] h-[68px] bg-[#08080c] border border-[#282834] rounded-md overflow-hidden shrink-0">
        <img src="/assets/images/cronos_PP.webp" alt="Avatar Cronos" class="w-full h-full object-cover pixel-art" width="72" height="72" loading="lazy">
      </div>
      <div class="flex-1 min-w-0">
        <h3 class="text-2xl font-semibold text-white mb-1.5">Cronos</h3>
        <span class="inline-block text-sm font-semibold text-zinc-200 bg-[#181822] border border-[#282834] rounded px-2.5 py-0.5 mb-3">Undertale Red &amp; Yellow, Sites Web &amp; Outillage</span>
        <p class="text-base text-[#a0a0ab] leading-relaxed mb-3.5">Réalisation d'Undertale Red &amp; Yellow FR, des sites web du projet, du Studio de traduction collaboratif, du patcheur multiplateforme en Rust et du packaging natif Linux / Steam Deck.</p>
        <div class="flex items-center gap-2 flex-wrap mb-2.5">
          <span class="text-xs text-[#a0a0ab] bg-[#13131b] border border-[#282834] px-2.5 py-1 rounded-xs">Développeur</span>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-2 px-3 py-1.5 bg-[#14141e] border border-[#3f3f52] hover:border-red-500 hover:bg-[#1f1418] rounded-xs text-white text-sm cursor-pointer transition"
          id="open-cronos-elevator-btn"
        >
          <span>Cliquez sur Cronos : Prendre l'Ascenseur</span>
        </button>
      </div>
    </div>
  </div>

  <div class="mistral-section-tab-bar">
    <div class="mistral-tab-badge tab-badge-neutral"><span class="text-xs leading-none">■</span><span>CRÉATEURS DES JEUX ORIGINAUX &amp; RÉFÉRENCES</span></div>
    <div class="mistral-tab-line tab-line-neutral"></div>
  </div>
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-7 mb-12">
    <div class="ut-card p-6 flex gap-5 items-start">
      <div class="w-[68px] h-[68px] bg-[#08080c] border border-[#282834] rounded-md overflow-hidden shrink-0"><img src="/assets/images/shinix_icon.webp" alt="Avatar Shinix" class="w-full h-full object-cover pixel-art" width="72" height="72" loading="lazy"></div>
      <div class="flex-1 min-w-0"><h3 class="text-2xl font-semibold text-white mb-1.5">Shinix</h3><span class="inline-block text-sm font-semibold text-zinc-200 bg-[#181822] border border-[#282834] rounded px-2.5 py-0.5 mb-2">Créateur du Fangame Red &amp; Yellow</span><p class="text-base text-[#a0a0ab]">Concepteur et développeur du mod de continuité Red &amp; Yellow.</p></div>
    </div>
    <div class="ut-card p-6 flex gap-5 items-start">
      <div class="w-[68px] h-[68px] bg-[#08080c] border border-[#282834] rounded-md overflow-hidden shrink-0"><img src="/assets/images/uty_icon_crisp.webp" alt="Team Yellow" class="w-full h-full object-cover pixel-art" width="72" height="72" loading="lazy"></div>
      <div class="flex-1 min-w-0"><h3 class="text-2xl font-semibold text-white mb-1.5">Team UTY &amp; Master Sword</h3><span class="inline-block text-sm font-semibold text-zinc-200 bg-[#181822] border border-[#282834] rounded px-2.5 py-0.5 mb-2">Créateurs d'Undertale Yellow</span><p class="text-base text-[#a0a0ab]">Développement du fangame préquelle pendant 7 années de travail et 135 pistes originales.</p></div>
    </div>
    <div class="ut-card p-6 flex gap-5 items-start">
      <div class="w-[68px] h-[68px] bg-[#08080c] border border-[#282834] rounded-md overflow-hidden shrink-0"><img src="/assets/images/coeur.webp" alt="Traduction Undertale FR" class="w-full h-full object-cover pixel-art" width="72" height="72" loading="lazy"></div>
      <div class="flex-1 min-w-0"><h3 class="text-2xl font-semibold text-white mb-1.5">Équipe Undertale FR (2016)</h3><span class="inline-block text-sm font-semibold text-zinc-200 bg-[#181822] border border-[#282834] rounded px-2.5 py-0.5 mb-2">Glossaire Canonique de Référence</span><p class="text-base text-[#a0a0ab]">Traduction française originelle du jeu Undertale et lexique canonique fondateur.</p></div>
    </div>
    <div class="ut-card p-6 flex gap-5 items-start">
      <div class="w-[68px] h-[68px] bg-[#08080c] border border-[#282834] rounded-md overflow-hidden shrink-0"><img src="/assets/images/undertale.webp" alt="Toby Fox &amp; Temmie Chang" class="w-full h-full object-cover pixel-art" width="72" height="72" loading="lazy"></div>
      <div class="flex-1 min-w-0"><h3 class="text-2xl font-semibold text-white mb-1.5">Toby Fox &amp; Temmie Chang</h3><span class="inline-block text-sm font-semibold text-zinc-200 bg-[#181822] border border-[#282834] rounded px-2.5 py-0.5 mb-2">Auteurs du Jeu Original Undertale</span><p class="text-base text-[#a0a0ab]">Créateurs du chef-d'œuvre originel Undertale.</p></div>
    </div>
  </div>
</main>
