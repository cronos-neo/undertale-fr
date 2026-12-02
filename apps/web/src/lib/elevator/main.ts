import { drawCentered, IMG, preloadAssets } from './assets.js';
import { playSfx, preloadSfxBuffers, stopMusic, stopSmashAudio, toggleMute } from './audio.js';
import {
  clearCombatStates,
  confirmFightStrike,
  dodgeState,
  drawDodgeArena,
  drawFightArena,
  fightState,
  fireYellowShot,
  triggerGameOver,
  updateDodge,
  updateFight,
} from './battle.js';
import { CW, CH, FONT_SANS, drawSpeechBubble } from './text.js';
import {
  buildDefaultNonCombatCmds,
  clearTyping,
  loadExploredSet,
  markExplored,
  resetRunStats,
  rt,
  selectMenuIndex,
  activateMenuIndex,
  setActMeter,
  setCinemaMode,
  setNextBtnLabel,
  setPortrait,
  spawnDoorSteam,
  transitionTo,
  triggerCmdButton,
  updateCam,
  updateCmdButtons,
} from './runtime.js';
import { drawElevatorDoors, enterElevatorRideThenRoll, playSmashIntro } from './scenes/elevator-hub.js';
import { runTribunalScene } from './scenes/tribunal.js';
import { runMettatonScene } from './scenes/mettaton.js';
import { runCorridorJudgmentScene, runRareSansBattle } from './scenes/corridor.js';
import { runUndyneScene } from './scenes/undyne.js';
import { runBlookyGalaxyScene, runCoreMeltdownScene, runImpostorScene, runWideCorridorScene } from './scenes/misc.js';
import type { ChoiceItem, ElevatorEvent } from './types.js';

const NORMAL_EVENTS: ElevatorEvent[] = [
  { id: 'tribunal', menuLabel: 'Cour Royale (Papyrus)', smashTitle: 'COUR ROYALE', smashTag: 'OBJECTION !', smashColor: '#2563eb', smashSprite: 'papyrusD0', run: (t) => runTribunalScene(t, NORMAL_EVENTS[0]) },
  { id: 'mettaton', menuLabel: 'Mettaton EX (MTT-TV)', smashTitle: 'METTATON EX', smashTag: 'EN DIRECT SUR MTT-TV', smashColor: '#ec4899', smashSprite: 'mettexNpc', run: (t) => runMettatonScene(t, NORMAL_EVENTS[1]) },
  { id: 'corridor', menuLabel: 'Last Corridor (Sans)', smashTitle: 'LAST CORRIDOR', smashTag: 'LE VERDICT FINAL', smashColor: '#f59e0b', smashSprite: 'sansD0', run: (t) => runCorridorJudgmentScene(t, NORMAL_EVENTS[2]) },
  { id: 'wide_corridor', menuLabel: 'Couloir Infini (Wide)', smashTitle: 'WIDE CORRIDOR', smashTag: 'LARGEUR 240%', smashColor: '#eab308', smashSprite: 'sansShrug', run: (t) => runWideCorridorScene(t, NORMAL_EVENTS[3]) },
  { id: 'blooky', menuLabel: 'Napstablook (Galaxie)', smashTitle: 'NAPSTABLOOK', smashTag: 'DÉRIVE COSMIQUE', smashColor: '#818cf8', smashSprite: 'blookyLie', run: (t) => runBlookyGalaxyScene(t, NORMAL_EVENTS[4]) },
  { id: 'impostor', menuLabel: 'Labo Hotland (Among Us)', smashTitle: 'HOTLAND SUS', smashTag: "RÉUNION D'URGENCE !", smashColor: '#dc2626', smashSprite: 'amongUsRed', run: (t) => runImpostorScene(t, NORMAL_EVENTS[5]) },
  { id: 'core', menuLabel: 'CORE (Surchauffe)', smashTitle: 'LE CORE', smashTag: 'EXPLOSION IMMINENTE', smashColor: '#ea580c', smashSprite: 'alphysFreaked', run: (t) => runCoreMeltdownScene(t, NORMAL_EVENTS[6]) },
];

const RARE_COMBATS: ElevatorEvent[] = [
  { id: 'undyne', isRareCombat: true, menuLabel: 'Undyne (Waterfall)', smashTitle: 'UNDYNE', smashTag: 'SPEAR OF JUSTICE', smashColor: '#0284c7', smashSprite: 'undyneD0', run: (t) => runUndyneScene(t, RARE_COMBATS[0]) },
  { id: 'sans_boss', isRareCombat: true, menuLabel: 'Sans (Megalovania)', smashTitle: 'SANS', smashTag: 'MEGALOVANIA', smashColor: '#0ea5e9', smashSprite: 'sansD0', run: (t) => runRareSansBattle(t, RARE_COMBATS[1]) },
];

