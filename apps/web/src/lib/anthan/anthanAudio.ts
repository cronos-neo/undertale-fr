const ASSET_V = 'v=4.0.1';

const REAL_SFX: Record<string, string> = {
  sans: `/assets/audio/sfx/snd_txtsans.mp3?${ASSET_V}`,
  papyrus: `/assets/audio/sfx/snd_txtpap.mp3?${ASSET_V}`,
  tem: `/assets/audio/sfx/snd_tem.mp3?${ASSET_V}`,
  slash: `/assets/audio/sfx/snd_laz.mp3?${ASSET_V}`,
  heal: `/assets/audio/sfx/snd_heal_c.mp3?${ASSET_V}`,
  mtt: `/assets/audio/sfx/snd_mtt1.mp3?${ASSET_V}`,
  mettaton_ex: `/assets/audio/mus_mettaton_ex.ogg?${ASSET_V}`,
  wideputin: `/assets/audio/wide_putin.mp3?${ASSET_V}`,
  dog: `/assets/audio/sfx/snd_doghurt1.mp3?${ASSET_V}`,
  vaporized: `/assets/audio/sfx/snd_vaporized.mp3?${ASSET_V}`,
};

const audioCache: Record<string, HTMLAudioElement> = {};
let sharedCtx: AudioContext | null = null;
let activeMusic: HTMLAudioElement | null = null;
let activeTimer: number | null = null;

function getCtx(): AudioContext | null {
  const Cls = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Cls) return null;
  if (!sharedCtx) sharedCtx = new Cls();
  if (sharedCtx.state === 'suspended') sharedCtx.resume().catch(() => {});
  return sharedCtx;
}

export function stopAnthanMusic(): void {
  if (activeTimer) { clearTimeout(activeTimer); activeTimer = null; }
  if (activeMusic) {
    try { activeMusic.pause(); activeMusic.currentTime = 0; } catch {}
    activeMusic = null;
  }
}

export function playAnthanSfx(sfxKey: string | null, tierId: string): void {
  try {
    stopAnthanMusic();
    if (sfxKey && REAL_SFX[sfxKey]) {
      const a = (audioCache[sfxKey] ??= new Audio(REAL_SFX[sfxKey]));
      a.currentTime = 0;
      a.volume = sfxKey === 'mettaton_ex' || sfxKey === 'wideputin' ? 0.34 : 0.4;
      a.play().catch(() => {});
      if (sfxKey === 'mettaton_ex' || sfxKey === 'wideputin') {
        activeMusic = a;
        activeTimer = window.setTimeout(stopAnthanMusic, 16000);
      }
      return;
    }

    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tone = (type: OscillatorType, f1: number, f2: number, dur: number, vol: number, dt = 0) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, now + dt);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + dt + dur);
      g.gain.setValueAtTime(vol, now + dt);
      g.gain.exponentialRampToValueAtTime(0.001, now + dt + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(now + dt); o.stop(now + dt + dur + 0.02);
    };
    const seq = (type: OscillatorType, freqs: number[], step: number, dur: number, vol: number) =>
      freqs.forEach((f, i) => tone(type, f, 0, dur, vol, i * step));

    if (sfxKey === 'stonks' || sfxKey === 'banana') seq('triangle', [523, 659, 784, 1046], 0.05, 0.16, 0.055);
    else if (sfxKey === 'vineboom' || sfxKey === 'nuke_boom') tone('sine', 120, 28, 0.4, 0.18);
    else if (sfxKey === 'gaster') seq('square', [466, 494, 466, 392], 0.09, 0.08, 0.025);
    else if (sfxKey === 'glitch') seq('sawtooth', [310, 890, 210, 640], 0.04, 0.045, 0.035);
    else if (sfxKey === 'cat') { tone('triangle', 620, 980, 0.07, 0.065); tone('triangle', 980, 520, 0.13, 0.065, 0.07); }
    else tone('square', tierId === 'anomalie' ? 240 : 440, 0, 0.07, 0.022);
  } catch {}
}
