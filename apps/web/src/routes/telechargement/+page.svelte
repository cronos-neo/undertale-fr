<script lang="ts">
  import { onMount } from 'svelte';
  import { copyText, detectOSInfo, type TargetOS } from '$lib/utils/os';
  import PixelHeartSvg from '$lib/components/PixelHeartSvg.svelte';

  interface ShaRow {
    file: string;
    size: string;
    sha: string;
  }

  let os = $state<TargetOS>('windows');
  let osDetected = $state(false);
  let osLabel = $state('Windows 10 / 11');
  let cmdCopied = $state(false);
  let shaRows = $state<ShaRow[]>([
    { file: 'uty-fr-v0.5.0.xdelta', size: '54.0 Mo', sha: 'c227defe6d78994e3f1b9323a0c462a91906049bbf381930ca6964eeda23dfa3' },
    { file: 'ry-fr-v2.2.0.xdelta', size: '12.1 Mo', sha: 'd1d9213945d3538a202028b1adfe9d7aca832a739d05b099686b5ce055d9fdc8' },
    { file: 'ut-fr-win-v1.8.xdelta', size: '3.7 Mo', sha: '5a4de9ccd88a1ad420e06bd4bccfe524e5229ca793389bc47a9be691d850cc14' },
    { file: 'ut-fr-linux-v1.8.xdelta', size: '5.5 Mo', sha: '83d50395e6b5bf1aabcf14813c8a66ca4c2d98689c06a55c5c76cd5074777f18' }
  ]);

  const LINUX_CMD = 'chmod +x ~/Téléchargements/Undertale-Trilogy-Patcher.AppImage && ~/Téléchargements/Undertale-Trilogy-Patcher.AppImage';

  onMount(async () => {
    const info = detectOSInfo();
    os = info.os;
    osDetected = info.detected;
    osLabel = info.label;
    if (window.location.hash === '#linux') os = 'linux';
    else if (window.location.hash === '#windows') os = 'windows';
    try {
      const r = await fetch('/downloads/versions.json', { cache: 'no-cache' });
      if (!r.ok) return;
      const data = await r.json();
      if (!data?.projects) return;
      const rows: ShaRow[] = [];
      for (const proj of Object.values(data.projects) as Array<Record<string, { filename: string; size: number; sha256: string }>>) {
        if (proj.patch?.sha256) rows.push({ file: proj.patch.filename, size: `${(proj.patch.size / (1024 * 1024)).toFixed(1)} Mo`, sha: proj.patch.sha256 });
        if (proj.patch_linux?.sha256) rows.push({ file: proj.patch_linux.filename, size: `${(proj.patch_linux.size / (1024 * 1024)).toFixed(1)} Mo`, sha: proj.patch_linux.sha256 });
      }
      if (rows.length) shaRows = rows;
    } catch {}
  });

  async function copyCmd() {
    if (await copyText(LINUX_CMD)) {
      cmdCopied = true;
      setTimeout(() => (cmdCopied = false), 1600);
    }
  }
</script>

<svelte:head>
  <title>Téléchargements • Undertale FR</title>
  <meta name="description" content="Centre de téléchargement officiel : patcheur automatique Windows / Linux et jeux complets prêts à jouer vérifiés par SHA-256." />
</svelte:head>

