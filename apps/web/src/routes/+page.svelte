<script lang="ts">
  import InstallModal from '$lib/components/InstallModal.svelte';
  let installOpen = $state(false);
</script>

<svelte:head>
  <title>Undertale FR • Traductions Françaises Undertale Yellow &amp; Red and Yellow</title>
  <meta name="description" content="Portail communautaire officiel des patchs et traductions françaises pour Undertale Yellow et Undertale Red &amp; Yellow. Téléchargements vérifiés PC, Steam Deck et Linux." />
  <link rel="canonical" href="https://undertale-fr.cronos.build/" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Undertale FR" />
  <meta property="og:title" content="Undertale FR • Traductions Françaises Undertale Yellow &amp; Red and Yellow" />
  <meta property="og:image" content="https://undertale-fr.cronos.build/assets/images/banniere_UTY.webp" />
</svelte:head>

<main class="relative z-1 max-w-[1240px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-16 sm:pb-22 w-full">
  <section class="text-center max-w-[880px] mx-auto mb-8 flex flex-col items-center">
    <h1 class="text-[clamp(2.2rem,6vw,4.1rem)] text-white leading-[1.14] tracking-wide mb-5">
      L'Outremonde, entièrement en français.
    </h1>
    <p class="text-lg text-[#a0a0ab] leading-relaxed max-w-[720px] mb-8">
      Découvrez Undertale Yellow et Undertale Red &amp; Yellow traduits en français par la communauté sur PC et Steam Deck. Téléchargez les versions complètes autonomes ou appliquez les patchs sur vos jeux originaux.
    </p>
    <div class="flex items-center justify-center gap-4 flex-wrap">
      <a
        href="#games-selection"
        class="group inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded text-lg font-semibold text-black bg-white hover:bg-zinc-200 border border-white transition"
      >
        <span>Accéder aux jeux</span>
        <svg class="transition-transform group-hover:translate-y-0.5" viewBox="0 0 30 30" width="16" height="16" fill="currentColor">
          <path d="M5 12.9995V8.99951H9V12.9995H5Z"/><path d="M9 16.9995V12.9995H13V16.9995H9Z"/><path d="M13 20.9995V16.9995H17V20.9995H13Z"/><path d="M17 16.9995V12.9995H21V16.9995H17Z"/><path d="M21 12.9995V8.99951H25V12.9995H21Z"/>
        </svg>
      </a>
      <a
        href="/telechargement"
        class="group inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded text-lg font-medium text-white bg-[#14141a] hover:bg-[#1c1c24] border border-[#282834] hover:border-white transition"
      >
        <span>Centre de téléchargement</span>
        <svg class="transition-transform group-hover:translate-x-1" viewBox="0 0 30 30" width="16" height="16" fill="currentColor">
          <path d="M12.9995 25H8.99951V21H12.9995V25Z"/><path d="M16.9995 21H12.9995V17H16.9995V21Z"/><path d="M20.9995 17H16.9995V13H20.9995V17Z"/><path d="M16.9995 13H12.9995V9H16.9995V13Z"/><path d="M12.9995 9H8.99951V5H12.9995V9Z"/>
        </svg>
      </a>
    </div>
  </section>

  <div class="flex justify-center items-center gap-5.5 my-10 mb-16 flex-wrap max-w-[900px] mx-auto" aria-hidden="true">
    {#each [
      { src: '/assets/images/chara_clean.webp', alt: 'Chara', tilt: '-rotate-3' },
      { src: '/assets/images/clover.webp', alt: 'Clover', tilt: 'rotate-2' },
      { src: '/assets/images/flowey_sprite.webp', alt: 'Flowey', tilt: '-rotate-2' },
      { src: '/assets/images/Toriel_sprite.webp', alt: 'Toriel', tilt: 'rotate-3' },
      { src: '/assets/images/Papyrus_overworld.webp', alt: 'Papyrus', tilt: '-rotate-2' },
      { src: '/assets/images/uty_icon_crisp.webp', alt: 'Undertale Yellow', tilt: 'rotate-2' },
    ] as tile}
      <div class="w-20 h-20 bg-[#111116] border border-[#282834] rounded-[10px] flex items-center justify-center p-2.5 overflow-hidden transition duration-200 {tile.tilt} hover:rotate-0 hover:-translate-y-1.5 hover:bg-[#181822] hover:border-white hover:shadow-[0_10px_24px_rgba(0,0,0,0.6)]">
        <img src={tile.src} alt={tile.alt} width="46" height="46" class="max-w-full max-h-full object-contain pixel-art pointer-events-none select-none" loading="lazy">
      </div>
    {/each}
  </div>

  <section class="mb-18" id="games-selection">
    <div class="mistral-section-tab-bar">
      <div class="mistral-tab-badge"><span class="text-xs leading-none">■</span><span>AVENTURES &amp; FANGAMES DISPONIBLES</span></div>
      <div class="mistral-tab-line"></div>
    </div>
    <div class="mb-7">
      <h2 class="text-3xl sm:text-4xl text-white tracking-wide mb-1.5">Sélectionnez Votre Jeu</h2>
      <p class="text-lg text-[#a0a0ab]">Deux aventures majeures de la communauté en version française intégrale.</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-7">
      <article class="group bg-[#0d0d12] hover:bg-[#111118] border border-[#282834] hover:border-[#fbbf24] rounded-md overflow-hidden flex flex-col transition-colors">
        <a href="/undertale-yellow" class="block w-full h-[190px] sm:h-[220px] bg-[#08080c] border-b border-[#282834] overflow-hidden">
          <img src="/assets/images/banniere_UTY.webp" alt="Bannière Undertale Yellow" width="1280" height="720" class="w-full h-full object-cover pixel-art" loading="lazy">
        </a>
        <div class="p-6 sm:p-7 flex flex-col flex-1 gap-4">
          <h3 class="text-2xl sm:text-3xl text-white tracking-wide"><a href="/undertale-yellow">Undertale <span class="text-[#fbbf24]">Yellow</span></a></h3>
          <p class="text-sm text-[#6c6c78] -mt-2">Développé par <strong class="text-[#a0a0ab]">Team UTY</strong> • Traduction française intégrale</p>
          <p class="text-base text-[#a0a0ab] leading-relaxed flex-1">
            Incarnez Clover, la sixième âme humaine tombée dans l'Outremonde bien avant Frisk. Une préquelle complète comprenant 135 compositions originales, des zones inédites et trois embranchements narratifs stricts.
          </p>
          <div class="flex items-center justify-between gap-4 pt-3.5 border-t border-[#1e1e26]">
            <a href="/undertale-yellow" class="text-white group-hover:text-[#fbbf24] font-semibold group-hover:translate-x-1 transition">Découvrir et Télécharger</a>
            <span class="text-sm text-[#6c6c78]">PC • Steam Deck</span>
          </div>
        </div>
      </article>

      <article class="group bg-[#0d0d12] hover:bg-[#111118] border border-[#282834] hover:border-[#f43f5e] rounded-md overflow-hidden flex flex-col transition-colors">
        <a href="/undertale-red-yellow" class="block w-full h-[190px] sm:h-[220px] bg-[#08080c] border-b border-[#282834] overflow-hidden">
          <img src="/assets/images/banniere_RY.webp" alt="Bannière Undertale Red &amp; Yellow" width="1280" height="518" class="w-full h-full object-cover pixel-art" loading="lazy">
        </a>
        <div class="p-6 sm:p-7 flex flex-col flex-1 gap-4">
          <h3 class="text-2xl sm:text-3xl text-white tracking-wide"><a href="/undertale-red-yellow">Undertale <span class="text-[#f43f5e]">Red &amp; Yellow</span></a></h3>
          <p class="text-sm text-[#6c6c78] -mt-2">Développé par <strong class="text-[#a0a0ab]">Shinix</strong> • Traduction française par <span class="anthan-glitch-target">Anthan</span></p>
          <p class="text-base text-[#a0a0ab] leading-relaxed flex-1">
            Retrouvez Clover et Chara dans le Sous-Sol originel de Toby Fox. Une aventure en duo enrichie d'un système de combat coopératif et de dialogues croisés inédits en version française.
          </p>
          <div class="flex items-center justify-between gap-4 pt-3.5 border-t border-[#1e1e26]">
            <a href="/undertale-red-yellow" class="text-white group-hover:text-[#f43f5e] font-semibold group-hover:translate-x-1 transition">Découvrir et Télécharger</a>
            <span class="text-sm text-[#6c6c78]">PC • Steam Deck</span>
          </div>
        </div>
      </article>
    </div>
  </section>

  <section class="mb-16" id="patcher-section">
    <div class="mistral-section-tab-bar">
      <div class="mistral-tab-badge tab-badge-cyan"><span class="text-xs leading-none">■</span><span>OUTIL D'INSTALLATION UNIVERSEL</span></div>
      <div class="mistral-tab-line tab-line-cyan"></div>
    </div>

    <div class="mb-7 max-w-[820px]">
      <h2 class="text-3xl text-white tracking-wide mb-2">Patcheur Automatique Multi-Plateforme</h2>
      <p class="text-lg text-[#a0a0ab] leading-relaxed">
        Vous possédez déjà Undertale sur Steam ou sans DRM ? Notre utilitaire applique la traduction française directement sur vos fichiers originaux sans jamais modifier vos sauvegardes existantes.
      </p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-7 mb-6">
      <div class="bg-[#101015] hover:bg-[#14141c] border border-[#282834] hover:border-white rounded-lg p-6 sm:p-7 flex flex-col transition-colors">
        <div class="flex items-center gap-4 mb-4">
          <div class="w-12 h-12 bg-[#09090d] border border-[#282834] rounded-lg flex items-center justify-center text-white shrink-0">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
              <path d="M9 8.5V6a3 3 0 0 1 6 0v2.5c2 1.7 3.2 4.3 3.2 7.2 0 1.3-.3 2.3-.9 2.8H6.7c-.6-.5-.9-1.5-.9-2.8 0-2.9 1.2-5.5 3.2-7.2z"/>
              <path d="M9.3 18.5c0-2.7 1.2-5 2.7-5s2.7 2.3 2.7 5"/><circle cx="10.6" cy="6.2" r="0.65" fill="currentColor" stroke="none"/><circle cx="13.4" cy="6.2" r="0.65" fill="currentColor" stroke="none"/>
            </svg>
          </div>
          <div class="flex flex-col gap-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-[#a0a0ab] border border-white/10">STEAM DECK VÉRIFIÉ</span>
              <span class="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-[#a0a0ab] border border-white/10">INSTALLATION FACILE</span>
            </div>
            <h3 class="text-xl sm:text-2xl font-semibold text-white">Binaire Linux &amp; Steam Deck</h3>
          </div>
        </div>
        <p class="text-base text-[#a0a0ab] leading-relaxed mb-5">Format autonome sans dépendance externe. Compatible nativement avec SteamOS, Ubuntu, Arch, Fedora et Wayland.</p>
        <div class="flex flex-col gap-2 mb-6 px-4 py-3.5 bg-black/35 border border-[#1e1e26] rounded">
          <div class="text-sm text-[#cfcfe0] flex items-center gap-2.5"><svg class="w-4 h-4 text-emerald-500 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 8.5 6.5 12 13 4.5"/></svg> Détection automatique du dossier Steam &amp; Proton</div>
          <div class="text-sm text-[#cfcfe0] flex items-center gap-2.5"><svg class="w-4 h-4 text-emerald-500 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 8.5 6.5 12 13 4.5"/></svg> Sauvegardes .config/UNDERTALE intactes à 100%</div>
          <div class="text-sm text-[#cfcfe0] flex items-center gap-2.5"><svg class="w-4 h-4 text-emerald-500 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 8.5 6.5 12 13 4.5"/></svg> Package Linux &amp; exécutable natif sans root</div>
        </div>
        <div class="mt-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <a href="/downloads/Undertale-Trilogy-Patcher.AppImage" download class="inline-flex items-center justify-center px-4.5 py-2.5 rounded-md font-semibold bg-white text-black hover:bg-zinc-200 transition">
            <span>Télécharger (.AppImage)</span>
          </a>
          <span class="text-sm text-[#6c6c78]">AppImage Linux • 2,3 Mo</span>
        </div>
      </div>

      <div class="bg-[#101015] hover:bg-[#14141c] border border-[#282834] hover:border-white rounded-lg p-6 sm:p-7 flex flex-col transition-colors">
        <div class="flex items-center gap-4 mb-4">
          <div class="w-12 h-12 bg-[#09090d] border border-[#282834] rounded-lg flex items-center justify-center text-white shrink-0">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.951-1.801"/>
            </svg>
          </div>
          <div class="flex flex-col gap-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-[#a0a0ab] border border-white/10">WINDOWS 10 &amp; 11</span>
              <span class="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-[#a0a0ab] border border-white/10">64-BIT</span>
            </div>
            <h3 class="text-xl sm:text-2xl font-semibold text-white">Exécutable Windows</h3>
          </div>
        </div>
        <p class="text-base text-[#a0a0ab] leading-relaxed mb-5">Application portable autonome. Analyse instantanément votre installation Steam ou sans DRM et applique le patch en un clic sécurisé.</p>
        <div class="flex flex-col gap-2 mb-6 px-4 py-3.5 bg-black/35 border border-[#1e1e26] rounded">
          <div class="text-sm text-[#cfcfe0] flex items-center gap-2.5"><svg class="w-4 h-4 text-emerald-500 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 8.5 6.5 12 13 4.5"/></svg> Détection automatique des installations Steam &amp; DRM-free</div>
          <div class="text-sm text-[#cfcfe0] flex items-center gap-2.5"><svg class="w-4 h-4 text-emerald-500 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 8.5 6.5 12 13 4.5"/></svg> Sauvegardes AppData/UNDERTALE isolées et protégées</div>
          <div class="text-sm text-[#cfcfe0] flex items-center gap-2.5"><svg class="w-4 h-4 text-emerald-500 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 8.5 6.5 12 13 4.5"/></svg> Restauration en version originale en 1 clic</div>
        </div>
        <div class="mt-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <a href="/downloads/Undertale-Trilogy-Patcher.exe" download class="inline-flex items-center justify-center px-4.5 py-2.5 rounded-md font-semibold bg-white text-black hover:bg-zinc-200 transition">
            <span>Télécharger pour Windows</span>
          </a>
          <span class="text-sm text-[#6c6c78]">Exécutable Portable • 2,6 Mo</span>
        </div>
      </div>
    </div>

    <div class="bg-[#0d0d12] border border-[#282834] rounded-lg px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
      <span class="text-sm sm:text-base text-[#a0a0ab]">Application différentielle xdelta3 • Vos fichiers de progression (.ini / saves) ne sont jamais altérés.</span>
      <button type="button" class="text-sm sm:text-base font-semibold text-white hover:text-[#fbbf24] underline underline-offset-4 cursor-pointer" onclick={() => (installOpen = true)}>
        Consulter le Guide d'installation pas-à-pas →
      </button>
    </div>
  </section>
</main>

<InstallModal open={installOpen} onClose={() => (installOpen = false)} />