const ALL_EVENTS: ElevatorEvent[] = [...NORMAL_EVENTS, ...RARE_COMBATS];

let overlayEl: HTMLDivElement | null = null;
let canvasEl: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let rafId: number | null = null;
let lastFrameMs = 0;
let unseenDeck: ElevatorEvent[] = [];
let rareCycleIdx = 0;

function refillShuffleDeck(): void {
  const rarePick = RARE_COMBATS[rareCycleIdx % RARE_COMBATS.length];
  rareCycleIdx += 1;
  const pool = [...NORMAL_EVENTS, rarePick];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (pool[0].id === rt.lastEventId && pool.length > 1) {
    const s = 1 + Math.floor(Math.random() * (pool.length - 1));
    [pool[0], pool[s]] = [pool[s], pool[0]];
  }
  unseenDeck = pool;
}

function drawFromUnseenDeck(): ElevatorEvent {
  if (!unseenDeck.length) refillShuffleDeck();
  return unseenDeck.shift()!;
}

function rollNextElevatorEvent(forcedEvent: ElevatorEvent | null = null, customPseudo: string | null = null): void {
  rt.runToken += 1;
  const token = rt.runToken;
  const picked = forcedEvent || drawFromUnseenDeck();
  rt.lastEventId = picked.id;
  rt.lastPlayableEvent = picked;
  rt.totalScenes += 1;
  markExplored(picked.id);
  setNextBtnLabel('Étage suivant');
  transitionTo(Boolean(picked.isRareCombat), () => {
    if (token !== rt.runToken || !rt.isOpen) return;
    playSmashIntro(picked, customPseudo, () => {
      if (token !== rt.runToken || !rt.isOpen) return;
      picked.run(token);
    });
  });
}

function openDestinationsMenu(): void {
  if (!rt.isOpen) return;
  const prevRenderer = rt.sceneRenderer;
  const prevMode = rt.uiMode;
  const prevCmd = rt.cmdConfig;
  playSfx('select', 0.42);
  clearTyping();
  const choices: ChoiceItem[] = ALL_EVENTS.map((ev) => ({
    label: `${rt.exploredSet.has(ev.id) ? '★' : '•'} ${ev.menuLabel}`,
    spareReady: ev.isRareCombat,
    onSelect: () => {
      stopSmashAudio();
      rollNextElevatorEvent(ev);
    },
  }));
  rt.uiMode = 'menu';
  rt.menuItems = choices;
  rt.menuIndex = 0;
  const box = document.getElementById('celev-ut-box');
  const body = document.getElementById('celev-box-body');
  if (box) box.classList.add('menu-mode', 'dest-mode');
  setPortrait(null, false);
  if (!body) return;
  const heartSrc = IMG.heart?.src || '';
  const itemsHtml = choices
    .map(
      (item, idx) => `
      <button type="button" class="celev-choice-btn ${item.spareReady ? 'spare-ready' : ''} ${idx === 0 ? 'selected' : ''}" data-idx="${idx}">
        <img class="celev-choice-heart" src="${heartSrc}" alt="">
        <span>${item.label}</span>
        <span class="celev-dest-badge ${rt.exploredSet.has(ALL_EVENTS[idx].id) ? 'visited' : ''}">${rt.exploredSet.has(ALL_EVENTS[idx].id) ? 'VU' : 'NEW'}</span>
      </button>`
    )
    .join('');
  body.innerHTML = `<div class="celev-menu-header">* DESTINATIONS (${rt.exploredSet.size}/${ALL_EVENTS.length}) — Cliquez un étage ou [ÉCHAP] :</div><div class="celev-choice-grid dest-grid" id="celev-choice-grid">${itemsHtml}</div>`;
  body.querySelectorAll('.celev-choice-btn').forEach((btn) => {
    const idx = Number((btn as HTMLElement).dataset.idx);
    btn.addEventListener('mouseenter', () => selectMenuIndex(idx, false));
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      activateMenuIndex(idx);
    });
  });
  updateCmdButtons(
    buildDefaultNonCombatCmds(() => {
      rt.sceneRenderer = prevRenderer;
      rt.uiMode = prevMode;
      updateCmdButtons(prevCmd);
      rollNextElevatorEvent();
    })
  );
}

