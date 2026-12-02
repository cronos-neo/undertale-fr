import { imgReady, IMG } from './assets.js';
import { playSfx, stopMusic, stopSmashAudio } from './audio.js';
import { bindFrenchPunctuation, CW, CH, FONT_COMIC, FONT_PAPYRUS, FONT_SANS, formatUtText } from './text.js';
import type {
  Actor,
  ChoiceItem,
  CommandConfig,
  DialogueLine,
  ElevatorEvent,
  SpeakerKind,
  SpeechBubbleSpec,
} from './types.js';
export const MAX_HP = 20;
export const STORAGE_EXPLORED = 'cronos_elevator_explored_v1';
export type UiMode = 'none' | 'dialogue' | 'menu' | 'dodge' | 'fight' | 'smash' | 'gameover';
export interface ActiveSlash {
  x: number;
  y: number;
  startedAt: number;
  duration: number;
  dmgLabel: string;
  dmgColor: string;
  enemyMaxHp: number;
  hpFrom: number;
  hpTo: number;
}
export interface KineticPop {
  text: string;
  x: number;
  y: number;
  size: number;
  color: string;
  stroke: string;
  bg: string | null;
  tilt: number;
  font: string;
  born: number;
  life: number;
}
export interface FloatingText {
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  born: number;
  life: number;
}
export const rt = {
  isOpen: false,
  runToken: 0,
  elevatorVisitCount: 0,
  totalScenes: 0,
  totalAudimat: 7500,
  playerHp: MAX_HP,
  inventory: [] as { name: string; heal: number; msg: string }[],
  exploredSet: new Set<string>(),
  lastEventId: '',
  lastPlayableEvent: null as ElevatorEvent | null,
  uiMode: 'none' as UiMode,
  sceneRenderer: null as ((c: CanvasRenderingContext2D, now: number, dt: number) => void) | null,
  canvasClickHandler: null as ((x: number, y: number) => void) | null,
  smashOverlay: null as { (c: CanvasRenderingContext2D, now: number, dt: number): void; skip?: () => void } | null,
  activeBubble: null as SpeechBubbleSpec | null,
  activeSlash: null as ActiveSlash | null,
  kineticPops: [] as KineticPop[],
  floatingTexts: [] as FloatingText[],
  doorProgress: 0,
  doorTarget: 0,
  doorSteam: [] as { x: number; y: number; vx: number; vy: number; r: number; life: number }[],
  encounterFlash: 0,
  screenShake: 0,
  hitFlashUntil: 0,
  letterboxProgress: 0,
  letterboxTarget: 0,
  cam: { x: CW / 2, y: CH / 2, zoom: 1, tilt: 0, wideX: 1, tx: CW / 2, ty: CH / 2, tZoom: 1, tTilt: 0, tWideX: 1, speed: 5.5 },
  keys: { left: false, right: false, up: false, down: false, fire: false },
  pointerInCanvas: false,
  pointerCanvasX: CW / 2,
  pointerCanvasY: CH / 2,
  typeTimer: null as number | null,
  dialogueQueue: [] as DialogueLine[],
  dialogueIndex: 0,
  dialogueFullText: '',
  dialogueShownLen: 0,
  dialogueVoice: 'narrator',
  lastBlipMs: 0,
  sayAdvance: null as (() => void) | null,
  menuItems: [] as ChoiceItem[],
  menuIndex: 0,
  cmdFocusIndex: 1,
  cmdConfig: null as CommandConfig | null,
  onGameOverCb: null as (() => void) | null,
  onRestartCb: null as ((forced?: ElevatorEvent | null, customPseudo?: string | null) => void) | null,
  onReturnElevatorCb: null as (() => void) | null,
};
export function loadExploredSet(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_EXPLORED);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}
export function markExplored(id: string): void {
  if (!id || rt.exploredSet.has(id)) return;
  rt.exploredSet.add(id);
  try {
    localStorage.setItem(STORAGE_EXPLORED, JSON.stringify([...rt.exploredSet]));
  } catch { /* ignore */ }
}
export function createActor(x: number, y: number, prefix: string, frames = 4): Actor {
  return { x, y, tx: x, ty: y, speed: 75, prefix, frames, moving: false, animTime: 0 };
}
export function moveActor(actor: Actor, tx: number, ty: number, speed = 75, prefix?: string): void {
  actor.tx = tx;
  actor.ty = ty;
  actor.speed = speed;
  if (prefix) actor.prefix = prefix;
  actor.moving = true;
}
export function updateActor(actor: Actor, dt: number): void {
  if (!actor.moving) return;
  const dx = actor.tx - actor.x;
  const dy = actor.ty - actor.y;
  const dist = Math.hypot(dx, dy);
  const step = actor.speed * dt;
  if (dist <= step || dist < 0.5) {
    actor.x = actor.tx;
    actor.y = actor.ty;
    actor.moving = false;
    actor.animTime = 0;
  } else {
    actor.x += (dx / dist) * step;
    actor.y += (dy / dist) * step;
    actor.animTime += dt * 7;
  }
}
export function getActorSprite(actor: Actor, idleKey: string): string {
  if (!actor.moving) return idleKey;
  const idx = Math.floor(actor.animTime) % actor.frames;
  return imgReady(`${actor.prefix}${idx}`) ? `${actor.prefix}${idx}` : idleKey;
}
export function setCam(tx = 160, ty = 120, tZoom = 1, tTilt = 0, tWideX = 1, speed = 5.5): void {
  Object.assign(rt.cam, { tx, ty, tZoom, tTilt, tWideX, speed });
}
export function snapCam(x = 160, y = 120, zoom = 1, tilt = 0, wideX = 1): void {
  Object.assign(rt.cam, { x, y, zoom, tilt, wideX, tx: x, ty: y, tZoom: zoom, tTilt: tilt, tWideX: wideX });
}
export function updateCam(dt: number): void {
  const k = Math.min(1, dt * rt.cam.speed);
  rt.cam.x += (rt.cam.tx - rt.cam.x) * k;
  rt.cam.y += (rt.cam.ty - rt.cam.y) * k;
  rt.cam.zoom += (rt.cam.tZoom - rt.cam.zoom) * k;
  rt.cam.tilt += (rt.cam.tTilt - rt.cam.tilt) * k;
  rt.cam.wideX += (rt.cam.tWideX - rt.cam.wideX) * k;
  if (Math.abs(rt.letterboxTarget - rt.letterboxProgress) > 0.01) {
    rt.letterboxProgress += (rt.letterboxTarget - rt.letterboxProgress) * Math.min(1, dt * 8);
  } else {
    rt.letterboxProgress = rt.letterboxTarget;
  }
}
export function setCinemaMode(on: boolean): void {
  rt.letterboxTarget = on ? 1 : 0;
}
export function addShake(power = 5): void {
  rt.screenShake = Math.max(rt.screenShake, power);
}
export function spawnFloatingText(text: string, x: number, y: number, color = '#f87171'): void {
  rt.floatingTexts.push({ text, x, y, vy: -22, color, born: performance.now(), life: 900 });
}
export function popText(
  text: string,
  opts: {
    x?: number; y?: number; size?: number; color?: string; stroke?: string;
    bg?: string | null; tilt?: number; font?: string; life?: number; shake?: number; sfx?: string;
  } = {}
): void {
  rt.kineticPops.push({
    text,
    x: opts.x ?? CW / 2,
    y: opts.y ?? 78,
    size: opts.size ?? 22,
    color: opts.color ?? '#facc15',
    stroke: opts.stroke ?? '#000000',
    bg: opts.bg ?? null,
    tilt: opts.tilt ?? 0,
    font: opts.font ?? FONT_SANS,
    born: performance.now(),
    life: opts.life ?? 1100,
  });
  if (opts.shake) addShake(opts.shake);
  if (opts.sfx) playSfx(opts.sfx, 0.56);
}
export function spawnDoorSteam(): void {
  rt.doorSteam = Array.from({ length: 14 }, (_, i) => ({
    x: CW / 2 + (Math.random() - 0.5) * 44,
    y: 40 + (i / 14) * 165,
    vx: (Math.random() - 0.5) * 58,
    vy: -14 - Math.random() * 24,
    r: 5 + Math.random() * 6,
    life: 1,
  }));
}
export function resetRunStats(): void {
  rt.playerHp = MAX_HP;
  rt.totalAudimat = 7500;
  rt.totalScenes = 0;
  rt.elevatorVisitCount = 0;
  rt.inventory = [
    { name: 'Tarte au Caramel', heal: 14, msg: '* Tu croques dans une part de Tarte au Caramel. (+14 PV)' },
    { name: 'Spaghetti Froids', heal: 9, msg: '* C\'est... très al dente. (+9 PV)' },
    { name: 'Ketchup de Sans', heal: 7, msg: '* Tu bois directement au flacon. (+7 PV)' },
    { name: 'Thé d\'Échidna', heal: 8, msg: '* Goût suspect, mais énergisant. (+8 PV)' },
  ];
  updateStatusUI();
}
export function updateStatusUI(): void {
  const fill = document.getElementById('celev-hp-fill');
  const num = document.getElementById('celev-hp-numbers');
  if (fill) fill.style.width = `${Math.max(0, Math.min(100, (rt.playerHp / MAX_HP) * 100))}%`;
  if (num) num.textContent = `${String(rt.playerHp).padStart(2, '0')} / ${MAX_HP}`;
}
export function healPlayer(amount: number): void {
  rt.playerHp = Math.min(MAX_HP, rt.playerHp + amount);
  playSfx('heal', 0.45);
  updateStatusUI();
}
export function damagePlayer(amount: number): void {
  rt.playerHp = Math.max(0, rt.playerHp - amount);
  playSfx('hurt', 0.55);
  addShake(6);
  updateStatusUI();
  if (rt.playerHp <= 0 && rt.onGameOverCb) rt.onGameOverCb();
}
export function setActMeter(visible: boolean, label = '', pct = 0, valueText = ''): void {
  const el = document.getElementById('celev-act-meter');
  const lbl = document.getElementById('celev-act-meter-label');
  const fill = document.getElementById('celev-act-meter-fill');
  const val = document.getElementById('celev-act-meter-val');
  if (!el) return;
  el.classList.toggle('visible', visible);
  if (lbl) lbl.textContent = label;
  if (fill) fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  if (val) val.textContent = valueText;
}
export function setNextBtnLabel(text: string): void {
  const b = document.getElementById('celev-random-btn');
  if (b) b.textContent = text;
}
export function clearTyping(): void {
  if (rt.typeTimer) {
    window.clearInterval(rt.typeTimer);
    rt.typeTimer = null;
  }
}
export function setPortrait(portraitKey: string | null, talking: boolean): void {
  const slot = document.getElementById('celev-portrait-slot');
  const img = document.getElementById('celev-portrait-img') as HTMLImageElement | null;
  if (!slot || !img) return;
  const im = portraitKey ? IMG[portraitKey] : null;
  if (portraitKey && im) {
    img.src = im.src;
    slot.classList.add('visible');
    img.classList.toggle('talking', Boolean(talking));
  } else {
    slot.classList.remove('visible');
    img.classList.remove('talking');
  }
}
export function updateCmdButtons(cfg: CommandConfig | null): void {
  rt.cmdConfig = cfg;
  const specs = [
    { id: 'celev-btn-fight', off: 'btFight0', on: 'btFight1', enabled: cfg?.canFight, idx: 0 },
    { id: 'celev-btn-act', off: 'btAct0', on: 'btAct1', enabled: cfg?.canAct, idx: 1 },
    { id: 'celev-btn-item', off: 'btItem0', on: 'btItem1', enabled: cfg?.canItem, idx: 2 },
    { id: 'celev-btn-spare', off: 'btSpare0', on: 'btSpare1', enabled: cfg?.canMercy, idx: 3 },
  ];
  for (const s of specs) {
    const btn = document.getElementById(s.id) as HTMLButtonElement | null;
    if (!btn) continue;
    btn.disabled = !s.enabled;
    const sprite = btn.querySelector('img.celev-cmd-sprite') as HTMLImageElement | null;
    const isSelected = Boolean(s.enabled && rt.uiMode === 'menu' && rt.cmdFocusIndex === s.idx);
    if (sprite) sprite.src = IMG[isSelected ? s.on : s.off]?.src || '';
    btn.classList.toggle('active-cmd', isSelected);
    btn.classList.toggle('spare-glow', Boolean(s.idx === 3 && cfg?.mercyReady));
  }
}
export function say(lines: DialogueLine[], onDone?: (() => void) | null, customCmds: CommandConfig | null = null): void {
  const token = rt.runToken;
  clearTyping();
  rt.uiMode = 'dialogue';
  rt.menuItems = [];
  updateCmdButtons(customCmds);
  const box = document.getElementById('celev-ut-box');
  const body = document.getElementById('celev-box-body');
  if (box) box.classList.remove('menu-mode', 'dest-mode');
  if (!body || !lines.length) {
    if (onDone) onDone();
    return;
  }
  rt.dialogueQueue = lines;
  rt.dialogueIndex = 0;
  const renderLine = () => {
    if (token !== rt.runToken) return;
    clearTyping();
    const cur = rt.dialogueQueue[rt.dialogueIndex];
    if (!cur) {
      setPortrait(null, false);
      if (onDone) onDone();
      return;
    }
    const sp: SpeakerKind = cur.speaker || 'narrator';
    const hasPortrait = Boolean(cur.portrait);
    rt.dialogueVoice = cur.voice || (sp === 'narrator' ? 'narrator' : sp);
    rt.dialogueFullText = formatUtText(cur.text || '', hasPortrait, sp);
    rt.dialogueShownLen = 0;
    setPortrait(cur.portrait || null, true);
    if (cur.onShow) cur.onShow();
    const spClass = sp === 'papyrus' ? 'speaker-papyrus' : sp === 'sans' ? 'speaker-sans' : sp === 'alert' ? 'speaker-alert' : '';
    body.innerHTML = `<p class="celev-dialogue-text ${spClass}" id="celev-dialogue-text"></p><span class="celev-advance-hint" id="celev-advance-hint">▼ Suite</span>`;
    const pEl = document.getElementById('celev-dialogue-text');
    const hint = document.getElementById('celev-advance-hint');
    rt.typeTimer = window.setInterval(() => {
      if (token !== rt.runToken || !pEl) {
        clearTyping();
        return;
      }
      rt.dialogueShownLen += 1;
      const ch = rt.dialogueFullText[rt.dialogueShownLen - 1] || '';
      pEl.textContent = rt.dialogueFullText.slice(0, rt.dialogueShownLen);
      if (ch && ch !== ' ' && ch !== '\u00A0' && ch !== '\n') {
        const nowMs = performance.now();
        if (nowMs - rt.lastBlipMs > 46) {
          rt.lastBlipMs = nowMs;
          playSfx(rt.dialogueVoice, 0.24);
        }
      }
      if (rt.dialogueShownLen >= rt.dialogueFullText.length) {
        clearTyping();
        setPortrait(cur.portrait || null, false);
        if (hint && onDone) hint.classList.add('visible');
      }
    }, 22);
  };
  rt.sayAdvance = () => {
    if (token !== rt.runToken || rt.uiMode !== 'dialogue') return;
    if (rt.dialogueShownLen < rt.dialogueFullText.length) {
      clearTyping();
      rt.dialogueShownLen = rt.dialogueFullText.length;
      const pEl = document.getElementById('celev-dialogue-text');
      const hint = document.getElementById('celev-advance-hint');
      if (pEl) pEl.textContent = rt.dialogueFullText;
      setPortrait(rt.dialogueQueue[rt.dialogueIndex]?.portrait || null, false);
      if (hint && onDone) hint.classList.add('visible');
      return;
    }
    if (rt.dialogueIndex < rt.dialogueQueue.length - 1) {
      rt.dialogueIndex += 1;
      playSfx('squeak', 0.22);
      renderLine();
    } else if (onDone) {
      setPortrait(null, false);
      onDone();
    }
  };
  renderLine();
}
export function showChoices(
  items: ChoiceItem[],
  options: { portrait?: string | null; cols?: 1 | 2; header?: string; cmdConfig?: CommandConfig | null } = {}
): void {
  clearTyping();
  rt.uiMode = 'menu';
  rt.menuItems = items.slice(0, 4);
  rt.menuIndex = 0;
  const box = document.getElementById('celev-ut-box');
  const body = document.getElementById('celev-box-body');
  if (box) {
    box.classList.add('menu-mode');
    box.classList.remove('dest-mode');
  }
  setPortrait(options.portrait || null, false);
  if (!body) return;
  const colsClass = options.cols === 1 ? 'cols-1' : '';
  const headerHtml = options.header ? `<div class="celev-menu-header">${bindFrenchPunctuation(options.header)}</div>` : '';
  const heartSrc = IMG.heart?.src || '';
  const itemsHtml = rt.menuItems
    .map(
      (item, idx) => `
      <button type="button" class="celev-choice-btn ${item.spareReady ? 'spare-ready' : ''} ${idx === 0 ? 'selected' : ''}" data-idx="${idx}">
        <img class="celev-choice-heart" src="${heartSrc}" alt="">
        <span>${bindFrenchPunctuation(item.label)}</span>
      </button>`
    )
    .join('');
  body.innerHTML = `${headerHtml}<div class="celev-choice-grid ${colsClass}" id="celev-choice-grid">${itemsHtml}</div>`;
  body.querySelectorAll('.celev-choice-btn').forEach((btn) => {
    const idx = Number((btn as HTMLElement).dataset.idx);
    btn.addEventListener('mouseenter', () => selectMenuIndex(idx, false));
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      activateMenuIndex(idx);
    });
  });
  updateCmdButtons(options.cmdConfig !== undefined ? options.cmdConfig : rt.cmdConfig);
}
export function selectMenuIndex(idx: number, playSound = true): void {
  if (!rt.menuItems.length) return;
  rt.menuIndex = ((idx % rt.menuItems.length) + rt.menuItems.length) % rt.menuItems.length;
  if (playSound) playSfx('squeak', 0.28);
  document.querySelectorAll('#celev-choice-grid .celev-choice-btn').forEach((btn, i) => {
    btn.classList.toggle('selected', i === rt.menuIndex);
  });
}
export function activateMenuIndex(idx: number): void {
  const item = rt.menuItems[idx];
  if (!item || item.disabled) return;
  playSfx('select', 0.42);
  const onSelect = item.onSelect;
  rt.menuItems = [];
  onSelect();
}
export function showCommandIdle(flavorText: string, cfg: CommandConfig, portrait: string | null = null): void {
  clearTyping();
  rt.uiMode = 'menu';
  rt.menuItems = [];
  const box = document.getElementById('celev-ut-box');
  const body = document.getElementById('celev-box-body');
  if (box) {
    box.classList.add('menu-mode');
    box.classList.remove('dest-mode');
  }
  setPortrait(portrait, false);
  if (body) {
    body.innerHTML = `<p class="celev-dialogue-text">${formatUtText(flavorText, Boolean(portrait), 'narrator')}</p>`;
  }
  updateCmdButtons(cfg);
}
export function triggerCmdButton(idx: number): void {
  if (!rt.cmdConfig || rt.uiMode !== 'menu') return;
  const handlers = [rt.cmdConfig.onFight, rt.cmdConfig.onAct, rt.cmdConfig.onItem, rt.cmdConfig.onMercy];
  const flags = [rt.cmdConfig.canFight, rt.cmdConfig.canAct, rt.cmdConfig.canItem, rt.cmdConfig.canMercy];
  if (!flags[idx] || !handlers[idx]) return;
  rt.cmdFocusIndex = idx;
  playSfx('select', 0.42);
  updateCmdButtons(rt.cmdConfig);
  handlers[idx]!();
}
export function openItemMenu(onAfterItem: () => void, onBack: () => void): void {
  if (!rt.inventory.length) {
    say([{ speaker: 'narrator', voice: 'narrator', text: '* Ton sac d\'inventaire est vide.' }], onBack);
    return;
  }
  const choices: ChoiceItem[] = rt.inventory.map((it, idx) => ({
    label: `${it.name} (+${it.heal})`,
    onSelect: () => {
      rt.inventory.splice(idx, 1);
      healPlayer(it.heal);
      say([{ speaker: 'narrator', voice: 'narrator', text: it.msg }], onAfterItem);
    },
  }));
  if (choices.length < 4) choices.push({ label: '← Retour', onSelect: onBack });
  showChoices(choices, { header: '* OBJET — Choisis un consommable :' });
}
export function buildDefaultNonCombatCmds(returnToSceneMenu: () => void): CommandConfig {
  return {
    canFight: false,
    canAct: true,
    canItem: true,
    canMercy: true,
    mercyReady: false,
    onAct: () => returnToSceneMenu(),
    onItem: () => openItemMenu(returnToSceneMenu, returnToSceneMenu),
    onMercy: () => {
      playSfx('squeak', 0.4);
      if (rt.onReturnElevatorCb) rt.onReturnElevatorCb();
    },
  };
}
/**
 * Clôture fluide d'un étage : affiche le récapitulatif final puis referme
 * automatiquement les portes pour rembarquer dans l'ascenseur Hotland.
 */
