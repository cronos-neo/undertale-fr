<script lang="ts">
  import { onMount } from 'svelte';
  import PixelHeartSvg from './PixelHeartSvg.svelte';
  import InstallModal from './InstallModal.svelte';
  import { copyText, detectOSInfo, type TargetOS } from '$lib/utils/os';

  interface Props {
    gameKey: 'uty' | 'ry';
    title: string;
    accentWord: string;
    accentClass: 'yellow' | 'red';
    breadcrumb: string;
    bannerSrc: string;
    bannerAlt: string;
    bannerClass?: string;
    synopsis: string;
    bylineHtml: string;
    winZip: string;
    winSize: string;
    linZip: string;
    linSize: string;
    saveLinux: string;
    saveWin: string;
    modalTitle: string;
  }

  let props: Props = $props();
  let os = $state<TargetOS>('windows');
  let osDetected = $state(false);
  let osLabel = $state('Windows 10 / 11');
  let modalOpen = $state(false);
  let copied = $state(false);

  onMount(() => {
    const info = detectOSInfo();
    os = info.os;
    osDetected = info.detected;
    osLabel = info.label;
    if (window.location.hash === '#install-guide') modalOpen = true;
  });

  const isLinux = $derived(os === 'linux');
  const savePath = $derived(isLinux ? props.saveLinux : props.saveWin);
  const repackUrl = $derived(isLinux ? props.linZip : props.winZip);
  const repackSize = $derived(isLinux ? props.linSize : props.winSize);
  const patcherUrl = $derived(isLinux ? '/downloads/Undertale-Trilogy-Patcher.AppImage' : '/downloads/Undertale-Trilogy-Patcher.exe');
  const patcherTag = $derived(isLinux ? 'AppImage · 2,3 Mo' : 'EXE · 2,6 Mo');
  const patcherFormat = $derived(isLinux ? 'AppImage Linux & Steam Deck (icône intégrée)' : 'Exécutable Windows .EXE');

  async function doCopy() {
    if (await copyText(savePath)) {
      copied = true;
      setTimeout(() => (copied = false), 1800);
    }
  }
</script>

