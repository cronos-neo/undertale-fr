import { ASSET_VER } from './assets.js';
interface TrackMeta {
  src: string;
  label: string;
  vol: number;
}
export const MUSIC_META: Record<string, TrackMeta> = {
  elevator: { src: `/assets/audio/local-forecast-elevator.mp3`, label: 'Ascenseur — Local Forecast', vol: 0.32 },
  acePursuit: { src: `/assets/audio/ace_pursuit.mp3`, label: 'Ace Attorney — Pursuit ~ Cornered', vol: 0.44 },
  danganHeatup: { src: `/assets/audio/danganronpa_heatup.mp3`, label: 'Danganronpa — Discussion HEAT UP!', vol: 0.44 },
  waterfall: { src: `/assets/audio/mus_waterfall.ogg`, label: 'Waterfall — Échos', vol: 0.42 },
  undynePre: { src: `/assets/audio/mus_prebattle1.ogg`, label: 'Undyne — Pont de Waterfall', vol: 0.44 },
  undyne: { src: `/assets/audio/mus_undyneboss.ogg`, label: 'Undyne — Spear of Justice', vol: 0.46 },
  mttTv: { src: `/assets/audio/mus_tv.ogg`, label: 'MTT-TV — Studio', vol: 0.42 },
  mttPre: { src: `/assets/audio/mus_mettaton_pretransform.ogg`, label: 'Mettaton — Prêt...', vol: 0.46 },
  ohYes: { src: `/assets/audio/mus_ohyes.ogg`, label: 'OH YES.', vol: 0.62 },
  mettatonEx: { src: `/assets/audio/mus_mettaton_ex.ogg`, label: 'Mettaton EX — Death by Glamour', vol: 0.45 },
  blookyHouse: { src: `/assets/audio/mus_napstahouse.ogg`, label: 'Napstablook — Pathetic House', vol: 0.42 },
  blookyGalaxy: { src: `/assets/audio/mus_napstachords.ogg`, label: 'Napstablook — Espace Infini', vol: 0.46 },
  blookyGhost: { src: `/assets/audio/mus_ghostbattle.ogg`, label: 'Napstablook — Ghost Fight', vol: 0.44 },
  judgement: { src: `/assets/audio/mus_birdnoise.ogg`, label: 'Last Corridor', vol: 0.44 },
  sansChill: { src: `/assets/audio/mus_sansdate.ogg`, label: 'Sans — Pause Café', vol: 0.44 },
  megalovania: { src: `/assets/audio/mus_zz_megalovania.ogg`, label: 'Sans — MEGALOVANIA', vol: 0.48 },
  widePutin: { src: `/assets/audio/wide_putin.mp3`, label: 'Couloir Infini — Wide Stride', vol: 0.44 },
  tension: { src: `/assets/audio/mus_tension.ogg`, label: 'CORE — Surcharge', vol: 0.45 },
  alarm: { src: `/assets/audio/mus_f_alarm.ogg`, label: 'Alerte Réacteur', vol: 0.42 },
  finale: { src: `/assets/audio/mus_f_finale_1_l.ogg`, label: 'Finale — Sauvetage', vol: 0.46 },
  gameover: { src: `/assets/audio/mus_gameover.ogg`, label: 'GAME OVER — Détermination', vol: 0.50 },
};
const SFX_PATHS: Record<string, string> = {
  papyrus: '/assets/audio/sfx/snd_txtpap.mp3',
  undyne: '/assets/audio/sfx/snd_txtund.mp3',
  sans: '/assets/audio/sfx/snd_txtsans.mp3',
  mtt: '/assets/audio/sfx/snd_mtt1.mp3',
  flowey: '/assets/audio/sfx/snd_floweytalk1.mp3',
  floweyEvil: '/assets/audio/sfx/snd_floweytalk2.mp3',
  floweyLaugh: '/assets/audio/sfx/snd_floweylaugh.mp3',
  narrator: '/assets/audio/sfx/snd_txt1.mp3',
  asgore: '/assets/audio/sfx/snd_txt2.mp3',
  select: '/assets/audio/sfx/snd_select.mp3',
  squeak: '/assets/audio/sfx/snd_squeak.mp3',
  arrow: '/assets/audio/sfx/snd_arrow.mp3',
  spear: '/assets/audio/sfx/snd_spearappear.mp3',
  hurt: '/assets/audio/sfx/snd_hurt1.mp3',
  laz: '/assets/audio/sfx/snd_laz.mp3',
  heal: '/assets/audio/sfx/snd_heal_c.mp3',
  save: '/assets/audio/sfx/snd_save.mp3',
  break1: '/assets/audio/sfx/snd_break1.mp3',
  break2: '/assets/audio/sfx/snd_break2.mp3',
  victory: '/assets/audio/sfx/snd_dumbvictory.mp3',
  bell: '/assets/audio/sfx/snd_bell.mp3',
  noise: '/assets/audio/sfx/snd_noise.mp3',
  applause: '/assets/audio/mus_mett_applause.ogg',
  cheer: '/assets/audio/mus_mett_cheer.ogg',
  amongus: '/assets/audio/sfx/snd_amongus.mp3',
  vineboom: '/assets/audio/sfx/snd_vineboom.mp3',
};
const SMASH_AUDIO_PATH = `/assets/audio/smash_intro.mp3?v=${ASSET_VER}`;
const DEXTER_AUDIO_PATH = `/assets/audio/dexter_meme.mp3?v=${ASSET_VER}`;
const musicEls: Record<string, HTMLAudioElement> = {};
const sfxBuffers: Record<string, AudioBuffer> = {};
const sfxPools: Record<string, HTMLAudioElement> = {};
let audioCtx: AudioContext | null = null;
let activeMusicKey = '';
let smashAudioEl: HTMLAudioElement | null = null;
let dexterAudioEl: HTMLAudioElement | null = null;
export let isMuted = false;
function ensureAudioCtx(): AudioContext | null {
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      try { audioCtx = new Ctx(); } catch { /* ignore */ }
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}
export function preloadSfxBuffers(): void {
  const ac = ensureAudioCtx();
  if (!ac) return;
  for (const [key, url] of Object.entries(SFX_PATHS)) {
    if (sfxBuffers[key]) continue;
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((buf) => (buf ? ac.decodeAudioData(buf) : null))
      .then((dec) => { if (dec) sfxBuffers[key] = dec; })
      .catch(() => {});
  }
}
export function playSfx(key: string, gainVal = 0.48): void {
  if (isMuted || !key) return;
  const ac = ensureAudioCtx();
  if (ac && sfxBuffers[key]) {
    try {
      const src = ac.createBufferSource();
      const gain = ac.createGain();
      src.buffer = sfxBuffers[key];
      gain.gain.value = gainVal;
      src.connect(gain);
      gain.connect(ac.destination);
      src.start(0);
      return;
    } catch { /* fallback */ }
  }
  const url = SFX_PATHS[key];
  if (!url) return;
  try {
    let a = sfxPools[key];
    if (!a) {
      a = new Audio(url);
      sfxPools[key] = a;
    }
    a.currentTime = 0;
    a.volume = Math.min(1, gainVal);
    a.play().catch(() => {});
  } catch { /* ignore */ }
}
export function stopDexterAudio(): void {
  if (dexterAudioEl) {
    dexterAudioEl.pause();
    dexterAudioEl.currentTime = 0;
  }
}
export function playDexterMeme(): void {
  stopDexterAudio();
  if (!dexterAudioEl) {
    dexterAudioEl = new Audio(DEXTER_AUDIO_PATH);
    dexterAudioEl.preload = 'auto';
  }
  dexterAudioEl.currentTime = 0;
  dexterAudioEl.volume = isMuted ? 0 : 0.68;
  dexterAudioEl.play().catch(() => {});
}
export function stopSmashAudio(): void {
  if (smashAudioEl) {
    smashAudioEl.pause();
    smashAudioEl.currentTime = 0;
  }
  stopDexterAudio();
}
export function playSmashFanfare(): void {
  stopSmashAudio();
  if (!smashAudioEl) {
    smashAudioEl = new Audio(SMASH_AUDIO_PATH);
    smashAudioEl.preload = 'auto';
  }
  smashAudioEl.currentTime = 0;
  smashAudioEl.volume = isMuted ? 0 : 0.65;
  smashAudioEl.play().catch(() => {});
}
export function playMusic(key: string, loop = true): void {
  const meta = MUSIC_META[key];
  if (!meta) return;
  const trackLabel = document.getElementById('celev-track-name');
  if (trackLabel) trackLabel.textContent = '♪ ' + meta.label;
  if (activeMusicKey === key) {
    const cur = musicEls[key];
    if (cur && cur.paused && !isMuted) cur.play().catch(() => {});
    return;
  }
  if (activeMusicKey && musicEls[activeMusicKey]) {
    const old = musicEls[activeMusicKey];
    old.pause();
    old.currentTime = 0;
  }
  let el = musicEls[key];
  if (!el) {
    el = new Audio(meta.src);
    el.preload = 'auto';
    musicEls[key] = el;
  }
  el.loop = loop;
  el.currentTime = 0;
  el.volume = isMuted ? 0 : meta.vol;
  activeMusicKey = key;
  if (!isMuted) el.play().catch(() => {});
}
export function stopMusic(): void {
  if (activeMusicKey && musicEls[activeMusicKey]) {
    musicEls[activeMusicKey].pause();
    musicEls[activeMusicKey].currentTime = 0;
  }
  activeMusicKey = '';
  const trackLabel = document.getElementById('celev-track-name');
  if (trackLabel) trackLabel.textContent = '♪ Silence';
}
export function toggleMute(): void {
  isMuted = !isMuted;
  const btn = document.getElementById('celev-mute-btn');
  if (btn) btn.classList.toggle('muted', isMuted);
  if (smashAudioEl) smashAudioEl.volume = isMuted ? 0 : 0.65;
  if (dexterAudioEl) dexterAudioEl.volume = isMuted ? 0 : 0.68;
  if (activeMusicKey && musicEls[activeMusicKey]) {
    const el = musicEls[activeMusicKey];
    el.volume = isMuted ? 0 : MUSIC_META[activeMusicKey].vol;
    if (!isMuted && el.paused) el.play().catch(() => {});
  }
}