export function askReturnToElevator(_currentEvent: ElevatorEvent, summaryLines: DialogueLine[]): void {
  const token = rt.runToken;
  setCinemaMode(false);
  rt.activeBubble = null;
  rt.canvasClickHandler = null;
  setActMeter(false);
  setNextBtnLabel('Étage suivant');
  const lines = summaryLines.length
    ? summaryLines
    : [{ speaker: 'narrator' as const, voice: 'narrator', text: '* Fin de l\'étage ! Retour vers la cabine de l\'ascenseur...' }];
  say(lines, () => {
    if (token !== rt.runToken || !rt.isOpen) return;
    window.setTimeout(() => {
      if (token !== rt.runToken || !rt.isOpen) return;
      if (rt.onReturnElevatorCb) rt.onReturnElevatorCb();
    }, 240);
  });
}
export function transitionTo(withEncounterFlash: boolean, onMidpoint: () => void): void {
  const token = rt.runToken;
  stopSmashAudio();
  clearTyping();
  rt.activeBubble = null;
  rt.activeSlash = null;
  rt.kineticPops = [];
  setCinemaMode(false);
  rt.canvasClickHandler = null;
  rt.uiMode = 'none';
  updateCmdButtons(null);
  rt.doorTarget = 1;
  playSfx('noise', 0.35);
  const waitClose = () => {
    if (token !== rt.runToken) return;
    if (rt.doorProgress < 0.99) {
      requestAnimationFrame(waitClose);
      return;
    }
    playSfx('bell', 0.45);
    window.setTimeout(() => {
      if (token !== rt.runToken) return;
      onMidpoint();
      if (withEncounterFlash) {
        rt.encounterFlash = 1.0;
        playSfx('noise', 0.42);
      }
      window.setTimeout(() => {
        if (token !== rt.runToken) return;
        rt.doorTarget = 0;
        spawnDoorSteam();
      }, withEncounterFlash ? 300 : 120);
    }, 220);
  };
  requestAnimationFrame(waitClose);
}