<main class="relative z-1 max-w-[1240px] mx-auto px-4 sm:px-6 pt-10 pb-20 w-full">
  <div class="mb-8 max-w-[780px]">
    <h1 class="text-[clamp(2.2rem,5vw,3rem)] text-white tracking-wide mb-3">Centre de Téléchargement</h1>
    <p class="text-base sm:text-lg text-[#a0a0ab] leading-relaxed">
      Téléchargements adaptés à votre système : <strong class="text-white">Patcheur Automatique</strong> si vous possédez déjà le jeu, ou <strong class="text-white">Jeu Complet</strong> prêt à lancer.
    </p>
  </div>

  <!-- Sélecteur de système + détection automatique -->
  <div class="flex items-center justify-between flex-wrap gap-4 bg-[#0d0d14] border border-[#282834] rounded-md px-5 py-4 mb-8">
    <div class="inline-flex bg-[#060609] border border-[#1e1e26] rounded p-1 gap-1" role="tablist" aria-label="Système d'exploitation">
      <button
        id="windows"
        type="button"
        role="tab"
        aria-selected={os === 'windows'}
        class="px-4 py-2 rounded-xs text-sm sm:text-base cursor-pointer transition-colors {os === 'windows' ? 'bg-[#fbbf24] text-[#09090b] font-bold' : 'text-[#a0a0ab] hover:text-white'}"
        onclick={() => (os = 'windows')}
      >
        Windows 10 / 11
      </button>
      <button
        id="linux"
        type="button"
        role="tab"
        aria-selected={os === 'linux'}
        class="px-4 py-2 rounded-xs text-sm sm:text-base cursor-pointer transition-colors {os === 'linux' ? 'bg-[#fbbf24] text-[#09090b] font-bold' : 'text-[#a0a0ab] hover:text-white'}"
        onclick={() => (os = 'linux')}
      >
        Linux &amp; Steam Deck
      </button>
    </div>

    <div class="flex items-center gap-2 text-sm text-[#a0a0ab]">
      <span class="inline-block w-2 h-2 rounded-full {osDetected ? 'bg-emerald-400' : 'bg-amber-400'}"></span>
      <span>{osDetected ? 'Machine détectée :' : 'Par défaut :'}</span>
      <strong id="dl-detected-os-label" class="text-white">{osLabel}</strong>
    </div>
  </div>

  <!-- Vue dédiée Windows 10 / 11 -->
  <div id="patcheur">
  {#if os === 'windows'}
    <section class="mb-10 flex flex-col gap-6">
      <div class="bg-gradient-to-br from-[#121624] via-[#10121b] to-[#0c0d13] border border-sky-400/40 rounded-lg p-6 sm:p-8 shadow-xl">
        <div class="flex items-center justify-between flex-wrap gap-3 mb-6 pb-5 border-b border-white/10">
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-md bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-300 shrink-0">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3 5.5L10.5 4.4V11.3H3V5.5ZM11.7 4.2L21 2.8V11.3H11.7V4.2ZM3 12.5H10.5V19.6L3 18.5V12.5ZM11.7 12.5H21V21.2L11.7 19.8V12.5Z" />
              </svg>
            </div>
            <div>
              <span class="text-xs font-semibold uppercase tracking-wider text-sky-300">Édition Recommandée</span>
              <h2 class="text-2xl text-white tracking-wide">Téléchargements pour Windows 10 / 11</h2>
            </div>
          </div>
          <span class="text-xs px-3 py-1 rounded bg-sky-500/10 border border-sky-400/30 text-sky-200">64-bit · Sans installation requise</span>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <!-- Patcheur Windows -->
          <div class="bg-[#0b0c12] border border-[#282834] rounded-md p-6 flex flex-col justify-between gap-5">
            <div>
              <span class="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-[#fbbf24]/15 text-[#fbbf24] border border-[#fbbf24]/30 mb-3">
                Vous avez déjà le jeu (Steam / DRM-Free)
              </span>
              <h3 class="text-xl font-semibold text-white mb-2">Patcheur Automatique Windows</h3>
              <p class="text-sm sm:text-base text-[#a0a0ab] leading-relaxed">
                Détecte automatiquement vos dossiers Steam ou locaux et applique la traduction française d'Undertale, Yellow et Red &amp; Yellow en préservant vos sauvegardes.
              </p>
            </div>
            <div class="flex flex-col gap-3">
              <a
                href="/downloads/Undertale-Trilogy-Patcher.exe"
                download
                class="w-full flex items-center justify-between gap-3 px-5 py-3.5 rounded bg-[#fbbf24] hover:bg-[#f59e0b] border border-[#d97706] text-[#111116] font-bold text-base shadow-[0_4px_0_#b45309] active:translate-y-0.5 transition"
              >
                <span class="inline-flex items-center gap-2.5">
                  <PixelHeartSvg size={18} />
                  <span>Télécharger le Patcheur (.exe)</span>
                </span>
                <span class="text-xs px-2 py-0.5 rounded-xs bg-black/85 text-[#fbbf24] shrink-0">2,6 Mo</span>
              </a>
              <p class="text-xs text-[#6c6c78] leading-relaxed">
                Astuce : si Windows SmartScreen s'affiche, cliquez sur <span class="text-[#a0a0ab]">« Informations complémentaires »</span> puis <span class="text-[#a0a0ab]">« Exécuter quand même »</span>.
              </p>
            </div>
          </div>

          <!-- Jeux Complets Windows -->
          <div class="bg-[#0b0c12] border border-[#282834] rounded-md p-6 flex flex-col justify-between gap-5">
            <div>
              <span class="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-white/5 text-[#a0a0ab] border border-[#1e1e26] mb-3">
                Aucun jeu d'origine requis
              </span>
              <h3 class="text-xl font-semibold text-white mb-2">Jeux Complets Prêts à Jouer</h3>
              <p class="text-sm sm:text-base text-[#a0a0ab] leading-relaxed">
                Archives Windows complètes avec la traduction française déjà intégrée. Décompressez le `.zip` et lancez le jeu directement.
              </p>
            </div>
            <div class="flex flex-col gap-3">
              <a
                href="/downloads/Undertale.Red.and.Yellow.v2.1.4.FR.Windows.zip"
                download
                class="flex items-center justify-between gap-3 px-4.5 py-3.5 bg-[#18181f] hover:bg-[#1e1e28] border border-rose-400/35 hover:border-rose-400 rounded text-white text-sm sm:text-base transition"
              >
                <span>Undertale Red &amp; Yellow v2.1.4 FR (Windows)</span>
                <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-rose-300 shrink-0">190 Mo</span>
              </a>
              <a
                href="/downloads/Undertale.Yellow.v1_1PatchFr.zip"
                download
                class="flex items-center justify-between gap-3 px-4.5 py-3.5 bg-[#18181f] hover:bg-[#1e1e28] border border-amber-400/35 hover:border-amber-400 rounded text-white text-sm sm:text-base transition"
              >
                <span>Undertale Yellow v1.1 FR (Windows)</span>
                <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-amber-300 shrink-0">235 Mo</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between flex-wrap gap-3 px-4 py-3 rounded bg-[#0c0c12] border border-[#1e1e26] text-sm text-[#a0a0ab]">
        <span>Vous téléchargez pour un Steam Deck ou un PC Linux ?</span>
        <button type="button" class="text-[#fbbf24] hover:underline font-semibold cursor-pointer" onclick={() => (os = 'linux')}>
          Basculer vers les téléchargements Linux &amp; Steam Deck →
        </button>
      </div>
    </section>

  <!-- Vue dédiée Linux & Steam Deck -->
  {:else}
    <section class="mb-10 flex flex-col gap-6">
      <div class="bg-gradient-to-br from-[#14111d] via-[#101219] to-[#0c0d13] border border-amber-400/40 rounded-lg p-6 sm:p-8 shadow-xl">
        <div class="flex items-center justify-between flex-wrap gap-3 mb-6 pb-5 border-b border-white/10">
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-md bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="2" y="6" width="20" height="12" rx="4" />
                <line x1="7" y1="12" x2="11" y2="12" />
                <line x1="9" y1="10" x2="9" y2="14" />
                <circle cx="15.5" cy="11" r="1" fill="currentColor" />
                <circle cx="17.5" cy="13" r="1" fill="currentColor" />
              </svg>
            </div>
            <div>
              <span class="text-xs font-semibold uppercase tracking-wider text-amber-300">Édition Recommandée</span>
              <h2 class="text-2xl text-white tracking-wide">Téléchargements pour Linux &amp; Steam Deck</h2>
            </div>
          </div>
          <span class="text-xs px-3 py-1 rounded bg-amber-400/10 border border-amber-400/30 text-amber-200">SteamOS · x86_64 · Icône intégrée</span>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <!-- Patcheur Linux -->
          <div class="bg-[#0b0c12] border border-[#282834] rounded-md p-6 flex flex-col justify-between gap-5">
            <div>
              <span class="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-[#fbbf24]/15 text-[#fbbf24] border border-[#fbbf24]/30 mb-3">
                Vous avez déjà le jeu (Steam / DRM-Free)
              </span>
              <h3 class="text-xl font-semibold text-white mb-2">Patcheur Automatique Linux</h3>
              <p class="text-sm sm:text-base text-[#a0a0ab] leading-relaxed">
                Détecte automatiquement vos librairies Steam natives et Proton. Disponible en AppImage (icône incluse) ou archive `.tar.gz` avec permissions déjà activées.
              </p>
            </div>
            <div class="flex flex-col gap-3">
              <a
                href="/downloads/Undertale-Trilogy-Patcher.AppImage"
                download
                class="w-full flex items-center justify-between gap-3 px-5 py-3.5 rounded bg-[#fbbf24] hover:bg-[#f59e0b] border border-[#d97706] text-[#111116] font-bold text-base shadow-[0_4px_0_#b45309] active:translate-y-0.5 transition"
              >
                <span class="inline-flex items-center gap-2.5">
                  <PixelHeartSvg size={18} />
                  <span>Patcheur AppImage (Recommandé)</span>
                </span>
                <span class="text-xs px-2 py-0.5 rounded-xs bg-black/85 text-[#fbbf24] shrink-0">2,3 Mo</span>
              </a>
              <a
                href="/downloads/Undertale-Trilogy-Patcher-Linux.tar.gz"
                download
                class="flex items-center justify-between gap-3 px-4.5 py-3 bg-[#18181f] hover:bg-[#1e1e28] border border-white/25 hover:border-white rounded text-white text-sm sm:text-base transition"
              >
                <span>Archive .tar.gz (prête avec +x)</span>
                <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-[#a0a0ab] shrink-0">1,5 Mo</span>
              </a>
              <div class="bg-[#07070b] border border-[#1e1e26] rounded px-3 py-2 flex items-center justify-between gap-2 font-mono text-xs text-cyan-200">
                <code class="overflow-x-auto whitespace-nowrap">{LINUX_CMD}</code>
                <button type="button" class="bg-[#181822] border border-[#282834] hover:border-white text-white rounded px-2.5 py-1 text-xs cursor-pointer shrink-0" onclick={copyCmd}>
                  {cmdCopied ? 'Copié !' : 'Copier'}
                </button>
              </div>
            </div>
          </div>

          <!-- Jeux Complets Linux -->
          <div class="bg-[#0b0c12] border border-[#282834] rounded-md p-6 flex flex-col justify-between gap-5">
            <div>
              <span class="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-white/5 text-[#a0a0ab] border border-[#1e1e26] mb-3">
                Aucun jeu d'origine requis
              </span>
              <h3 class="text-xl font-semibold text-white mb-2">Jeux Complets Linux &amp; Steam Deck</h3>
              <p class="text-sm sm:text-base text-[#a0a0ab] leading-relaxed">
                Archives complètes prêtes à lancer sur Linux natif ou via Proton sur Steam Deck, avec traduction française intégrée.
              </p>
            </div>
            <div class="flex flex-col gap-3">
              <a
                href="/downloads/Undertale.Red.and.Yellow.v2.1.4.FR.Linux.zip"
                download
                class="flex items-center justify-between gap-3 px-4.5 py-3.5 bg-[#18181f] hover:bg-[#1e1e28] border border-rose-400/35 hover:border-rose-400 rounded text-white text-sm sm:text-base transition"
              >
                <span>Undertale Red &amp; Yellow v2.1.4 FR (Linux / Deck)</span>
                <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-rose-300 shrink-0">157 Mo</span>
              </a>
              <a
                href="/downloads/Undertale.Yellow.v1_1PatchFr.zip"
                download
                class="flex items-center justify-between gap-3 px-4.5 py-3.5 bg-[#18181f] hover:bg-[#1e1e28] border border-amber-400/35 hover:border-amber-400 rounded text-white text-sm sm:text-base transition"
              >
                <span>Undertale Yellow v1.1 FR (Proton / Deck)</span>
                <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-amber-300 shrink-0">235 Mo</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between flex-wrap gap-3 px-4 py-3 rounded bg-[#0c0c12] border border-[#1e1e26] text-sm text-[#a0a0ab]">
        <span>Vous téléchargez pour un PC Windows ?</span>
        <button type="button" class="text-[#fbbf24] hover:underline font-semibold cursor-pointer" onclick={() => (os = 'windows')}>
          Basculer vers les téléchargements Windows 10 / 11 →
        </button>
      </div>
    </section>
  {/if}
  </div>

  <details class="bg-[#0b0b11] border border-[#1e1e26] rounded-md p-5 group" id="registre">
    <summary class="cursor-pointer text-base text-[#a0a0ab] hover:text-white list-none flex items-center justify-between gap-4">
      <span>Options avancées · Patchs manuels (.xdelta3) &amp; sommes SHA-256</span>
      <span class="text-xs text-[#6c6c78]">Afficher ↓</span>
    </summary>

    <div class="mt-4 pt-4 border-t border-[#1e1e26] flex flex-col gap-5">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <a href="/downloads/ut-fr-win-v1.8.xdelta" download class="flex items-center justify-between gap-3 px-4 py-3 bg-[#18181f] border border-[#1e1e26] hover:border-white rounded text-white text-sm">
          <span>Patch Brut Undertale Steam Windows (xdelta3)</span>
          <span class="text-xs text-[#a0a0ab]">3,7 Mo</span>
        </a>
        <a href="/downloads/ut-fr-linux-v1.8.xdelta" download class="flex items-center justify-between gap-3 px-4 py-3 bg-[#18181f] border border-[#1e1e26] hover:border-white rounded text-white text-sm">
          <span>Patch Brut Undertale Steam Linux (xdelta3)</span>
          <span class="text-xs text-[#a0a0ab]">5,5 Mo</span>
        </a>
        <a href="/downloads/uty-fr-v0.5.0.xdelta" download class="flex items-center justify-between gap-3 px-4 py-3 bg-[#18181f] border border-[#1e1e26] hover:border-white rounded text-white text-sm">
          <span>Patch Brut Undertale Yellow (xdelta3)</span>
          <span class="text-xs text-[#a0a0ab]">54 Mo</span>
        </a>
        <a href="/downloads/ry-fr-v2.2.0.xdelta" download class="flex items-center justify-between gap-3 px-4 py-3 bg-[#18181f] border border-[#1e1e26] hover:border-white rounded text-white text-sm">
          <span>Patch Brut Red &amp; Yellow (xdelta3)</span>
          <span class="text-xs text-[#a0a0ab]">12 Mo</span>
        </a>
      </div>

      <section class="bg-[#121216] border border-[#282834] rounded-md overflow-hidden">
        <div class="bg-[#18181f] border-b border-[#1e1e26] px-5 py-4 flex justify-between items-center flex-wrap gap-3">
          <h3 class="text-xl text-white tracking-wide">Sommes SHA-256</h3>
          <span class="text-sm text-[#6c6c78]">Depuis <a href="/downloads/versions.json" class="text-[#38bdf8] hover:underline">versions.json</a></span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm min-w-[680px]">
            <thead>
              <tr class="bg-[#08080c] border-b border-[#1e1e26] text-left text-xs text-[#6c6c78] uppercase tracking-wider">
                <th class="px-5 py-3">Patch</th>
                <th class="px-5 py-3">Taille</th>
                <th class="px-5 py-3">Empreinte SHA-256</th>
              </tr>
            </thead>
            <tbody id="sha256-registry-body" class="divide-y divide-[#1e1e26]">
              {#each shaRows as row}
                <tr class="hover:bg-white/[0.02]">
                  <td class="px-5 py-3 text-white font-mono text-xs">{row.file}</td>
                  <td class="px-5 py-3 text-[#a0a0ab]">{row.size}</td>
                  <td class="px-5 py-3 text-[#a0a0ab] font-mono text-xs break-all">{row.sha}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </details>
</main>
