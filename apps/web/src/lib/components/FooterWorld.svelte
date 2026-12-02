<script lang="ts">
  import { onMount } from 'svelte';
  import PixelHeartSvg from './PixelHeartSvg.svelte';

  let starsCanvas: HTMLCanvasElement;
  let tobyEl: HTMLElement;

  let speechText = $state('');
  let speechVisible = $state(false);
  let speechTimer: ReturnType<typeof setTimeout> | null = null;
  let audioCtx: AudioContext | null = null;

  let sansAwake = $state(false);
  let sansIndex = 0;
  let tobyBarking = $state(false);
  let tobyRampage = $state(false);
  let tobySpin = $state(false);
  let tobyClicks = 0;
  let floweyIndex = 0;
  let echoIndex = 0;

  function play8BitTone(freq: number, type: OscillatorType = 'square', duration = 0.08, vol = 0.05, delay = 0) {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const start = audioCtx.currentTime + delay;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {}
  }

  function showBubble(msg: string, duration = 3500) {
    speechText = msg;
    speechVisible = true;
    if (speechTimer) clearTimeout(speechTimer);
    speechTimer = setTimeout(() => { speechVisible = false; }, duration);
  }

  function clickSans() {
    sansAwake = true;
    const gasterFlash = document.createElement('div');
    gasterFlash.className = 'fixed inset-0 bg-black z-[999999] pointer-events-none transition-opacity duration-200';
    document.body.appendChild(gasterFlash);
    setTimeout(() => (gasterFlash.style.opacity = '0'), 110);
    setTimeout(() => gasterFlash.remove(), 260);
    [293.66, 293.66, 587.33, 440.0].forEach((freq, i) => play8BitTone(freq, 'square', 0.14, 0.14, i * 0.1));
    const quotes = [
      '* tu veux passer un mauvais moment ?',
      "* c'est une belle journée dehors...",
      '* ... les fleurs éclosent... les bugs compilent.',
      '* tu penses vraiment que dormir fait partie du travail ?',
      "* eh bien... j'apprécie au moins ta persévérance."
    ];
    showBubble(quotes[sansIndex++ % quotes.length], 4200);
    setTimeout(() => (sansAwake = false), 3000);
  }

  function clickToby() {
    tobyClicks++;
    tobyBarking = true;
    setTimeout(() => (tobyBarking = false), 450);
    play8BitTone(520, 'square', 0.06, 0.08);
    play8BitTone(680, 'square', 0.08, 0.08, 0.06);

    if (tobyClicks < 3) {
      const replies = [
        'Ouah ! (Le chien ennuyeux absorbe votre clic avec insolence.)',
        'Ouah ! (Votre inventaire est soudainement plein de résidus de chien.)'
      ];
      showBubble(replies[(tobyClicks - 1) % replies.length], 3200);
    } else {
      tobyRampage = true;
      tobyClicks = 0;
      [293.66, 369.99, 440, 493.88, 440, 369.99, 293.66].forEach((f, idx) => play8BitTone(f, 'square', 0.11, 0.09, idx * 0.13));
      showBubble("Ouah ! (Le chien ennuyeux s'enfuit avec votre session !)", 4200);
      const timer = setInterval(() => {
        if (!tobyEl) return;
        const r = tobyEl.getBoundingClientRect();
        const dot = document.createElement('span');
        dot.className = 'toby-dog-residue-particle pixel-residue-dot';
        dot.style.left = `${r.left + 14}px`;
        dot.style.top = `${r.top + 6}px`;
        document.body.appendChild(dot);
        setTimeout(() => dot.remove(), 1200);
      }, 180);
      setTimeout(() => {
        clearInterval(timer);
        tobyRampage = false;
        tobySpin = true;
        setTimeout(() => (tobySpin = false), 800);
      }, 2400);
    }
  }

  function clickFlowey() {
    const quotes = [
      'Coucou ! Je suis FLOWEY. FLOWEY la fleur !',
      "Dans ce monde... C'EST TRADUIRE OU ÊTRE TRADUIT !",
      "Tu croyais vraiment pouvoir m'ignorer ? Hi hi hi...",
      "Ne sois pas bête. Tu sais très bien ce qui t'attend."
    ];
    play8BitTone(620, 'sawtooth', 0.15, 0.1);
    showBubble(quotes[floweyIndex++ % quotes.length], 3400);
  }

  function clickEcho() {
    const quotes = [
      "(Une fleur écho répète les paroles de quelqu'un d'autre...)",
      '« N\'abandonne jamais. Reste déterminé ! »',
      '(Une douce berceuse souterraine résonne dans la cascade...)',
      "« J'aimerais tellement voir les vraies étoiles un jour... »"
    ];
    play8BitTone(440, 'sine', 0.35, 0.14);
    play8BitTone(554.37, 'sine', 0.45, 0.11, 0.08);
    showBubble(quotes[echoIndex++ % quotes.length], 3400);
  }

  onMount(() => {
    const ctx = starsCanvas?.getContext('2d');
    if (!ctx) return;
    let width = 0;
    let height = 0;
    let rafId: number | null = null;
    const stars = Array.from({ length: 45 }, () => ({
      x: 0, y: 0,
      size: Math.random() < 0.25 ? 3 : Math.random() < 0.6 ? 2 : 1,
      speed: 0.15 + Math.random() * 0.35,
      opacity: 0.2 + Math.random() * 0.7,
      pulseSpeed: 0.01 + Math.random() * 0.02,
      pulseDir: Math.random() < 0.5 ? 1 : -1
    }));

    const resize = () => {
      const parent = starsCanvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      starsCanvas.width = width;
      starsCanvas.height = height;
      if (stars[0].x === 0) {
        stars.forEach((s) => { s.x = Math.random() * width; s.y = Math.random() * height; });
      }
    };

    const render = () => {
      if (document.hidden) { rafId = null; return; }
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        s.y += s.speed;
        if (s.y > height - 36) { s.y = 0; s.x = Math.random() * width; }
        s.opacity += s.pulseSpeed * s.pulseDir;
        if (s.opacity >= 0.9) { s.opacity = 0.9; s.pulseDir = -1; }
        else if (s.opacity <= 0.2) { s.opacity = 0.2; s.pulseDir = 1; }
        ctx.fillStyle = `rgba(255, 255, 255, ${s.opacity})`;
        ctx.fillRect(Math.floor(s.x), Math.floor(s.y), s.size, s.size);
      }
      rafId = requestAnimationFrame(render);
    };

    const onVis = () => { if (!document.hidden && rafId === null) rafId = requestAnimationFrame(render); };
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVis);
    resize();
    rafId = requestAnimationFrame(render);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  });
