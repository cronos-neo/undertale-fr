import { drawCentered, drawSprite } from '../assets.js';
import { playDexterMeme, playMusic, playSfx, stopDexterAudio, stopMusic } from '../audio.js';
import { startDodgePhase, startFightMinigame } from '../battle.js';
import { CW, CH, FONT_SANS } from '../text.js';
import {
  addShake,
  askReturnToElevator,
  buildDefaultNonCombatCmds,
  createActor,
  damagePlayer,
  getActorSprite,
  healPlayer,
  moveActor,
  openItemMenu,
  rt,
  say,
  setActMeter,
  setCam,
  setCinemaMode,
  showChoices,
  showCommandIdle,
  snapCam,
  updateActor,
} from '../runtime.js';
import type { ElevatorEvent } from '../types.js';

function drawPanoramicCorridor(c: CanvasRenderingContext2D, shift: number): void {
  drawSprite(c, 'judgementHall', -shift, 0, 600, CH);
}

function drawCorridorPillars(c: CanvasRenderingContext2D, shift: number): void {
  drawSprite(c, 'pillarFg', Math.round(4 - shift * 0.65), 0, 56, CH);
  drawSprite(c, 'pillarFg', Math.round(326 - shift * 0.65), 0, 56, CH);
}

export function runCorridorJudgmentScene(token: number, ev: ElevatorEvent): void {
  playMusic('judgement', true);
  snapCam(160, 120, 1.0, 0, 1);
  const frisk = createActor(44, 146, 'friskR', 2);
  const sans = createActor(246, 142, 'sansD', 4);
  moveActor(frisk, 108, 146, 46, 'friskR');
  let sansPose: 'normal' | 'shrug' | 'trombone' | 'blueeye' = 'normal';
  let stageMode: 'corridor' | 'buttons' = 'corridor';
  let dexterFlash = false;
  let btnL = false;
  let btnR = false;

  rt.sceneRenderer = (c, now, dt) => {
    updateActor(frisk, dt);
    updateActor(sans, dt);
    const shift = Math.min(80, Math.max(0, (frisk.x - 44) * 0.8));
    drawPanoramicCorridor(c, shift);
    drawCentered(c, getActorSprite(frisk, 'friskR0'), frisk.x, frisk.y, 1.24);
    const sansSpr =
      sansPose === 'shrug'
        ? 'sansShrug'
        : sansPose === 'trombone'
          ? Math.floor(now / 260) % 2 ? 'sansTrombone1' : 'sansTrombone0'
          : getActorSprite(sans, 'sansD0');
    drawCentered(c, sansSpr, sans.x, sans.y, 1.25);
    drawCorridorPillars(c, shift);

    if (sansPose === 'blueeye') {
      c.fillStyle = dexterFlash ? 'rgba(10, 4, 8, 0.88)' : 'rgba(2, 6, 23, 0.82)';
      c.fillRect(-40, -40, CW + 80, CH + 80);
      drawCentered(c, 'sansbLegs', 160, 111, 1.25);
      drawCentered(c, 'sansbTorso', 160, 86, 1.25);
      drawCentered(c, dexterFlash ? 'sansbFace0' : Math.floor(now / 90) % 2 ? 'sansbBlueEye0' : 'sansbBlueEye1', 160, 56, 1.25);
      if (dexterFlash) {
        c.fillStyle = '#000000'; c.fillRect(14, 142, CW - 28, 34);
        c.strokeStyle = '#ef4444'; c.lineWidth = 1.5; c.strokeRect(14, 142, CW - 28, 34);
        c.fillStyle = '#ffffff'; c.font = `bold 8.5px ${FONT_SANS}`; c.textAlign = 'center';
        c.fillText('QUAND TU SAIS QU\'IL PLANQUE', CW / 2, 156);
        c.fillStyle = '#f87171';
        c.fillText('DU KETCHUP SOUS SON BLOUSON...', CW / 2, 170);
      }
    }

    if (stageMode === 'buttons') {
      c.fillStyle = '#090d16'; c.fillRect(82, 166, 156, 48);
      c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.strokeRect(82, 166, 156, 48);
      c.fillStyle = btnL ? '#991b1b' : '#ef4444'; c.fillRect(94, btnL ? 180 : 175, 58, 22); c.strokeRect(94, btnL ? 180 : 175, 58, 22);
      c.fillStyle = '#ffffff'; c.font = `10px ${FONT_SANS}`; c.textAlign = 'center'; c.fillText('AMOUR', 123, btnL ? 195 : 190);
      c.fillStyle = btnR ? '#991b1b' : '#ef4444'; c.fillRect(168, btnR ? 180 : 175, 58, 22); c.strokeRect(168, btnR ? 180 : 175, 58, 22);
      c.fillStyle = '#ffffff'; c.fillText('L.O.V.E', 197, btnR ? 195 : 190);
    }
  };

  const actOutro = () => {
    if (token !== rt.runToken) return;
    sansPose = 'blueeye';
    dexterFlash = true;
    stopMusic();
    playDexterMeme();
    setCinemaMode(false);
    setCam(160, 108, 1.12, 0, 1, 5.5);
    say(
      [
        { speaker: 'sans', portrait: 'faceSansNoEyes', voice: 'sans', text: '* ...attends deux secondes.\n* me regarde pas avec ces yeux innocents.' },
        {
          speaker: 'sans',
          portrait: 'faceSansWink',
          voice: 'sans',
          text: '* ok j\'ai rien dit. t\'aurais dû voir ta tête pendant le suspense.',
          onShow: () => {
            stopDexterAudio();
            dexterFlash = false;
            sansPose = 'trombone';
            playSfx('victory', 0.55);
            playMusic('sansChill', true);
            setCam(160, 120, 1.0, 0, 1, 4);
          },
        },
      ],
      () =>
        askReturnToElevator(ev, [
          { speaker: 'narrator', voice: 'narrator', text: '* Sans range son trombone et repart faire sa sieste chez Grillby\'s. (+1 600 Audimat)' },
        ])
    );
  };

  const openDilemma = () => {
    if (token !== rt.runToken) return;
    stageMode = 'buttons';
    setCam(160, 134, 1.24, 0, 1, 4.5);
    const pick = (k: 'A' | 'B' | 'C') => {
      if (k === 'A') { btnL = true; playSfx('bell', 0.5); sansPose = 'shrug'; }
      else if (k === 'B') { btnR = true; damagePlayer(3); if (rt.playerHp > 0) void 0; else return; }
      else { playSfx('save', 0.6); healPlayer(2); sansPose = 'trombone'; }
      rt.totalAudimat += 1600;
      stageMode = 'corridor';
      say([{ speaker: 'sans', portrait: 'faceSansWink', voice: 'sans', text: k === 'B' ? '* aïe. le L.O.V.E finit toujours par mordre, gamin.' : '* intéressant... laisse-moi vérifier un détail.' }], actOutro);
    };
    rt.canvasClickHandler = (cx, cy) => {
      if (stageMode === 'buttons' && cy >= 165 && cy <= 212) {
        if (cx >= 88 && cx <= 156) pick('A');
        else if (cx >= 164 && cx <= 232) pick('B');
      }
    };
    showChoices(
      [
        { label: 'Appuyer : AMOUR (Clémence)', spareReady: true, onSelect: () => pick('A') },
        { label: 'Appuyer : L.O.V.E', onSelect: () => pick('B') },
        { label: 'Proposer un hot-dog', onSelect: () => pick('C') },
      ],
      { header: '* LE VERDICT — Que représente ton voyage ?', cmdConfig: buildDefaultNonCombatCmds(openDilemma) }
    );
  };

  say(
    [
      { speaker: 'narrator', voice: 'narrator', text: '* La lumière dorée du Last Corridor baigne les dalles.' },
      { speaker: 'sans', portrait: 'faceSans', voice: 'sans', text: '* heya.\n* t\'as encore débarqué directement depuis l\'ascenseur de service ?', onShow: () => { moveActor(sans, 212, 142, 62, 'sansD'); playMusic('sansChill', true); } },
      { speaker: 'sans', portrait: 'faceSansWink', voice: 'sans', text: '* c\'est donc l\'heure du bilan. choisis ton bouton sans cligner des yeux.', onShow: () => { sansPose = 'shrug'; } },
    ],
    openDilemma
  );
}