function mainLoop(now: number): void {
  if (!rt.isOpen || !ctx) return;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
  lastFrameMs = now;
  updateCam(dt);
  if (Math.abs(rt.doorProgress - rt.doorTarget) > 0.005) {
    rt.doorProgress = Math.max(0, Math.min(1, rt.doorProgress + Math.sign(rt.doorTarget - rt.doorProgress) * dt * 4.5));
  } else {
    rt.doorProgress = rt.doorTarget;
  }
  updateFight(dt);
  if (rt.uiMode === 'dodge' && dodgeState) updateDodge(now, dt);
  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, CW, CH);
  if (rt.screenShake > 0.2) {
    ctx.translate((Math.random() - 0.5) * rt.screenShake, (Math.random() - 0.5) * rt.screenShake);
    rt.screenShake *= 0.85;
  } else {
    rt.screenShake = 0;
  }
  ctx.save();
  ctx.translate(CW / 2, CH / 2);
  ctx.scale(rt.cam.zoom * rt.cam.wideX, rt.cam.zoom);
  ctx.rotate(rt.cam.tilt);
  ctx.translate(-rt.cam.x, -rt.cam.y);
  if (rt.sceneRenderer) rt.sceneRenderer(ctx, now, dt);
  ctx.restore();
  if (rt.activeBubble) drawSpeechBubble(ctx, rt.activeBubble);
  if (fightState) drawFightArena(ctx, now);
  else if (dodgeState) drawDodgeArena(ctx, now);
  if (rt.activeSlash) {
    const age = now - rt.activeSlash.startedAt;
    if (age >= rt.activeSlash.duration) {
      rt.activeSlash = null;
    } else {
      const frameIdx = Math.min(5, Math.floor((age / 360) * 6));
      if (age < 380) drawCentered(ctx, `slice${frameIdx}`, rt.activeSlash.x, rt.activeSlash.y, 1.35);
      if (rt.activeSlash.enemyMaxHp > 0 && age > 160) {
        const barW = 92;
        const barX = Math.round(rt.activeSlash.x - barW / 2);
        const barY = Math.round(rt.activeSlash.y - 36);
        const hpProg = Math.min(1, (age - 160) / 260);
        const curHp = rt.activeSlash.hpFrom + (rt.activeSlash.hpTo - rt.activeSlash.hpFrom) * hpProg;
        const pct = Math.max(0, Math.min(1, curHp / rt.activeSlash.enemyMaxHp));
        ctx.save();
        ctx.fillStyle = '#000000'; ctx.fillRect(barX - 2, barY - 2, barW + 4, 11);
        ctx.fillStyle = '#475569'; ctx.fillRect(barX, barY, barW, 7);
        ctx.fillStyle = '#22c55e'; ctx.fillRect(barX, barY, Math.round(barW * pct), 7);
        ctx.restore();
      }
      if (age > 170) {
        const popY = rt.activeSlash.y - 18 - Math.sin(Math.min(1, (age - 170) / 220) * Math.PI) * 14;
        ctx.save(); ctx.font = `bold 18px ${FONT_SANS}`; ctx.textAlign = 'center';
        ctx.fillStyle = '#000000'; ctx.fillText(rt.activeSlash.dmgLabel, rt.activeSlash.x + 2, popY + 2);
        ctx.fillStyle = rt.activeSlash.dmgColor; ctx.fillText(rt.activeSlash.dmgLabel, rt.activeSlash.x, popY);
        ctx.restore();
      }
    }
  }
  if (rt.smashOverlay) rt.smashOverlay(ctx, now, dt);
  if (rt.letterboxProgress > 0.01 && !dodgeState && !fightState) {
    const barH = Math.round(rt.letterboxProgress * 22);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CW, barH);
    ctx.fillRect(0, CH - barH, CW, barH);
  }
  rt.kineticPops = rt.kineticPops.filter((kp) => now - kp.born < kp.life);
  for (const kp of rt.kineticPops) {
    const age = (now - kp.born) / 1000;
    const popScale = Math.min(1, age / 0.09);
    const alpha = Math.max(0, Math.min(1, 1 - Math.max(0, (now - kp.born - (kp.life - 220)) / 220)));
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(kp.x, kp.y); ctx.rotate(kp.tilt);
    ctx.scale(0.6 + popScale * 0.4, 0.6 + popScale * 0.4);
    ctx.font = `bold ${kp.size}px ${kp.font}`; ctx.textAlign = 'center';
    if (kp.bg) {
      const tw = ctx.measureText(kp.text).width + 20;
      ctx.fillStyle = kp.bg; ctx.fillRect(-tw / 2, -kp.size * 0.85, tw, kp.size + 10);
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(-tw / 2, -kp.size * 0.85, tw, kp.size + 10);
    }
    ctx.fillStyle = kp.stroke; ctx.fillText(kp.text, 2, 2);
    ctx.fillStyle = kp.color; ctx.fillText(kp.text, 0, 0);
    ctx.restore();
  }
  rt.floatingTexts = rt.floatingTexts.filter((ft) => now - ft.born < ft.life);
  for (const ft of rt.floatingTexts) {
    const age = (now - ft.born) / 1000;
    ctx.save(); ctx.fillStyle = ft.color; ctx.font = `bold 12px ${FONT_SANS}`; ctx.textAlign = 'center';
    ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y + ft.vy * age));
    ctx.restore();
  }
  if (rt.encounterFlash > 0.02) {
    ctx.fillStyle = `rgba(0, 0, 0, ${rt.encounterFlash * 0.72})`; ctx.fillRect(0, 0, CW, CH);
    if (Math.floor(rt.encounterFlash * 10) % 2 === 0) drawCentered(ctx, 'heart', CW / 2, CH / 2, 1.3);
    rt.encounterFlash = Math.max(0, rt.encounterFlash - dt * 2.2);
  }
  drawElevatorDoors(ctx, rt.doorProgress, now, dt);
  ctx.restore();
  rafId = requestAnimationFrame(mainLoop);
}