</script>

<footer class="mt-auto relative overflow-hidden border-t border-[#1e2238] pt-14 bg-[radial-gradient(ellipse_at_50%_10%,#0d1226_0%,#060810_60%,#020306_100%)]">
  <canvas bind:this={starsCanvas} id="footer-stars-canvas" class="absolute inset-0 w-full h-full pointer-events-none z-1 pixel-art" aria-hidden="true"></canvas>

  <div class="max-w-[1200px] mx-auto px-6 pb-9 relative z-2">
    <div class="flex justify-center mb-10">
      <a href="/" class="inline-flex p-2.5 rounded-lg transition-transform hover:-translate-y-0.5 hover:scale-105" aria-label="Undertale FR - Retour à l'accueil">
        <PixelHeartSvg size={32} className="pixel-art" />
      </a>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 mb-11">
      <div>
        <h4 class="text-xs font-bold text-white uppercase tracking-widest mb-4">Projets</h4>
        <ul class="flex flex-col gap-2.5 text-sm text-[#9ca3af]">
          <li><a href="/undertale-yellow" class="hover:text-white inline-block transition">Undertale Yellow</a></li>
          <li><a href="/undertale-red-yellow" class="hover:text-white inline-block transition">Undertale Red &amp; Yellow</a></li>
          <li><a href="/telechargement" class="hover:text-white inline-block transition">Archives Complètes</a></li>
        </ul>
      </div>
      <div>
        <h4 class="text-xs font-bold text-white uppercase tracking-widest mb-4">Téléchargements</h4>
        <ul class="flex flex-col gap-2.5 text-sm text-[#9ca3af]">
          <li><a href="/telechargement#windows" class="hover:text-white inline-block transition">Édition Windows</a></li>
          <li><a href="/telechargement#linux" class="hover:text-white inline-block transition">Édition Linux &amp; Deck</a></li>
          <li><a href="/telechargement#patcheur" class="hover:text-white inline-block transition">Patcheur Universel</a></li>
          <li><a href="/telechargement#registre" class="hover:text-white inline-block transition">Sommes SHA-256</a></li>
        </ul>
      </div>
      <div>
        <h4 class="text-xs font-bold text-white uppercase tracking-widest mb-4">Documentation</h4>
        <ul class="flex flex-col gap-2.5 text-sm text-[#9ca3af]">
          <li><a href="/faq" class="hover:text-white inline-block transition">Foire Aux Questions</a></li>
          <li><a href="/undertale-yellow#install-guide" class="hover:text-white inline-block transition">Guide d'installation</a></li>
          <li><a href="/faq#depannage" class="hover:text-white inline-block transition">Dépannage &amp; Erreurs</a></li>
        </ul>
      </div>
      <div>
        <h4 class="text-xs font-bold text-white uppercase tracking-widest mb-4">Communauté</h4>
        <ul class="flex flex-col gap-2.5 text-sm text-[#9ca3af]">
          <li><a href="/credits" class="hover:text-white inline-block transition">L'Équipe &amp; Crédits</a></li>
          <li><a href="https://discord.gg/gtVB9WVuWA" target="_blank" rel="noopener noreferrer" class="hover:text-white inline-block transition">Serveur Discord <span class="text-[#fbbf24] text-xs ml-1">↗</span></a></li>
          <li><a href="https://undertale.com" target="_blank" rel="noopener noreferrer" class="hover:text-white inline-block transition">Toby Fox (Officiel) <span class="text-[#fbbf24] text-xs ml-1">↗</span></a></li>
          <li><a href="https://gamejolt.com/games/UndertaleYellow/438225" target="_blank" rel="noopener noreferrer" class="hover:text-white inline-block transition">Team UTY <span class="text-[#fbbf24] text-xs ml-1">↗</span></a></li>
        </ul>
      </div>
      <div>
        <h4 class="text-xs font-bold text-white uppercase tracking-widest mb-4">Légal &amp; Projet</h4>
        <ul class="flex flex-col gap-2.5 text-sm text-[#9ca3af]">
          <li><a href="/faq#legal" class="hover:text-white inline-block transition">Droits d'Auteur</a></li>
          <li><a href="/faq#sauvegardes" class="hover:text-white inline-block transition">Gestion des Saves</a></li>
          <li><a href="/credits#outils" class="hover:text-white inline-block transition">Code &amp; Outillage</a></li>
          <li><a href="/studio/" class="hover:text-white inline-block transition">Studio de Traduction</a></li>
        </ul>
      </div>
    </div>

    <div class="pt-6 border-t border-white/10 flex justify-center text-center text-sm text-[#9ca3af]">
      <span>Undertale FR © 2026 • Traductions communautaires indépendantes sans but lucratif.</span>
    </div>
  </div>

  <div class="relative w-full h-24 overflow-x-clip overflow-y-visible z-3 select-none" aria-hidden="true">
    <div
      class="absolute bottom-16 left-1/2 -translate-x-1/2 bg-black border-2 border-white rounded px-3.5 py-1.5 text-sm text-[#fbbf24] whitespace-nowrap pointer-events-none z-10 shadow-xl transition-all duration-200 {speechVisible ? 'opacity-100 -translate-y-1' : 'opacity-0'}"
    >
      {speechText}
    </div>
    <div class="stage-flowey-breeze absolute bottom-5 left-[4%] sm:left-[10%] w-12 h-12 z-2 cursor-pointer hover:scale-110 transition-transform" role="button" tabindex="0" onclick={clickFlowey} onkeydown={(e) => e.key === 'Enter' && clickFlowey()}>
      <img src="/assets/images/flowey_planted.webp" alt="Flowey la Fleur" width="48" height="48" class="w-full h-full object-contain pixel-art">
    </div>
    <div
      bind:this={tobyEl}
      class="stage-toby-walker absolute bottom-[30px] left-[22%] w-10 h-[38px] z-4 cursor-pointer pixel-art"
      class:toby-barking={tobyBarking}
      class:toby-sprint-rampage={tobyRampage}
      class:toby-spin={tobySpin}
      role="button"
      tabindex="0"
      onclick={clickToby}
      onkeydown={(e) => e.key === 'Enter' && clickToby()}
    >
      <img src="/assets/images/toby_walk.webp" alt="Toby Dog" width="40" height="38" class="w-full h-full object-contain pixel-art">
    </div>
    <div class="stage-flower-breeze absolute bottom-6 right-[4%] sm:right-[20%] w-9 h-11 z-2 cursor-pointer hover:scale-110 transition-transform" style="animation-delay: 2s;" role="button" tabindex="0" onclick={clickEcho} onkeydown={(e) => e.key === 'Enter' && clickEcho()}>
      <img src="/assets/images/echo_flower.webp" alt="Fleur Écho" width="36" height="44" class="w-full h-full object-contain pixel-art">
    </div>
    <div class="stage-sans-sleeper absolute bottom-5 right-[6%] w-11 h-14 z-2 cursor-pointer hover:scale-105 transition-transform" class:sans-wide-awake={sansAwake} role="button" tabindex="0" onclick={clickSans} onkeydown={(e) => e.key === 'Enter' && clickSans()}>
      {#if !sansAwake}
        <div class="stage-sans-snore absolute -top-4 left-1/2 text-xs text-white tracking-wide whitespace-nowrap pointer-events-none">z z z...</div>
      {:else}
        <div class="sans-bad-time-eye"></div>
      {/if}
      <img src="/assets/images/sans_sleep.webp" alt="Sans dort paisiblement" width="25" height="32" class="w-full h-full object-contain pixel-art">
    </div>
    <div class="stage-pixel-soil"></div>
  </div>
</footer>
