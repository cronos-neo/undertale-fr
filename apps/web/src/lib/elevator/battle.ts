import { drawCentered, imgReady } from './assets.js';
import { playMusic, playSfx, stopMusic, stopSmashAudio } from './audio.js';
import { CW, CH, FONT_SANS, formatUtText } from './text.js';
import {
  addShake,
  buildDefaultNonCombatCmds,
  clearTyping,
  damagePlayer,
  rt,
  say,
  setActMeter,
  setCinemaMode,
  setPortrait,
  showChoices,
  snapCam,
  spawnFloatingText,
  updateCmdButtons,
} from './runtime.js';
import type { DodgeConfig, DodgePattern, ElevatorEvent, FightOptions, SoulMode } from './types.js';
interface Bullet {
  kind: 'blaster' | 'spear' | 'green_spear' | 'tiny_mett' | 'mini_heart' | 'bomb' | 'tear' | 'bone';
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  r?: number;
  dmg: number;
  angle?: number;
  waitUntil?: number;
  launched?: boolean;
  onLaunch?: () => void;
  needShield?: number;
  axis?: 'h' | 'v';
  born?: number;
  chargeMs?: number;
  fired?: boolean;
  shootable?: boolean;
}
export interface FightState {
  cursorX: number;
  dir: number;
  speed: number;
  locked: boolean;
  slashX: number;
  slashY: number;
  missText: boolean;
  enemyMaxHp: number;
  enemyHpBefore: number;
  resolve: (mult: number) => void;
}
export interface DodgeState {
  bx: number;
  by: number;
  bw: number;
  bh: number;
  hx: number;
  hy: number;
  soulMode: SoulMode;
  shieldDir: number;
  invulnUntil: number;
  lastShotAt: number;
  playerShots: { x: number; y: number; vy: number }[];
  pattern: DodgePattern;
  duration: number;
  startedAt: number;
  nextSpawnAt: number;
  spawnIdx: number;
  bullets: Bullet[];
  blockedCount: number;
  onShotHit: (() => void) | null;
  onDone: () => void;
}
export let fightState: FightState | null = null;
export let dodgeState: DodgeState | null = null;
export function clearCombatStates(): void {
  fightState = null;
  dodgeState = null;
}
export function drawBattleBox(ctx: CanvasRenderingContext2D, bx: number, by: number, bw: number, bh: number): void {
  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
  ctx.restore();
}
export function drawBattleGrid(ctx: CanvasRenderingContext2D, color = 'rgba(34, 197, 94, 0.24)'): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let x = -40; x <= CW + 40; x += 24) {
    ctx.beginPath(); ctx.moveTo(x, -40); ctx.lineTo(x, CH + 40); ctx.stroke();
  }
  for (let y = -40; y <= CH + 40; y += 24) {
    ctx.beginPath(); ctx.moveTo(-40, y); ctx.lineTo(CW + 40, y); ctx.stroke();
  }
  ctx.restore();
}
export function startFightMinigame(enemyName: string, onHit: (mult: number) => void, opts: FightOptions = {}): void {
  const token = rt.runToken;
  rt.uiMode = 'fight';
  rt.menuItems = [];
  updateCmdButtons(null);
  const body = document.getElementById('celev-box-body');
  if (body) body.innerHTML = `<p class="celev-dialogue-text">* Appuie sur [ESPACE] ou clique pour frapper ${enemyName}\u00A0!</p>`;
  setPortrait(null, false);
  fightState = {
    cursorX: 38,
    dir: 1,
    speed: opts.speed || 265,
    locked: false,
    slashX: opts.slashX ?? CW / 2,
    slashY: opts.slashY ?? 76,
    missText: Boolean(opts.miss),
    enemyMaxHp: opts.enemyMaxHp || 0,
    enemyHpBefore: opts.enemyHpBefore || 0,
    resolve: (mult) => {
      if (token !== rt.runToken) return;
      fightState = null;
      onHit(mult);
    },
  };
}
export function confirmFightStrike(): void {
  if (!fightState || fightState.locked) return;
  fightState.locked = true;
  const dist = Math.abs(fightState.cursorX - CW / 2);
  const mult = Math.max(0.25, 1 - dist / 120);
  playSfx('laz', 0.58);
  addShake(mult > 0.78 ? 7 : 3);
  const fs = fightState;
  const dmg = fs.missText ? 0 : Math.max(12, Math.round(95 * mult));
  rt.activeSlash = {
    x: fs.slashX,
    y: fs.slashY,
    startedAt: performance.now(),
    duration: 620,
    dmgLabel: fs.missText ? 'RATÉ' : `${dmg}`,
    dmgColor: fs.missText ? '#94a3b8' : mult > 0.85 ? '#facc15' : '#ef4444',
    enemyMaxHp: fs.enemyMaxHp,
    hpFrom: fs.enemyHpBefore,
    hpTo: Math.max(0, fs.enemyHpBefore - dmg),
  };
  if (!fs.missText) window.setTimeout(() => playSfx('hurt', 0.52), 210);
  window.setTimeout(() => { if (fightState) fightState.resolve(mult); }, 640);
}
export function startDodgePhase(config: DodgeConfig): void {
  const token = rt.runToken;
  rt.uiMode = 'dodge';
  rt.menuItems = [];
  updateCmdButtons(null);
  setPortrait(null, false);
  const body = document.getElementById('celev-box-body');
  if (body) body.innerHTML = `<p class="celev-dialogue-text">${formatUtText(config.caption || '* Esquive !', false, 'narrator')}</p>`;
  const bx = config.bx ?? (config.soulMode === 'green' ? 114 : 84);
  const by = config.by ?? (config.soulMode === 'green' ? 124 : 116);
  const bw = config.bw ?? (config.soulMode === 'green' ? 92 : 152);
  const bh = config.bh ?? (config.soulMode === 'green' ? 92 : 102);
  dodgeState = {
    bx, by, bw, bh,
    hx: bx + bw / 2, hy: by + bh / 2,
    soulMode: config.soulMode || 'red',
    shieldDir: 3,
    invulnUntil: 0,
    lastShotAt: 0,
    playerShots: [],
    pattern: config.pattern,
    duration: (config.durationSec || 6.0) * 1000,
    startedAt: performance.now(),
    nextSpawnAt: performance.now() + 280,
    spawnIdx: 0,
    bullets: [],
    blockedCount: 0,
    onShotHit: config.onShotHit || null,
    onDone: () => {
      if (token !== rt.runToken || rt.playerHp <= 0) return;
      const blocked = dodgeState?.blockedCount || 0;
      dodgeState = null;
      config.onDone(blocked);
    },
  };
}
export function fireYellowShot(): void {
  const d = dodgeState;
  if (!d || d.soulMode !== 'yellow') return;
  const now = performance.now();
  if (now - d.lastShotAt < 170) return;
  d.lastShotAt = now;
  playSfx('arrow', 0.34);
  d.playerShots.push({ x: d.hx, y: d.hy - 8, vy: -260 });
}
export function updateFight(dt: number): void {
  if (!fightState || fightState.locked) return;
  fightState.cursorX += fightState.dir * fightState.speed * dt;
  if (fightState.cursorX > CW - 40) { fightState.cursorX = CW - 40; fightState.dir = -1; }
  else if (fightState.cursorX < 40) { fightState.cursorX = 40; fightState.dir = 1; }
}
export function updateDodge(now: number, dt: number): void {
  const d = dodgeState;
  if (!d) return;
  if (d.soulMode === 'green') {
    if (rt.keys.up) d.shieldDir = 3;
    else if (rt.keys.right) d.shieldDir = 0;
    else if (rt.keys.down) d.shieldDir = 1;
    else if (rt.keys.left) d.shieldDir = 2;
    else if (rt.pointerInCanvas) {
      const ang = Math.atan2(rt.pointerCanvasY - d.hy, rt.pointerCanvasX - d.hx);
      if (Math.abs(ang) < Math.PI / 4) d.shieldDir = 0;
      else if (ang >= Math.PI / 4 && ang < 3 * Math.PI / 4) d.shieldDir = 1;
      else if (ang <= -Math.PI / 4 && ang > -3 * Math.PI / 4) d.shieldDir = 3;
      else d.shieldDir = 2;
    }
    if (now >= d.nextSpawnAt) {
      d.spawnIdx += 1;
      playSfx('arrow', 0.3);
      const dir = (d.spawnIdx + (d.spawnIdx % 3)) % 4;
      const dirs = [
        { x: d.hx + 128, y: d.hy, vx: -132, vy: 0, angle: Math.PI, needShield: 0 },
        { x: d.hx, y: d.hy + 128, vx: 0, vy: -132, angle: -Math.PI / 2, needShield: 1 },
        { x: d.hx - 128, y: d.hy, vx: 132, vy: 0, angle: 0, needShield: 2 },
        { x: d.hx, y: d.hy - 128, vx: 0, vy: 132, angle: Math.PI / 2, needShield: 3 },
      ];
      d.bullets.push({ ...dirs[dir], kind: 'green_spear', dmg: 3 });
      d.nextSpawnAt = now + 500;
    }
    const next: Bullet[] = [];
    for (const b of d.bullets) {
      b.x += (b.vx || 0) * dt;
      b.y += (b.vy || 0) * dt;
      const dist = Math.hypot(d.hx - b.x, d.hy - b.y);
      if (dist < 20 && dist >= 8 && d.shieldDir === b.needShield) {
        playSfx('squeak', 0.35);
        d.blockedCount += 1;
        spawnFloatingText('BLOQUÉ !', d.hx, d.hy - 26, '#38bdf8');
        continue;
      }
      if (dist < 8) {
        if (now >= d.invulnUntil) {
          d.invulnUntil = now + 750;
          damagePlayer(b.dmg);
          if (rt.playerHp <= 0) return;
        }
        continue;
      }
      if (dist < 170) next.push(b);
    }
    d.bullets = next;
    if (now - d.startedAt >= d.duration) d.onDone();
    return;
  }
  const speed = 118;
  let dx = (rt.keys.right ? 1 : 0) - (rt.keys.left ? 1 : 0);
  let dy = (rt.keys.down ? 1 : 0) - (rt.keys.up ? 1 : 0);
  if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
  if (dx !== 0 || dy !== 0) { d.hx += dx * speed * dt; d.hy += dy * speed * dt; }
  else if (rt.pointerInCanvas) {
    d.hx += (rt.pointerCanvasX - d.hx) * Math.min(1, dt * 16);
    d.hy += (rt.pointerCanvasY - d.hy) * Math.min(1, dt * 16);
  }
  d.hx = Math.max(d.bx + 9, Math.min(d.bx + d.bw - 9, d.hx));
  d.hy = Math.max(d.by + 9, Math.min(d.by + d.bh - 9, d.hy));
  if (d.soulMode === 'yellow' && rt.keys.fire) fireYellowShot();
  if (now >= d.nextSpawnAt) {
    d.spawnIdx += 1;
    const i = d.spawnIdx;
    if (d.pattern === 'undyne_spears') {
      playSfx('arrow', 0.35);
      const opts = [
        { x: d.bx - 16, y: d.hy, vx: 142, vy: 0, angle: 0 },
        { x: d.bx + d.bw + 16, y: d.hy, vx: -142, vy: 0, angle: Math.PI },
        { x: d.hx, y: d.by - 16, vx: 0, vy: 136, angle: Math.PI / 2 },
        { x: d.hx, y: d.by + d.bh + 16, vx: 0, vy: -136, angle: -Math.PI / 2 },
      ];
      d.bullets.push({ ...opts[i % 4], kind: 'spear', r: 7, dmg: 4, waitUntil: now + 360, onLaunch: () => playSfx('spear', 0.32) });
      d.nextSpawnAt = now + 480;
    } else if (d.pattern === 'mett_bombs' || d.pattern === 'mett_hearts' || d.pattern === 'mett_shoot') {
      const isShoot = d.pattern === 'mett_shoot';
      const kind = isShoot ? (i % 3 === 0 ? 'tiny_mett' : 'bomb') : d.pattern === 'mett_hearts' ? 'mini_heart' : 'bomb';
      d.bullets.push({
        kind, shootable: isShoot || kind === 'bomb',
        x: d.bx + 18 + ((i * 37) % (d.bw - 36)), y: d.by - 8,
        vx: Math.sin(i * 0.9) * (isShoot ? 16 : 24), vy: isShoot ? 52 : 70,
        r: kind === 'tiny_mett' ? 8 : 7, dmg: 3,
      });
      d.nextSpawnAt = now + (isShoot ? 430 : 410);
    } else if (d.pattern === 'ghost_tears' || d.pattern === 'wide_doors') {
      const fl = i % 2 === 0;
      d.bullets.push({ kind: 'tear', x: fl ? d.bx - 8 : d.bx + d.bw + 8, y: d.by + 14 + ((i * 29) % (d.bh - 28)), vx: fl ? 95 : -95, vy: 0, r: 6, dmg: 3 });
      d.nextSpawnAt = now + 420;
    } else {
      if (i % 2 === 0) {
        const axis = (i / 2) % 2 === 0 ? 'h' : 'v';
        d.bullets.push({ kind: 'blaster', axis, x: axis === 'v' ? d.bx + 24 + ((i * 39) % (d.bw - 48)) : d.bx - 22, y: axis === 'h' ? d.by + 20 + ((i * 31) % (d.bh - 40)) : d.by - 22, born: now, chargeMs: 740, fired: false, dmg: 5 });
      } else {
        const gy = d.by + 24 + Math.sin(i * 1.1) * 26 + 24;
        d.bullets.push({ kind: 'bone', x: d.bx - 8, y: gy - 26, vx: 86, vy: 0, r: 6, dmg: 3 });
        d.bullets.push({ kind: 'bone', x: d.bx - 8, y: gy + 26, vx: 86, vy: 0, r: 6, dmg: 3 });
      }
      d.nextSpawnAt = now + 680;
    }
  }
  if (d.playerShots.length) {
    const nextShots: { x: number; y: number; vy: number }[] = [];
    for (const s of d.playerShots) {
      s.y += s.vy * dt;
      let hit = false;
      for (let bi = d.bullets.length - 1; bi >= 0; bi--) {
        const tb = d.bullets[bi];
        if (tb.shootable && Math.hypot(s.x - tb.x, s.y - tb.y) < (tb.r || 8) + 5) {
          hit = true;
          d.bullets.splice(bi, 1);
          d.blockedCount += 1;
          playSfx('squeak', 0.42);
          spawnFloatingText('+250', tb.x, tb.y - 6, '#facc15');
          if (d.onShotHit) d.onShotHit();
          break;
        }
      }
      if (!hit && s.y > d.by - 20) nextShots.push(s);
    }
    d.playerShots = nextShots;
  }
  const nextBullets: Bullet[] = [];
  for (const b of d.bullets) {
    if (b.kind === 'blaster') {
      const born = b.born || now;
      const chargeMs = b.chargeMs || 740;
      if (now - born > chargeMs && !b.fired) { b.fired = true; playSfx('laz', 0.48); addShake(4); }
      if (b.fired && ((b.axis === 'h' && Math.abs(d.hy - b.y) < 11) || (b.axis === 'v' && Math.abs(d.hx - b.x) < 11))) {
        if (now >= d.invulnUntil) { d.invulnUntil = now + 900; damagePlayer(b.dmg); if (rt.playerHp <= 0) return; }
      }
      if (now - born < chargeMs + 500) nextBullets.push(b);
      continue;
    }
    if (b.waitUntil && now < b.waitUntil) { nextBullets.push(b); continue; }
    if (b.onLaunch && !b.launched) { b.launched = true; b.onLaunch(); }
    b.x += (b.vx || 0) * dt;
    b.y += (b.vy || 0) * dt;
    if (Math.hypot(d.hx - b.x, d.hy - b.y) < (b.r || 6) + 4) {
      if (now >= d.invulnUntil) { d.invulnUntil = now + 880; damagePlayer(b.dmg); if (rt.playerHp <= 0) return; }
    }
    if (b.x > -40 && b.x < CW + 40 && b.y > -40 && b.y < CH + 40) nextBullets.push(b);
  }
  d.bullets = nextBullets;
  if (now - d.startedAt >= d.duration) d.onDone();
}
export function drawDodgeArena(ctx: CanvasRenderingContext2D, now: number): void {
  const d = dodgeState;
  if (!d) return;
  drawBattleBox(ctx, d.bx, d.by, d.bw, d.bh);
  for (const s of d.playerShots) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(Math.round(s.x - 1.5), Math.round(s.y - 5), 3, 10);
  }
  for (const b of d.bullets) {
    ctx.save();
    if (b.kind === 'blaster') {
      const charging = !b.fired;
      ctx.globalAlpha = charging ? 0.45 : 0.95;
      ctx.fillStyle = charging ? '#38bdf8' : '#ffffff';
      if (b.axis === 'h') ctx.fillRect(d.bx + 2, b.y - (charging ? 2 : 9), d.bw - 4, charging ? 4 : 18);
      else ctx.fillRect(b.x - (charging ? 2 : 9), d.by + 2, charging ? 4 : 18, d.bh - 4);
      drawCentered(ctx, charging ? 'blaster0' : 'blaster4', b.x, b.y, 0.72);
    } else if (b.kind === 'spear' || b.kind === 'green_spear') {
      if (b.waitUntil && now < b.waitUntil) {
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)'; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + (b.vx || 0) * 1.4, b.y + (b.vy || 0) * 1.4); ctx.stroke();
      } else {
        ctx.translate(b.x, b.y); ctx.rotate(b.angle || 0);
        ctx.fillStyle = b.kind === 'green_spear' ? '#38bdf8' : '#ffffff';
        ctx.fillRect(-10, -2, 16, 4);
        ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(3, -5); ctx.lineTo(3, 5); ctx.closePath(); ctx.fill();
      }
    } else if (b.kind === 'tiny_mett') {
      const frame = ['tinyMett0', 'tinyMett1', 'tinyMett2'][Math.floor(now / 130) % 3];
      drawCentered(ctx, frame, b.x, b.y, 0.9);
    } else if (b.kind === 'bomb') {
      const frame = Math.floor(now / 140) % 2 ? 'plusBomb1' : 'plusBomb0';
      drawCentered(ctx, frame, b.x, b.y, 0.65);
    } else if (b.kind === 'mini_heart') {
      const frame = Math.floor(now / 160) % 2 ? 'mettHeart1' : 'mettHeart0';
      drawCentered(ctx, frame, b.x, b.y, 0.56);
    } else if (b.kind === 'tear') {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(b.x, b.y, 4.2, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'bone') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(b.x - 3, b.y - 8, 6, 16);
      ctx.fillRect(b.x - 5, b.y - 9, 10, 4); ctx.fillRect(b.x - 5, b.y + 5, 10, 4);
    }
    ctx.restore();
  }
  if (d.soulMode === 'green') {
    ctx.save(); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    const ang = [0, Math.PI / 2, Math.PI, -Math.PI / 2][d.shieldDir] || 0;
    ctx.beginPath(); ctx.arc(d.hx, d.hy, 16, ang - 0.85, ang + 0.85); ctx.stroke(); ctx.restore();
  }
  const blinking = now < d.invulnUntil && Math.floor(now / 70) % 2 === 0;
  if (!blinking) {
    const sprKey = d.soulMode === 'green' ? 'heartGreen' : d.soulMode === 'yellow' ? 'heartYellow' : 'heart';
    drawCentered(ctx, sprKey, d.hx, d.hy, 1);
  }
}
export function drawFightArena(ctx: CanvasRenderingContext2D, now: number): void {
  if (!fightState) return;
  const bx = 30, by = 136, bw = 260, bh = 80;
  drawBattleBox(ctx, bx, by, bw, bh);
  const reticle = imgReady('targetReticle');
  if (reticle) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(reticle, bx + 6, by + 6, bw - 12, bh - 12);
    ctx.restore();
  }
  const cIm = imgReady(fightState.locked && Math.floor(now / 65) % 2 === 0 ? 'targetChoice1' : 'targetChoice0');
  if (cIm) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cIm, Math.round(fightState.cursorX - 5), by + 5, 10, bh - 10);
    ctx.restore();
  }
}
export function triggerGameOver(getEventById: (id: string) => ElevatorEvent | undefined, openDest: () => void, closeFn: () => void): void {
  rt.runToken += 1;
  const token = rt.runToken;
  clearTyping();
  clearCombatStates();
  rt.smashOverlay = null;
  rt.activeBubble = null;
  rt.activeSlash = null;
  rt.kineticPops = [];
  setCinemaMode(false);
  stopSmashAudio();
  rt.canvasClickHandler = null;
  rt.uiMode = 'gameover';
  updateCmdButtons(null);
  setActMeter(false);
  setPortrait(null, false);
  snapCam(160, 120, 1, 0, 1);
  stopMusic();
  const body = document.getElementById('celev-box-body');
  if (body) body.innerHTML = '';
  const startedAt = performance.now();
  let cracked = false;
  let shattered = false;
  const shards: { x: number; y: number; vx: number; vy: number }[] = [];
  rt.sceneRenderer = (c, now, dt) => {
    c.fillStyle = '#000000'; c.fillRect(0, 0, CW, CH);
    const elapsed = now - startedAt;
    if (elapsed < 900) drawCentered(c, 'heart', CW / 2 + (Math.random() - 0.5) * 3, 128 + (Math.random() - 0.5) * 3, 1.3);
    else if (elapsed < 1650) {
      if (!cracked) { cracked = true; playSfx('break1', 0.65); }
      drawCentered(c, 'heartBreak', CW / 2, 128, 1.3);
    } else {
      if (!shattered) {
        shattered = true;
        playSfx('break2', 0.72);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.3;
          shards.push({ x: CW / 2, y: 128, vx: Math.cos(a) * 65, vy: Math.sin(a) * 55 - 35 });
        }
        playMusic('gameover', true);
      }
      for (const s of shards) {
        s.vy += 120 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        c.fillStyle = '#ef4444'; c.fillRect(Math.round(s.x - 3), Math.round(s.y - 3), 6, 6);
      }
      const ta = Math.min(1, Math.max(0, (elapsed - 1900) / 800));
      if (ta > 0) {
        c.save(); c.globalAlpha = ta; c.fillStyle = '#ffffff'; c.font = `bold 34px ${FONT_SANS}`;
        c.textAlign = 'center'; c.fillText('GAME OVER', CW / 2, 118); c.restore();
      }
    }
  };
  window.setTimeout(() => {
    if (token !== rt.runToken || !rt.isOpen) return;
    say([{ speaker: 'asgore', voice: 'asgore', text: '* Tu ne peux pas renoncer...\n* Reste déterminé !' }], () => {
      showChoices([
        { label: 'Réessayer', spareReady: true, onSelect: () => { rt.playerHp = 20; if (rt.onRestartCb) rt.onRestartCb(rt.lastPlayableEvent || getEventById('autant') || null); } },
        { label: 'Panneau Destinations', onSelect: () => { rt.playerHp = 20; openDest(); } },
        { label: 'Quitter les Crédits', onSelect: closeFn },
      ], { header: '* REPRENDRE LA PARTIE :', cmdConfig: buildDefaultNonCombatCmds(openDest) });
    });
  }, 2500);
}