function buildDOM(): void {
  if (overlayEl) return;
  overlayEl = document.createElement('div');
  overlayEl.className = 'celev-fullscreen';
  overlayEl.setAttribute('role', 'dialog');
  overlayEl.setAttribute('aria-modal', 'true');
  overlayEl.setAttribute('aria-label', "L'Ascenseur d'Hotland — Undertale FR");
  overlayEl.innerHTML = `
    <header class="celev-hud">
      <div class="celev-hud-left">
        <button type="button" class="celev-icon-btn" id="celev-mute-btn" title="Son" aria-label="Son">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
          </svg>
        </button>
        <span class="celev-track-name" id="celev-track-name">♪ Ascenseur Hotland</span>
      </div>
      <div class="celev-hud-right">
        <button type="button" class="celev-hud-btn" id="celev-dest-btn">Destinations</button>
        <button type="button" class="celev-hud-btn celev-next-btn" id="celev-random-btn">Passer l'attente</button>
        <button type="button" class="celev-hud-btn celev-exit-btn" id="celev-exit-btn">Quitter</button>
      </div>
    </header>
    <main class="celev-stage">
      <div class="celev-canvas-wrap"><canvas class="celev-main-canvas" id="celev-main-canvas" width="320" height="240"></canvas></div>
    </main>
    <section class="celev-console">
      <div class="celev-ut-box" id="celev-ut-box">
        <div class="celev-portrait-slot" id="celev-portrait-slot"><img class="celev-portrait-img" id="celev-portrait-img" alt=""></div>
        <div class="celev-box-body" id="celev-box-body"></div>
      </div>
      <div class="celev-status-bar">
        <div class="celev-stats-left">
          <span class="celev-player-name">FRISK</span>
          <span class="celev-player-lv">LV 1</span>
          <div class="celev-hp-group">
            <span class="celev-hp-badge">HP</span>
            <div class="celev-hp-track"><div class="celev-hp-fill" id="celev-hp-fill"></div></div>
            <span class="celev-hp-numbers" id="celev-hp-numbers">20 / 20</span>
          </div>
        </div>
        <div class="celev-act-meter" id="celev-act-meter">
          <span class="celev-act-meter-label" id="celev-act-meter-label">AUDIMAT</span>
          <div class="celev-act-meter-track"><div class="celev-act-meter-fill" id="celev-act-meter-fill"></div></div>
          <span class="celev-act-meter-val" id="celev-act-meter-val">0</span>
        </div>
      </div>
      <div class="celev-cmd-row">
        <button type="button" class="celev-cmd-btn" id="celev-btn-fight" aria-label="Combat"><img class="celev-cmd-heart" src="${IMG.heart.src}" alt=""><img class="celev-cmd-sprite" src="${IMG.btFight0.src}" alt="COMBAT"></button>
        <button type="button" class="celev-cmd-btn" id="celev-btn-act" aria-label="Action"><img class="celev-cmd-heart" src="${IMG.heart.src}" alt=""><img class="celev-cmd-sprite" src="${IMG.btAct0.src}" alt="ACTION"></button>
        <button type="button" class="celev-cmd-btn" id="celev-btn-item" aria-label="Objet"><img class="celev-cmd-heart" src="${IMG.heart.src}" alt=""><img class="celev-cmd-sprite" src="${IMG.btItem0.src}" alt="OBJET"></button>
        <button type="button" class="celev-cmd-btn" id="celev-btn-spare" aria-label="Clémence"><img class="celev-cmd-heart" src="${IMG.heart.src}" alt=""><img class="celev-cmd-sprite" src="${IMG.btSpare0.src}" alt="CLÉMENCE"></button>
      </div>
    </section>
  `;
  document.body.appendChild(overlayEl);
  canvasEl = document.getElementById('celev-main-canvas') as HTMLCanvasElement;
  ctx = canvasEl.getContext('2d');
  if (ctx) ctx.imageSmoothingEnabled = false;
  document.getElementById('celev-mute-btn')?.addEventListener('click', toggleMute);
  document.getElementById('celev-dest-btn')?.addEventListener('click', openDestinationsMenu);
  document.getElementById('celev-exit-btn')?.addEventListener('click', closeElevator);
  document.getElementById('celev-random-btn')?.addEventListener('click', () => {
    if (!rt.isOpen) return;
    stopSmashAudio();
    playSfx('select', 0.45);
    rollNextElevatorEvent();
  });
  document.getElementById('celev-ut-box')?.addEventListener('click', () => {
    if (rt.uiMode === 'dialogue' && rt.sayAdvance) rt.sayAdvance();
  });
  ['celev-btn-fight', 'celev-btn-act', 'celev-btn-item', 'celev-btn-spare'].forEach((id, idx) => {
    const btn = document.getElementById(id) as HTMLButtonElement | null;
    if (!btn) return;
    btn.addEventListener('mouseenter', () => {
      if (rt.uiMode === 'menu' && rt.cmdConfig && !btn.disabled && rt.cmdFocusIndex !== idx) {
        rt.cmdFocusIndex = idx;
        updateCmdButtons(rt.cmdConfig);
      }
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerCmdButton(idx);
    });
  });
  const syncPointer = (clientX: number, clientY: number) => {
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    rt.pointerCanvasX = ((clientX - rect.left) / rect.width) * CW;
    rt.pointerCanvasY = ((clientY - rect.top) / rect.height) * CH;
  };
  canvasEl.addEventListener('pointerdown', (e) => {
    syncPointer(e.clientX, e.clientY);
    rt.pointerInCanvas = true;
    if (rt.uiMode === 'smash' && rt.smashOverlay?.skip) { rt.smashOverlay.skip(); return; }
    if (rt.uiMode === 'fight') { confirmFightStrike(); return; }
    if (rt.uiMode === 'dodge' && dodgeState?.soulMode === 'yellow') { fireYellowShot(); return; }
    if (rt.canvasClickHandler) rt.canvasClickHandler(rt.pointerCanvasX, rt.pointerCanvasY);
    else if (rt.uiMode === 'dialogue' && rt.sayAdvance) rt.sayAdvance();
  });
  canvasEl.addEventListener('pointermove', (e) => { syncPointer(e.clientX, e.clientY); rt.pointerInCanvas = true; });
  canvasEl.addEventListener('pointerleave', () => { rt.pointerInCanvas = false; });
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp);
}