<main class="relative z-1 max-w-[1240px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-20 w-full">
  <nav class="flex items-center gap-2 text-base text-[#6c6c78] mb-6">
    <a href="/" class="text-[#a0a0ab] hover:text-white">Accueil</a><span>/</span><span class="text-white">{props.breadcrumb}</span>
  </nav>

  <section class="bg-[#121216] border border-[#282834] rounded-md overflow-hidden mb-9 shadow-xl">
    <div class="w-full h-[220px] sm:h-[320px] lg:h-[420px] bg-[#09090d] border-b border-[#282834] overflow-hidden relative">
      <img
        src={props.bannerSrc}
        alt={props.bannerAlt}
        class="pixel-art w-full h-full object-cover {props.bannerClass ? 'object-[center_45%]' : 'object-[center_30%]'} block"
      />
      <div class="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#121216] to-transparent pointer-events-none"></div>
    </div>
    <div class="p-6 sm:px-9 sm:py-8 flex flex-col gap-3.5">
      <div class="flex flex-col gap-2">
        <h1 class="text-2xl sm:text-4xl text-white tracking-wide leading-tight">
          {props.title}
          <span class={props.accentClass === 'yellow' ? 'text-[#fbbf24]' : 'text-[#f43f5e]'}>{props.accentWord}</span>
        </h1>
        <div class="flex items-center gap-3 flex-wrap text-base text-[#6c6c78] [&_.byline-separator]:text-[#282834] [&_strong]:text-white [&_a]:text-[#fbbf24] [&_a]:underline">
          {@html props.bylineHtml}
        </div>
      </div>
      <p class="text-base sm:text-lg leading-relaxed text-[#a0a0ab] max-w-[980px]">{props.synopsis}</p>
    </div>
  </section>

  <section class="bg-[#121216] border border-[#282834] rounded-md overflow-hidden mb-12 shadow-xl" id="install-guide">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 sm:px-8 py-5 bg-[#0e0e14] border-b border-[#282834]">
      <div>
        <h2 class="text-xl sm:text-2xl text-white tracking-wide">Téléchargements &amp; Installation</h2>
        <p class="text-sm text-[#a0a0ab] flex items-center gap-2 mt-1">
          <span class="inline-block w-2 h-2 rounded-full {osDetected ? 'bg-emerald-400' : 'bg-amber-400'}"></span>
          <span>{osDetected ? 'Machine détectée :' : 'Par défaut :'} <strong class="text-white">{osLabel}</strong></span>
        </p>
      </div>
      <div class="inline-flex items-center bg-[#07070a] border border-[#282834] rounded p-1 gap-1 self-start sm:self-auto" role="tablist">
        <button
          type="button"
          class="px-4 py-2 rounded-sm text-sm sm:text-base cursor-pointer transition-colors {!isLinux ? 'bg-[#fbbf24] text-[#09090b] font-bold' : 'text-[#a0a0ab] hover:text-white'}"
          onclick={() => (os = 'windows')}
        >
          Windows 10 / 11
        </button>
        <button
          type="button"
          class="px-4 py-2 rounded-sm text-sm sm:text-base cursor-pointer transition-colors {isLinux ? 'bg-[#fbbf24] text-[#09090b] font-bold' : 'text-[#a0a0ab] hover:text-white'}"
          onclick={() => (os = 'linux')}
        >
          Linux &amp; Steam Deck
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-px bg-[#282834]">
      <div class="bg-[#121216] hover:bg-[#14141c] p-6 sm:p-8 flex flex-col justify-between gap-6 transition-colors">
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between gap-3">
            <span class="text-xs sm:text-sm uppercase tracking-wider text-[#fbbf24]">Option 1 · Aucun jeu requis</span>
            <span class="text-xs sm:text-sm text-[#a0a0ab] border border-[#1e1e26] px-2 py-0.5 rounded-xs bg-[#0c0c10]">{isLinux ? 'Linux / Steam Deck' : 'Windows 10 / 11'}</span>
          </div>
          <h3 class="text-xl sm:text-2xl font-semibold text-white">Jeu Complet Prêt à Jouer</h3>
          <p class="text-base text-[#a0a0ab] leading-relaxed">
            Vous n'avez pas le jeu d'origine ? Téléchargez directement l'archive complète en français ({repackSize}).
          </p>
        </div>
        <a
          href={repackUrl}
          download
          class="w-full flex items-center justify-between gap-3 px-5 py-3.5 rounded bg-[#fbbf24] hover:bg-[#f59e0b] border border-[#d97706] text-[#111116] font-bold text-base sm:text-lg shadow-[0_4px_0_#b45309] active:translate-y-0.5 transition"
        >
          <span class="inline-flex items-center gap-2.5"><PixelHeartSvg size={16} /><span>Jeu Complet ({isLinux ? 'Linux' : 'Windows'})</span></span>
          <span class="text-xs px-2 py-0.5 rounded-xs bg-black/85 text-[#fbbf24]">.ZIP · {repackSize}</span>
        </a>
      </div>

      <div class="bg-[#121216] hover:bg-[#14141c] p-6 sm:p-8 flex flex-col justify-between gap-6 transition-colors">
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between gap-3">
            <span class="text-xs sm:text-sm uppercase tracking-wider text-sky-400">Option 2 · Vous avez déjà le jeu</span>
            <span class="text-xs sm:text-sm text-[#6c6c78] border border-[#1e1e26] px-2 py-0.5 rounded-xs bg-[#0c0c10]">Steam / DRM-Free</span>
          </div>
          <h3 class="text-xl sm:text-2xl font-semibold text-white">Patcheur Automatique</h3>
          <p class="text-base text-[#a0a0ab] leading-relaxed">Traduit votre copie existante sans modifier vos sauvegardes ({patcherFormat}).</p>
        </div>
        <a
          href={patcherUrl}
          download
          class="w-full flex items-center justify-between gap-3 px-5 py-3.5 rounded bg-[#101018] hover:bg-[#171722] border border-[#282834] hover:border-white text-zinc-100 font-semibold text-base sm:text-lg shadow-[0_4px_0_#07070a] active:translate-y-0.5 transition"
        >
          <span>Télécharger le Patcheur</span>
          <span class="text-xs px-2 py-0.5 rounded-xs bg-[#1a1a24] text-zinc-400 border border-[#282834]">{patcherTag}</span>
        </a>
      </div>
    </div>

    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 sm:px-8 py-4.5 bg-[#09090d] border-t border-[#282834]">
      <div class="flex items-center gap-3 flex-wrap">
        <span class="text-sm text-[#6c6c78]"><strong class="text-[#fbbf24]">&gt;_</strong> Emplacement des sauvegardes :</span>
        <div class="inline-flex items-center gap-2 bg-[#121218] border border-[#282834] rounded-xs px-2.5 py-1">
          <code id="save-path-text" class="text-sm text-white break-all">{savePath}</code>
          <button type="button" class="text-xs font-semibold text-black bg-white hover:bg-slate-200 px-2.5 py-0.5 rounded-xs cursor-pointer" onclick={doCopy}>
            {copied ? 'Copié !' : 'Copier'}
          </button>
        </div>
      </div>
      <button type="button" class="text-base text-[#a0a0ab] hover:text-white underline cursor-pointer self-start sm:self-auto" onclick={() => (modalOpen = true)}>
        Guide d'installation rapide →
      </button>
    </div>
  </section>

  <section class="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
    <a href="/faq" class="ut-card p-6 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition">
      <div><h4 class="text-xl text-white mb-2">Foire Aux Questions</h4><p class="text-base text-[#a0a0ab]">Guide d'installation pas-à-pas, astuces Steam Deck, gestion des manettes et dépannage.</p></div>
      <span class="text-base text-white font-semibold">Consulter la FAQ →</span>
    </a>
    <a href="/credits" class="ut-card p-6 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition">
      <div><h4 class="text-xl text-white mb-2">L'Équipe du Projet</h4><p class="text-base text-[#a0a0ab]">Découvrez les traducteurs, ingénieurs et contributeurs bénévoles derrière cette version française.</p></div>
      <span class="text-base text-white font-semibold">Voir les crédits →</span>
    </a>
    <a href="https://discord.gg/gtVB9WVuWA" target="_blank" rel="noopener noreferrer" class="ut-card p-6 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition">
      <div><h4 class="text-xl text-white mb-2">Communauté Discord</h4><p class="text-base text-[#a0a0ab]">Échangez avec les joueurs, signalez d'éventuelles coquilles et suivez les mises à jour.</p></div>
      <span class="text-base text-white font-semibold">Rejoindre le Discord ↗</span>
    </a>
  </section>
</main>

<InstallModal open={modalOpen} title={props.modalTitle} onClose={() => (modalOpen = false)} />
