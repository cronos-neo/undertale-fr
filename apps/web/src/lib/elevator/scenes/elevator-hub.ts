import { drawCentered, drawSilhouette, drawSprite, imgReady } from '../assets.js';
import { playMusic, playSfx, playSmashFanfare, stopMusic, stopSmashAudio } from '../audio.js';
import { CW, CH, FONT_SANS } from '../text.js';
import {
  addShake,
  clearTyping,
  rt,
  say,
  setActMeter,
  setCam,
  setCinemaMode,
  setNextBtnLabel,
  setPortrait,
  showChoices,
  snapCam,
  spawnDoorSteam,
  updateCmdButtons,
} from '../runtime.js';
import { clearCombatStates } from '../battle.js';
import type { ElevatorEvent } from '../types.js';

export function drawElevatorDoors(ctx: CanvasRenderingContext2D, p: number, now: number, dt: number): void {
  if (p <= 0.005) return;
  const halfW = Math.round((CW / 2) * p);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, halfW, CH);
  ctx.fillRect(CW - halfW, 0, halfW, CH);

  const doorTex = imgReady('elevatorDoor');
  if (doorTex && halfW > 20) {
    ctx.globalAlpha = 0.24;
    for (let x = 0; x < halfW; x += 24) {
      ctx.drawImage(doorTex, x, 10, 24, CH - 20);
      ctx.drawImage(doorTex, CW - halfW + x, 10, 24, CH - 20);
    }
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = '#090d16';
  ctx.fillRect(Math.max(0, halfW - 4), 0, 4, CH);
  ctx.fillRect(CW - halfW, 0, 4, CH);
  const boltOffset = Math.max(0, 1 - p) * 18;
  ctx.fillStyle = 'rgba(250, 204, 21, 0.9)';
  ctx.save();
  ctx.beginPath();
  ctx.rect(Math.max(0, halfW - 6), 0, 12, CH);
  ctx.clip();
  for (let x = -40; x < CW + 40; x += 26) {
    const s = x + ((now * 0.05) % 26);
    ctx.beginPath();
    ctx.moveTo(s, 0); ctx.lineTo(s + 14, 0); ctx.lineTo(s + 4, 18); ctx.lineTo(s - 10, 18);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(Math.max(0, halfW - 10 - boltOffset), 82, 10, 18);
  ctx.fillRect(Math.max(0, halfW - 10 - boltOffset), 140, 10, 18);
  ctx.fillRect(CW - halfW + boltOffset, 82, 10, 18);
  ctx.fillRect(CW - halfW + boltOffset, 140, 10, 18);
  if (rt.doorSteam.length) {
    for (const s of rt.doorSteam) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 1.4;
      if (s.life > 0) {
        ctx.fillStyle = `rgba(226, 232, 240, ${s.life * 0.45})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    rt.doorSteam = rt.doorSteam.filter((s) => s.life > 0);
  }
  ctx.restore();
}

export function playSmashIntro(eventSpec: ElevatorEvent, customName: string | null, onDone: () => void): void {
  const token = rt.runToken;
  rt.uiMode = 'smash';
  clearTyping();
  rt.menuItems = [];
  rt.canvasClickHandler = null;
  rt.activeBubble = null;
  rt.kineticPops = [];
  rt.doorProgress = 0;
  rt.doorTarget = 0;
  setCinemaMode(true);
  spawnDoorSteam();
  updateCmdButtons(null);
  setActMeter(false);
  setPortrait(null, false);
  stopMusic();
  playSmashFanfare();

  const title = (customName || eventSpec.smashTitle).toUpperCase();
  const tagline = eventSpec.smashTag;
  const accent = eventSpec.smashColor || '#ef4444';
  const spriteKey = eventSpec.smashSprite || 'friskD0';
  const body = document.getElementById('celev-box-body');
  if (body) body.innerHTML = `<p class="celev-dialogue-text">* ${title} — ${tagline}\u00A0!</p>`;

  const sparks = Array.from({ length: 34 }, () => ({
    x: Math.random() * CW, y: Math.random() * CH,
    vx: -140 - Math.random() * 190, vy: (Math.random() - 0.5) * 40,
    s: 2 + Math.floor(Math.random() * 3),
  }));
  const shards = Array.from({ length: 14 }, (_, i) => ({
    ang: (i / 14) * Math.PI * 2, dist: 12, spd: 90 + Math.random() * 120, sz: 3 + Math.random() * 4,
  }));

  addShake(7);
  snapCam(160, 120, 1.35, -0.04, 1);
  setCam(160, 120, 1, 0, 1, 3.2);
  const startedAt = performance.now();
  let finished = false;
  const finishNow = () => {
    if (finished || token !== rt.runToken) return;
    finished = true;
    stopSmashAudio();
    rt.smashOverlay = null;
    setCinemaMode(false);
    onDone();
  };

  const overlay = (c: CanvasRenderingContext2D, now: number, dt: number) => {
    const t = (now - startedAt) / 1000;
    c.save();
    c.fillStyle = '#05050a';
    c.fillRect(0, 0, CW, CH);
    c.save();
    c.translate(CW / 2, CH / 2);
    c.rotate(t * 0.48);
    for (let r = 0; r < 14; r++) {
      c.rotate((Math.PI * 2) / 14);
      c.fillStyle = r % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(250,204,21,0.03)';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-14, -230); c.lineTo(14, -230); c.closePath(); c.fill();
    }
    c.restore();

    if (t < 1.45) {
      if (t < 0.2) { c.fillStyle = `rgba(255,255,255,${1 - t / 0.2})`; c.fillRect(0, 0, CW, CH); }
      const pulse = 1 + Math.sin(t * 12) * 0.14;
      c.save(); c.translate(CW / 2, CH / 2); c.rotate(t * 4.2); c.scale(pulse, pulse);
      c.fillStyle = '#facc15'; c.beginPath(); c.arc(0, 0, 44, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#05050a'; c.fillRect(-48, -10, 96, 11); c.fillRect(-16, -48, 11, 96);
      c.restore();
      if (t > 0.9) {
        const p = (t - 0.9) / 0.55;
        for (const sh of shards) {
          const r = sh.dist + p * sh.spd * 1.15;
          c.fillStyle = '#fde047';
          c.fillRect(Math.round(CW / 2 + Math.cos(sh.ang) * r), Math.round(CH / 2 + Math.sin(sh.ang) * r), sh.sz, sh.sz);
        }
      }
    }
    if (t >= 1.45 && t < 8.15) {
      const brushP = Math.min(1, (t - 1.45) / 0.42);
      c.save(); c.translate(CW / 2, CH / 2); c.rotate(-0.15);
      c.fillStyle = accent; c.fillRect(-270 * brushP, -68, 540 * brushP, 136);
      c.fillStyle = '#07070d'; c.fillRect(-270 * brushP, -52, 540 * brushP, 104);
      c.fillStyle = '#facc15'; c.fillRect(-270 * brushP, -56, 540 * brushP, 4); c.fillRect(-270 * brushP, 52, 540 * brushP, 4);
      c.restore();
      for (const sp of sparks) {
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        if (sp.x < -12) sp.x = CW + 12;
        c.fillStyle = '#fde047'; c.fillRect(Math.round(sp.x), Math.round(sp.y), sp.s * 2.5, 2);
      }
      if (t < 3.0) {
        const sP = (t - 1.45) / 1.55;
        drawSilhouette(c, spriteKey, 238, 116, 2.05 - sP * 0.35);
      }
    }
    if (t >= 3.0 && t < 3.75) {
      const rp = (t - 3.0) / 0.75;
      c.strokeStyle = `rgba(255,255,255,${1 - rp})`; c.lineWidth = 4;
      c.beginPath(); c.arc(238, 116, 16 + rp * 180, 0, Math.PI * 2); c.stroke();
    }
    if (t >= 3.0 && t < 3.22) { c.fillStyle = `rgba(255,255,255,${1 - (t - 3.0) / 0.22})`; c.fillRect(0, 0, CW, CH); }
    if (t >= 3.0 && t < 8.15) {
      const slideIn = Math.min(1, (t - 3.0) / 0.32);
      const zoomBreath = 1.55 + Math.min(0.16, (t - 3.0) * 0.03) + Math.sin(t * 7) * 0.04;
      drawCentered(c, spriteKey, 308 - slideIn * 68, 114 + Math.sin(t * 8) * 3, zoomBreath);
      const tx = -90 + slideIn * 108;
      c.save(); c.translate(tx, 98); c.rotate(-0.08); c.textAlign = 'left';
      c.font = `italic bold 19px ${FONT_SANS}`;
      c.fillStyle = '#000000'; c.fillText(title, 3, 3);
      c.fillStyle = '#ffffff'; c.fillText(title, 0, 0);
      c.fillStyle = '#facc15'; c.fillRect(0, 10, 168, 20);
      c.fillStyle = '#000000'; c.font = `bold 10px ${FONT_SANS}`; c.fillText(tagline, 6, 24);
      c.fillStyle = '#e2e8f0'; c.font = `bold 8px ${FONT_SANS}`; c.fillText('ARRIVÉE IMMINENTE !', 2, 42);
      c.restore();
      c.fillStyle = 'rgba(0,0,0,0.82)'; c.fillRect(0, CH - 24, CW, 16);
      c.fillStyle = accent; c.fillRect(0, CH - 25, CW, 1);
      const tickerTxt = `★ DESTINATION : ${title} — ${tagline} ★ ASCENSEUR HOTLAND ★ `;
      const scrollX = (t * 68) % 340;
      c.fillStyle = '#fde047'; c.font = `bold 8px ${FONT_SANS}`; c.textAlign = 'left';
      c.fillText(tickerTxt + tickerTxt, Math.round(CW - scrollX), CH - 13);
    }
    if (t >= 8.15) {
      const fade = Math.min(1, (t - 8.15) / 1.05);
      c.fillStyle = `rgba(0,0,0,${fade})`; c.fillRect(0, 0, CW, CH);
    }
    c.restore();
    if (t >= 9.25) finishNow();
  };
  overlay.skip = () => { if (performance.now() - startedAt > 750) finishNow(); };
  rt.smashOverlay = overlay;
}

export function enterElevatorRideThenRoll(onRollNext: () => void): void {
  rt.runToken += 1;
  const token = rt.runToken;
  const visit = rt.elevatorVisitCount;
  rt.elevatorVisitCount += 1;
  stopSmashAudio();
  clearCombatStates();
  rt.smashOverlay = null;
  rt.activeBubble = null;
  rt.activeSlash = null;
  rt.kineticPops = [];
  setCinemaMode(false);
  rt.canvasClickHandler = null;
  setActMeter(false);
  setNextBtnLabel("Passer l'attente");
  playMusic('elevator', true);
  snapCam(160, 146, 1.72, 0, 1);
  const rideStartedAt = performance.now();
  let floweyScale = 0.92;
  let floweyPose: 'nice' | 'side' | 'evil' | 'wink' = 'nice';
  let alarmLights = false;
  let glitchFlicker = false;

  rt.sceneRenderer = (c, now) => {
    const elapsed = (now - rideStartedAt) / 1000;
    c.fillStyle = '#0f0814';
    c.fillRect(-80, -60, CW + 160, CH + 120);
    const cableScroll = (now * (alarmLights ? 0.24 : 0.12)) % 32;
    c.fillStyle = '#291528';
    for (let y = -60 + cableScroll; y < CH + 60; y += 32) c.fillRect(-60, y, CW + 120, 4);
    c.fillStyle = '#475569';
    c.fillRect(58, -60, 4, CH + 120);
    c.fillRect(258, -60, 4, CH + 120);
    drawSprite(c, 'elevRoom', 0, 0, CW, CH);
    const vib = alarmLights ? Math.sin(now / 35) * 1.1 : Math.sin(now / 85) * 0.35;
    drawCentered(c, 'friskD0', 162, 151 + vib, 1.05);
    const floweySpr = floweyPose === 'evil' || Math.floor(elapsed * 4) % 2 === 1 ? 'floweyOver1' : 'floweyOver0';
    drawCentered(c, floweySpr, 112, 149 + vib * 0.5, floweyScale);
    if (alarmLights && Math.floor(elapsed * 8) % 2 === 0) {
      c.fillStyle = 'rgba(239, 68, 68, 0.18)';
      c.fillRect(0, 0, CW, CH);
    }
    if (glitchFlicker && Math.floor(elapsed * 14) % 3 === 0) {
      c.fillStyle = 'rgba(250, 204, 21, 0.08)';
      c.fillRect(72, 60 + ((elapsed * 90) % 100), 176, 5);
    }
  };

  const vignettes = [
    [
      { speaker: 'flowey' as const, portrait: 'faceFloweyNice', voice: 'flowey', text: '* Howdy ! Alors, on prend l\'ascenseur de service d\'Hotland sans billet ?', onShow: () => { floweyPose = 'nice'; } },
      { speaker: 'flowey' as const, portrait: 'faceFloweySide', voice: 'flowey', text: '* Le tableau d\'Alphys grésille complètement… aucune idée de l\'étage où on va atterrir.', onShow: () => { setCam(148, 146, 1.85, 0, 1, 2.5); glitchFlicker = true; } },
      { speaker: 'flowey' as const, portrait: 'faceFloweyEvil', voice: 'floweyEvil', text: '* Oh ! J\'oubliais : j\'ai coupé le câble de secours n°2. Accroche ton âme !', onShow: () => { floweyPose = 'evil'; alarmLights = true; playSfx('bell', 0.55); addShake(4); } },
    ],
    [
      { speaker: 'flowey' as const, portrait: 'faceFloweyWink', voice: 'flowey', text: `* Déjà de retour ? Tu tiens le coup avec ${rt.playerHp} PV ?`, onShow: () => { floweyScale = 1.0; } },
      { speaker: 'narrator' as const, portrait: 'faceAlphys0', voice: 'narrator', text: '* [INTERPHONE ALPHYS] « E-excusez-moi ! L\'ascenseur traverse des zones... non répertoriées ! »', onShow: () => { glitchFlicker = true; playSfx('squeak', 0.4); } },
      { speaker: 'flowey' as const, portrait: 'faceFloweyEvil', voice: 'floweyEvil', text: '* Hee hee... Laisse Alphys paniquer ! Prochain étage en approche !', onShow: () => { alarmLights = true; playSfx('bell', 0.55); addShake(4); } },
    ],
    [
      { speaker: 'flowey' as const, portrait: 'faceFloweyPissed', voice: 'flowey', text: '* Dis... on dirait que cette musique d\'ascenseur joue en boucle depuis une éternité.', onShow: () => { setCam(136, 148, 1.95, 0, 1, 3); } },
      { speaker: 'flowey' as const, portrait: 'faceFloweySide', voice: 'flowey', text: '* Regarde l\'écran d\'étage : au lieu d\'un chiffre, il affiche "DANGER". Charmant !', onShow: () => { glitchFlicker = true; playSfx('squeak', 0.4); } },
      { speaker: 'flowey' as const, portrait: 'faceFloweyEvil', voice: 'floweyEvil', text: '* Prépare-toi ! Quelque chose frappe déjà contre les portes !', onShow: () => { alarmLights = true; playSfx('bell', 0.55); addShake(5); } },
    ],
    [
      { speaker: 'flowey' as const, portrait: 'faceFloweySide', voice: 'flowey', text: `* Déjà ${rt.totalScenes} arrêts improvisés dans cette cabine bancale...`, onShow: () => { setCam(160, 146, 1.72, 0, 1, 3); } },
      { speaker: 'flowey' as const, portrait: 'faceFloweyWink', voice: 'flowey', text: '* Au moins, personne ne s\'ennuie dans le Souterrain aujourd\'hui.', onShow: () => { glitchFlicker = true; } },
      { speaker: 'flowey' as const, portrait: 'faceFloweyEvil', voice: 'floweyEvil', text: '* Attention à l\'atterrissage ! Ouverture des portes imminente !', onShow: () => { alarmLights = true; playSfx('bell', 0.55); } },
    ],
  ];

  const chosenVignette = vignettes[visit % vignettes.length];
  say(
    chosenVignette,
    () => {
      if (token !== rt.runToken || !rt.isOpen) return;
      onRollNext();
    },
    {
      canFight: false,
      canAct: true,
      canItem: false,
      canMercy: true,
      onAct: () => {
        showChoices(
          [
            { label: 'Appuyer sur tous les boutons', onSelect: () => { addShake(5); playSfx('bell', 0.6); onRollNext(); } },
            { label: 'Observer Flowey en silence', spareReady: true, onSelect: () => onRollNext() },
          ],
          { header: '* DANS L\'ASCENSEUR :', cmdConfig: null }
        );
      },
      onMercy: () => onRollNext(),
    }
  );
}