function onKeyDown(e: KeyboardEvent): void {
  if (!rt.isOpen) return;
  const k = e.key;
  if (k === 'Escape') { e.preventDefault(); closeElevator(); return; }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'q' || k === 'Q') rt.keys.left = true;
  if (k === 'ArrowRight' || k === 'd' || k === 'D') rt.keys.right = true;
  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'z' || k === 'Z') rt.keys.up = true;
  if (k === 'ArrowDown' || k === 's' || k === 'S') rt.keys.down = true;
  if (k === ' ' || k === 'Enter' || k === 'z' || k === 'Z') rt.keys.fire = true;
  if (rt.uiMode === 'dodge') {
    if (dodgeState?.soulMode === 'yellow' && (k === ' ' || k === 'Enter' || k === 'z' || k === 'Z')) fireYellowShot();
    if (k.startsWith('Arrow') || k === ' ') e.preventDefault();
    return;
  }
  if (rt.uiMode === 'smash' && (k === ' ' || k === 'Enter' || k === 'z' || k === 'Z')) { e.preventDefault(); rt.smashOverlay?.skip?.(); return; }
  if (rt.uiMode === 'fight' && (k === ' ' || k === 'Enter' || k === 'z' || k === 'Z')) { e.preventDefault(); confirmFightStrike(); return; }
  if (rt.uiMode === 'dialogue' && (k === ' ' || k === 'Enter' || k === 'z' || k === 'Z')) { e.preventDefault(); rt.sayAdvance?.(); return; }
  if (rt.uiMode === 'menu') {
    if (rt.menuItems.length) {
      if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'd' || k === 's') { e.preventDefault(); selectMenuIndex(rt.menuIndex + 1); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'a' || k === 'q' || k === 'w' || k === 'z') { e.preventDefault(); selectMenuIndex(rt.menuIndex - 1); }
      else if (k === ' ' || k === 'Enter') { e.preventDefault(); activateMenuIndex(rt.menuIndex); }
    } else if (rt.cmdConfig) {
      if (k === 'ArrowRight' || k === 'd') { e.preventDefault(); rt.cmdFocusIndex = (rt.cmdFocusIndex + 1) % 4; playSfx('squeak', 0.28); updateCmdButtons(rt.cmdConfig); }
      else if (k === 'ArrowLeft' || k === 'a' || k === 'q') { e.preventDefault(); rt.cmdFocusIndex = (rt.cmdFocusIndex + 3) % 4; playSfx('squeak', 0.28); updateCmdButtons(rt.cmdConfig); }
      else if (k === ' ' || k === 'Enter' || k === 'z' || k === 'Z') { e.preventDefault(); triggerCmdButton(rt.cmdFocusIndex); }
    }
  }
}