export function runRareSansBattle(token: number, ev: ElevatorEvent): void {
  playMusic('judgement', true);
  let stage: 'corridor' | 'battle' = 'corridor';
  let chill = 0;
  let eyeGlow = true;
  const sans = createActor(246, 142, 'sansD', 4);
  moveActor(sans, 200, 142, 62);
  snapCam(160, 120, 1.0, 0, 1);

  rt.sceneRenderer = (c, now, dt) => {
    updateActor(sans, dt);
    if (stage === 'corridor') {
      drawPanoramicCorridor(c, 40);
      drawCentered(c, 'friskR0', 104, 146, 1.25);
      drawCentered(c, getActorSprite(sans, 'sansD0'), sans.x, 142, 1.25);
      drawCorridorPillars(c, 40);
    } else {
      c.fillStyle = '#000000'; c.fillRect(-40, -40, CW + 80, CH + 80);
      drawCentered(c, 'sansbLegs', 160, 111, 1.15);
      drawCentered(c, 'sansbTorso', 160, 86, 1.15);
      drawCentered(c, eyeGlow ? (Math.floor(now / 90) % 2 ? 'sansbBlueEye0' : 'sansbBlueEye1') : 'sansbFace0', 160, 56, 1.15);
    }
  };

  const enemyTurn = () => {
    if (token !== rt.runToken) return;
    eyeGlow = true;
    rt.activeBubble = { speaker: 'sans', bubbleKey: 'blconWideR', x: 188, y: 16, w: 122, h: 48, text: 'prêt pour un\nsale quart d\'heure ?' };
    snapCam(160, 120, 1.0, 0, 1);
    startDodgePhase({
      pattern: 'sans_blasters',
      durationSec: 6.2,
      caption: '* MEGALOVANIA ! Esquive os et blasters !',
      onDone: () => { rt.activeBubble = null; playerTurn(); },
    });
  };

  const playerTurn = () => {
    if (token !== rt.runToken) return;
    eyeGlow = false;
    const spareOk = chill >= 100;
    setActMeter(true, 'HUMOUR', chill, `${Math.min(100, chill)}%`);
    snapCam(160, 112, 1.08, 0, 1);
    showCommandIdle(
      spareOk ? '* sans baille. choisis [ CLÉMENCE ] avant qu\'il s\'endorme !' : '* sans attend les mains dans les poches.',
      {
        canFight: true,
        canAct: true,
        canItem: true,
        canMercy: true,
        mercyReady: spareOk,
        onFight: () =>
          startFightMinigame(
            'SANS',
            () => { say([{ speaker: 'sans', portrait: 'faceSansWink', voice: 'sans', text: '* quoi ? tu pensais vraiment que j\'allais rester immobile ?' }], enemyTurn); },
            { miss: true, slashX: 160, slashY: 66 }
          ),
        onAct: () =>
          showChoices(
            [
              { label: 'Raconter une blague (+50%)', onSelect: () => { chill = Math.min(100, chill + 50); say([{ speaker: 'sans', portrait: 'faceSansWink', voice: 'sans', text: '* heh. celle-là était pas mal.' }], enemyTurn); } },
              { label: 'Offrir du ketchup (+55%)', onSelect: () => { chill = Math.min(100, chill + 55); say([{ speaker: 'sans', portrait: 'faceSans', voice: 'sans', text: '* du ketchup ? ok, t\'as gagné un sursis.' }], enemyTurn); } },
              { label: '← Retour', onSelect: playerTurn },
            ],
            { header: '* SANS — Actions :' }
          ),
        onItem: () => openItemMenu(enemyTurn, playerTurn),
        onMercy: () => {
          if (spareOk) {
            playSfx('victory', 0.65); rt.totalAudimat += 2600; setActMeter(false);
            askReturnToElevator(ev, [{ speaker: 'sans', portrait: 'faceSansWink', voice: 'sans', text: '* allez file. passe le bonjour à flowey dans l\'ascenseur.' }]);
          } else {
            say([{ speaker: 'sans', portrait: 'faceSansNoEyes', voice: 'sans', text: '* fais-moi rire d\'abord.' }], enemyTurn);
          }
        },
      }
    );
  };

  say(
    [
      { speaker: 'sans', portrait: 'faceSansNoEyes', voice: 'sans', text: '* il fait beau dehors...\n* les oiseaux chantent, les fleurs éclosent...' },
      {
        speaker: 'sans',
        portrait: 'faceSansWink',
        voice: 'sans',
        text: '* dommage que t\'aies tiré ce combat.',
        onShow: () => { stage = 'battle'; playMusic('megalovania', true); rt.encounterFlash = 0.9; addShake(7); },
      },
    ],
    playerTurn
  );
}
