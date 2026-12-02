import { drawCentered, drawSprite } from '../assets.js';
import { playMusic, playSfx } from '../audio.js';
import { drawBattleGrid, startDodgePhase, startFightMinigame } from '../battle.js';
import { CW, CH, FONT_SANS } from '../text.js';
import {
  askReturnToElevator,
  createActor,
  getActorSprite,
  moveActor,
  openItemMenu,
  popText,
  rt,
  say,
  setActMeter,
  setCinemaMode,
  showChoices,
  showCommandIdle,
  snapCam,
  updateActor,
} from '../runtime.js';
import type { ElevatorEvent } from '../types.js';
export function runUndyneScene(token: number, ev: ElevatorEvent): void {
  playMusic('undynePre', true);
  let stage: 'cavern' | 'battle' = 'cavern';
  let respect = 0;
  let undyneHp = 110;
  let turnNum = 0;
  const undyne = createActor(268, 134, 'undyneD', 4);
  moveActor(undyne, 188, 134, 56);
  setCinemaMode(true);
  snapCam(160, 120, 1.04, 0, 1);
  rt.sceneRenderer = (c, now, dt) => {
    updateActor(undyne, dt);
    if (stage === 'cavern') {
      drawSprite(c, 'waterfallBridge', 0, 0, CW, CH);
      // Lueur des Fleurs Écho sur l'eau sombre de Waterfall
      const glow = 0.25 + Math.sin(now / 420) * 0.1;
      c.fillStyle = `rgba(56, 189, 248, ${glow})`;
      c.beginPath(); c.arc(54, 158, 9, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(268, 152, 9, 0, Math.PI * 2); c.fill();
      drawCentered(c, 'friskR0', 98, 136, 1.25);
      drawCentered(c, getActorSprite(undyne, 'undyneD0'), undyne.x, undyne.y, 1.28);
    } else {
      c.fillStyle = '#000000'; c.fillRect(-40, -40, CW + 80, CH + 80);
      drawBattleGrid(c, 'rgba(34, 197, 94, 0.28)');
      const hit = now < rt.hitFlashUntil;
      if (!hit || Math.floor(now / 40) % 2 === 0) {
        drawCentered(c, `undyneB${1 + (Math.floor(now / 190) % 5)}`, 154, 64, 0.50);
      }
    }
  };
  const enemyTurn = () => {
    if (token !== rt.runToken) return;
    turnNum += 1;
    const useGreen = turnNum !== 3;
    const quips = [
      'NGAHHH ! PROUVE QUE TU\nTIENS DEBOUT DEVANT MOI !',
      'PLUS VITE ! ENCAISSE\nLA GARDE ROYALE !',
      'L\'ÂME ROUGE ! ESQUIVE\nMES LANCES SUR LE PONT !',
    ];
    rt.activeBubble = { speaker: 'undyne', bubbleKey: 'blconWideR', x: 192, y: 12, w: 124, h: 48, text: quips[(turnNum - 1) % quips.length] };
    snapCam(160, 120, 1.0, 0, 1);
    startDodgePhase({
      soulMode: useGreen ? 'green' : 'red',
      pattern: useGreen ? 'green_shield' : 'undyne_spears',
      durationSec: 6.4,
      caption: useGreen ? '* ÂME VERTE ! Oriente ton bouclier (Flèches ou souris) !' : '* LANCES ROUGES ! Esquive les assauts !',
      onDone: (blocked) => {
        rt.activeBubble = null;
        if (blocked > 0) {
          respect = Math.min(100, respect + blocked * 6);
          setActMeter(true, 'RESPECT', respect, `${respect}%`);
        }
        playerTurn();
      },
    });
  };
  const playerTurn = () => {
    if (token !== rt.runToken) return;
    const spareOk = respect >= 100 || undyneHp <= 0;
    setActMeter(true, 'RESPECT', respect, `${Math.min(100, respect)}%`);
    snapCam(160, 110, 1.12, 0, 1);
    showCommandIdle(
      spareOk ? '* Undyne abaisse sa lance.\n* Sélectionne [ CLÉMENCE ] !' : '* Undyne frappe son armure.\n* Les cavités de Waterfall résonnent.',
      {
        canFight: true,
        canAct: true,
        canItem: true,
        canMercy: true,
        mercyReady: spareOk,
        onFight: () =>
          startFightMinigame(
            'UNDYNE',
            (mult) => {
              const dmg = Math.max(12, Math.round(36 * mult));
              undyneHp = Math.max(0, undyneHp - dmg);
              respect = Math.min(100, respect + 25);
              rt.hitFlashUntil = performance.now() + 260;
              say([{ speaker: 'undyne', portrait: 'faceUndyne2', voice: 'undyne', text: '* NGAHHH !! TU NE MANQUES PAS DE COURAGE, HUMAIN !' }], enemyTurn);
            },
            { slashX: 154, slashY: 64, enemyMaxHp: 110, enemyHpBefore: undyneHp }
          ),
        onAct: () =>
          showChoices(
            [
              { label: 'Expliquer l\'arrivée (+30%)', onSelect: () => { respect = Math.min(100, respect + 30); say([{ speaker: 'undyne', portrait: 'faceUndyne2', voice: 'undyne', text: '* UN ASCENSEUR FOU ? PEU IMPORTE, PROUVE TA VALEUR !' }], enemyTurn); } },
              { label: 'Tenir bon (+36%)', onSelect: () => { respect = Math.min(100, respect + 36); say([{ speaker: 'undyne', portrait: 'faceUndyne2', voice: 'undyne', text: '* PAS UN PAS EN ARRIÈRE ? BIEN JOUÉ !' }], enemyTurn); } },
              { label: 'Mentionner Alphys (+45%)', spareReady: true, onSelect: () => { respect = Math.min(100, respect + 45); say([{ speaker: 'undyne', portrait: 'faceUndyne0', voice: 'undyne', text: '* QUOI ?! ALPHYS T\'A PRÊTÉ SA COLLECTION DE MANGAS MEW MEW ?!' }], enemyTurn); } },
              { label: '← Retour', onSelect: playerTurn },
            ],
            { header: '* UNDYNE — Actions :' }
          ),
        onItem: () => openItemMenu(enemyTurn, playerTurn),
        onMercy: () => {
          if (spareOk) {
            playSfx('victory', 0.65); rt.totalAudimat += 2400; setActMeter(false);
            askReturnToElevator(ev, [{ speaker: 'undyne', portrait: 'faceUndyne0', voice: 'undyne', text: '* NGAHHH ! TU AS GAGNÉ MON RESPECT ! JE TE LAISSE REMONTER !' }]);
          } else {
            say([{ speaker: 'undyne', portrait: 'faceUndyne2', voice: 'undyne', text: '* MONTRE-MOI TA DÉTERMINATION À 100% D\'ABORD !' }], enemyTurn);
          }
        },
      }
    );
  };
  say(
    [
      { speaker: 'narrator', voice: 'narrator', text: '* Les Fleurs Écho murmurent d\'anciennes répliques oubliées sur le pont de Waterfall...' },
      { speaker: 'undyne', portrait: 'faceUndyne0', voice: 'undyne', text: '* HALTE ! ALPHYS M\'A SIGNALÉ UNE SIGNATURE INCONNUE DANS CET ASCENSEUR !' },
      {
        speaker: 'undyne',
        portrait: 'faceUndyne2',
        voice: 'undyne',
        text: '* EN GARDE, HUMAIN !! MONTRE-MOI CE QUE VAUT TA DÉTERMINATION !',
        onShow: () => {
          setCinemaMode(false); stage = 'battle'; playMusic('undyne', true);
          popText('EN GARDE !', { y: 118, size: 28, color: '#ef4444', font: FONT_SANS, sfx: 'spear', shake: 8, life: 1300 });
        },
      },
    ],
    playerTurn
  );
}