function onKeyUp(e: KeyboardEvent): void {
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'q' || k === 'Q') rt.keys.left = false;
  if (k === 'ArrowRight' || k === 'd' || k === 'D') rt.keys.right = false;
  if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'z' || k === 'Z') rt.keys.up = false;
  if (k === 'ArrowDown' || k === 's' || k === 'S') rt.keys.down = false;
  if (k === ' ' || k === 'Enter' || k === 'z' || k === 'Z') rt.keys.fire = false;
}

function returnInsideElevator(): void {
  transitionTo(false, () => {
    if (!rt.isOpen) return;
    enterElevatorRideThenRoll(() => rollNextElevatorEvent());
  });
}

function openElevator(): void {
  if (rt.isOpen) return;
  preloadAssets();
  buildDOM();
  preloadSfxBuffers();
  rt.exploredSet = loadExploredSet();
  rt.onGameOverCb = () => triggerGameOver((id) => ALL_EVENTS.find((e) => e.id === id), openDestinationsMenu, closeElevator);
  rt.onRestartCb = (ev, pseudo) => rollNextElevatorEvent(ev || null, pseudo || null);
  rt.onReturnElevatorCb = returnInsideElevator;
  rt.isOpen = true;
  rt.runToken += 1;
  rt.lastEventId = '';
  unseenDeck = [];
  resetRunStats();
  rt.doorProgress = 0;
  rt.doorTarget = 0;
  spawnDoorSteam();
  overlayEl?.classList.add('open');
  document.documentElement.style.overflow = 'hidden';
  lastFrameMs = performance.now();
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(mainLoop);
  enterElevatorRideThenRoll(() => rollNextElevatorEvent());
}

function closeElevator(): void {
  if (!rt.isOpen) return;
  rt.isOpen = false;
  rt.runToken += 1;
  clearTyping();
  clearCombatStates();
  rt.smashOverlay = null;
  rt.activeBubble = null;
  rt.activeSlash = null;
  rt.kineticPops = [];
  setCinemaMode(false);
  rt.canvasClickHandler = null;
  stopSmashAudio();
  stopMusic();
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  overlayEl?.classList.remove('open');
  document.documentElement.style.overflow = '';
}

export function bindElevatorTriggers(): void {
  const card = document.getElementById('cronos-card-trigger');
  const btn = document.getElementById('open-cronos-elevator-btn');
  const bindTrigger = (el: HTMLElement | null) => {
    if (!el || el.dataset.celevBound) return;
    el.dataset.celevBound = '1';
    el.addEventListener('click', (e) => {
      if ((e.target as HTMLElement)?.closest('#open-cronos-elevator-btn') && el === card) return;
      e.preventDefault();
      openElevator();
    });
  };
  bindTrigger(card);
  bindTrigger(btn);
}

export { closeElevator };
