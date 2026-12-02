<script lang="ts">
  import { onMount } from 'svelte';
  import { copyText, detectOS, type TargetOS } from '$lib/utils/os';

  interface ShaRow {
    file: string;
    size: string;
    sha: string;
  }

  let os = $state<TargetOS>('linux');
  let cmdCopied = $state(false);
  let shaRows = $state<ShaRow[]>([
    { file: 'uty-fr-v0.5.0.xdelta', size: '54.0 Mo', sha: 'c227defe6d78994e3f1b9323a0c462a91906049bbf381930ca6964eeda23dfa3' },
    { file: 'ry-fr-v2.2.0.xdelta', size: '12.1 Mo', sha: 'd1d9213945d3538a202028b1adfe9d7aca832a739d05b099686b5ce055d9fdc8' },
    { file: 'ut-fr-win-v1.8.xdelta', size: '3.7 Mo', sha: '5a4de9ccd88a1ad420e06bd4bccfe524e5229ca793389bc47a9be691d850cc14' },
    { file: 'ut-fr-linux-v1.8.xdelta', size: '5.5 Mo', sha: '83d50395e6b5bf1aabcf14813c8a66ca4c2d98689c06a55c5c76cd5074777f18' }
  ]);

  const LINUX_CMD = 'chmod +x ~/Téléchargements/Undertale-Trilogy-Patcher && ~/Téléchargements/Undertale-Trilogy-Patcher';

  onMount(async () => {
    os = detectOS();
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
  <meta name="description" content="Centre de téléchargement officiel : jeux complets prêts à jouer, patcheur multi-plateforme (~2,6–3,0 Mo) et patchs différentiels xdelta3 vérifiés par SHA-256." />
</svelte:head>

<main class="relative z-1 max-w-[1240px] mx-auto px-4 sm:px-6 pt-10 pb-20 w-full">
  <div class="mb-10 max-w-[780px]">
    <h1 class="text-[clamp(2.2rem,5vw,3rem)] text-white tracking-wide mb-3">Centre de Téléchargement</h1>
    <p class="text-base sm:text-lg text-[#a0a0ab] leading-relaxed">
      Choisissez simplement votre formule : <strong class="text-white">Jeux Complets</strong> si vous n'avez pas le jeu d'origine, ou <strong class="text-white">Patcheur Automatique</strong> pour traduire votre version Steam / DRM-Free.
    </p>
  </div>

  <div class="flex items-center justify-between flex-wrap gap-4 bg-[#0d0d14] border border-[#282834] rounded-md px-5 py-4 mb-6">
    <div class="inline-flex bg-[#060609] border border-[#1e1e26] rounded p-1 gap-1" role="tablist" aria-label="Système d'exploitation">
      <button
        type="button"
        class="px-4 py-2 rounded-xs text-base cursor-pointer transition-colors {os === 'linux' ? 'bg-[#fbbf24] text-[#09090b] font-bold' : 'text-[#a0a0ab] hover:text-white'}"
        onclick={() => (os = 'linux')}
      >
        Linux &amp; Steam Deck
      </button>
      <button
        type="button"
        class="px-4 py-2 rounded-xs text-base cursor-pointer transition-colors {os === 'windows' ? 'bg-[#fbbf24] text-[#09090b] font-bold' : 'text-[#a0a0ab] hover:text-white'}"
        onclick={() => (os = 'windows')}
      >
        Windows 10 / 11
      </button>
    </div>
    <div class="text-sm text-[#a0a0ab]">
      Mis en avant pour : <strong id="dl-detected-os-label" class="text-emerald-400">{os === 'linux' ? 'Linux / Steam Deck' : 'Windows 10 / 11'}</strong>
    </div>
  </div>

  <section class="grid grid-cols-1 lg:grid-cols-2 items-stretch gap-8 mb-14">
    <div class="ut-card p-6 sm:p-8 flex flex-col justify-between gap-6 h-full" id="windows">
      <div>
        <span class="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-white/5 text-[#a0a0ab] border border-[#1e1e26] mb-3">AUCUN JEU REQUIS</span>
        <h2 class="text-2xl text-white tracking-wide mb-2">Jeux Complets Prêts à Jouer</h2>
        <p class="text-base text-[#a0a0ab] leading-relaxed">Archives complètes avec la traduction française incluse. Décompressez et lancez votre partie directement.</p>
      </div>
      <div class="flex flex-col gap-3">
        <a href="/downloads/Undertale.Yellow.v1_1PatchFr.zip" download class="flex items-center justify-between gap-3 px-4.5 py-3.5 bg-[#18181f] hover:bg-[#1e1e28] border border-white/35 hover:border-white rounded text-white text-sm sm:text-base transition">
          <span>Undertale Yellow v1.1 FR (Windows &amp; Deck)</span>
          <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-[#a0a0ab] shrink-0">235 Mo</span>
        </a>
        <a
          href="/downloads/Undertale.Red.and.Yellow.v2.1.4.FR.Windows.zip"
          download
          class="flex items-center justify-between gap-3 px-4.5 py-3.5 bg-[#18181f] hover:bg-[#1e1e28] border {os === 'windows' ? 'border-white/40' : 'border-[#1e1e26]'} hover:border-white rounded text-white text-sm sm:text-base transition"
        >
          <span>Undertale Red &amp; Yellow v2.1.4 FR (Windows)</span>
          <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-[#a0a0ab] shrink-0">217 Mo</span>
        </a>
        <a
          href="/downloads/Undertale.Red.and.Yellow.v2.1.4.FR.Linux.zip"
          download
          id="linux"
          class="flex items-center justify-between gap-3 px-4.5 py-3.5 bg-[#18181f] hover:bg-[#1e1e28] border {os === 'linux' ? 'border-white/40' : 'border-[#1e1e26]'} hover:border-white rounded text-white text-sm sm:text-base transition"
        >
          <span>Undertale Red &amp; Yellow v2.1.4 FR (Linux Natif)</span>
          <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-[#a0a0ab] shrink-0">268 Mo</span>
        </a>
      </div>
    </div>

    <div class="ut-card p-6 sm:p-8 flex flex-col justify-between gap-6 h-full" id="patcheur">
      <div>
        <span class="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-white/5 text-[#a0a0ab] border border-[#1e1e26] mb-3">JEU ORIGINAL EXISTANT (STEAM / DRM-FREE)</span>
        <h2 class="text-2xl text-white tracking-wide mb-2">Patcheur Automatique Trilogie</h2>
        <p class="text-base text-[#a0a0ab] leading-relaxed">Application légère traduisant vos jeux existants (Undertale, Yellow, Red &amp; Yellow) sans jamais toucher à vos sauvegardes.</p>
      </div>
      <div class="flex flex-col gap-3">
        <a
          href="/downloads/Undertale-Trilogy-Patcher.AppImage"
          download
          class="flex items-center justify-between gap-3 px-4.5 py-3.5 bg-[#18181f] hover:bg-[#1e1e28] border {os === 'linux' ? 'border-white/40' : 'border-[#1e1e26]'} hover:border-white rounded text-white text-sm sm:text-base transition"
        >
          <span>Patcheur Linux &amp; Steam Deck (AppImage)</span>
          <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-[#a0a0ab] shrink-0">2,3 Mo</span>
        </a>
        <a
          href="/downloads/Undertale-Trilogy-Patcher-Linux.tar.gz"
          download
          class="flex items-center justify-between gap-3 px-4.5 py-3.5 bg-[#18181f] hover:bg-[#1e1e28] border border-[#1e1e26] hover:border-white rounded text-white text-sm sm:text-base transition"
        >
          <span>Patcheur Linux (Archive .tar.gz + icône +x)</span>
          <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-[#a0a0ab] shrink-0">1,5 Mo</span>
        </a>
        <a
          href="/downloads/Undertale-Trilogy-Patcher.exe"
          download
          class="flex items-center justify-between gap-3 px-4.5 py-3.5 bg-[#18181f] hover:bg-[#1e1e28] border {os === 'windows' ? 'border-white/40' : 'border-[#1e1e26]'} hover:border-white rounded text-white text-sm sm:text-base transition"
        >
          <span>Patcheur Windows (10 / 11 64-bit)</span>
          <span class="text-xs px-2 py-0.5 bg-[#08080c] border border-[#1e1e26] rounded text-[#a0a0ab] shrink-0">2,6 Mo</span>
        </a>
      </div>
    </div>
  </section>

  <details class="bg-[#0b0b11] border border-[#1e1e26] rounded-md p-5 group" id="registre">
    <summary class="cursor-pointer text-base text-[#a0a0ab] hover:text-white list-none flex items-center justify-between gap-4">
      <span>Options avancées · Patchs manuels (.xdelta3), commande Linux &amp; sommes SHA-256</span>
      <span class="text-xs text-[#6c6c78]">Afficher ↓</span>
    </summary>

    <div class="mt-4 pt-4 border-t border-[#1e1e26] flex flex-col gap-5">
      <div class="bg-[#07070b] border border-[#1e1e26] rounded px-3.5 py-2.5 flex items-center justify-between gap-3 font-mono text-xs text-cyan-200">
        <code class="overflow-x-auto whitespace-nowrap">{LINUX_CMD}</code>
        <button type="button" class="bg-[#181822] border border-[#282834] hover:border-white text-white rounded px-2.5 py-1 text-xs cursor-pointer shrink-0" onclick={copyCmd}>
          {cmdCopied ? 'Copié !' : 'Copier'}
        </button>
      </div>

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
