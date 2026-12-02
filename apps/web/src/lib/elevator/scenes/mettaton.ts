import { drawCentered, drawMirrored, drawSprite, imgReady } from '../assets.js';
import { playMusic, playSfx } from '../audio.js';
import { drawBattleGrid, startDodgePhase, startFightMinigame } from '../battle.js';
import { CW, CH, FONT_SANS } from '../text.js';
import {
  askReturnToElevator,
  healPlayer,
  openItemMenu,
  popText,
  rt,
  say,
  setActMeter,
  setCinemaMode,
  showChoices,
  showCommandIdle,
  snapCam,
} from '../runtime.js';
import type { ElevatorEvent } from '../types.js';

export function runMettatonScene(token: number, ev: ElevatorEvent): void {
  playMusic('mttTv', true);
  snapCam(160, 120, 1.0, 0, 1);

  let form: 'box' | 'ex' = 'box';
  let audimat = 7500;
  const targetAudimat = 12500;
  let mettHp = 320;
  const mettMaxHp = 320;
  let noArms = false;
  let poseIdx = 0;
  let turnCount = 0;

  const sparks: { x: number; y: number; vx: number; vy: number; color: string; born: number }[] = [];
  const burstFireworks = () => {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      sparks.push({
        x: 160,
        y: 66,
        vx: Math.cos(a) * (42 + Math.random() * 68),
        vy: Math.sin(a) * (42 + Math.random() * 68),
        color: i % 2 ? '#f472b6' : '#facc15',
        born: performance.now(),
      });
    }
  };

  rt.sceneRenderer = (c, now, dt) => {
    c.fillStyle = '#05010a';
    c.fillRect(-40, -40, CW + 80, CH + 80);

    if (form === 'ex') {
      // Décors officiels spr_mettbg_part1..4 assemblés bord à bord (322x160)
      drawSprite(c, 'mettBg1', -1, 0, 94, 160);
      drawSprite(c, 'mettBg2', 93, 0, 129, 48);
      drawSprite(c, 'mettBg3', 93, 48, 129, 113);
      drawSprite(c, 'mettBg4', 222, 0, 99, 160);
      drawBattleGrid(c, 'rgba(236, 72, 153, 0.14)');

      // Boule à facettes officielle + faisceaux animés
      const discoKey = `discoBall${Math.floor(now / 150) % 4}`;
      c.fillStyle = '#475569';
      c.fillRect(46, 0, 2, 10);
      drawSprite(c, discoKey, 32, 6, 30, 37);

      const sw = Math.sin(now / 390) * 58;
      c.fillStyle = 'rgba(236, 72, 153, 0.12)';
      c.beginPath(); c.moveTo(47, 26); c.lineTo(100 + sw, 160); c.lineTo(188 + sw, 160); c.closePath(); c.fill();

      // Compteur d'AUDIMAT rétro intégré dans l'écran TV de scène (haut gauche)
      const pct = Math.max(0, Math.min(1, (audimat - 7500) / (targetAudimat - 7500)));
      c.fillStyle = 'rgba(6, 4, 14, 0.9)';
      c.fillRect(8, 48, 66, 38);
      c.strokeStyle = audimat >= targetAudimat ? '#facc15' : '#ec4899';
      c.lineWidth = 1.5;
      c.strokeRect(8, 48, 66, 38);
      c.fillStyle = '#f9a8d4';
      c.font = `bold 7px ${FONT_SANS}`;
      c.textAlign = 'left';
      c.fillText('AUDIMAT', 13, 59);
      c.fillStyle = '#ffffff';
      c.font = `bold 10px ${FONT_SANS}`;
      c.fillText(`${audimat}`, 13, 72);
      c.fillStyle = '#1e1b4b';
      c.fillRect(13, 76, 56, 5);
      c.fillStyle = audimat >= targetAudimat ? '#facc15' : '#f472b6';
      c.fillRect(13, 76, Math.round(56 * pct), 5);

      const hit = now < rt.hitFlashUntil;
      const beat = Math.floor(now / 320) % 2;
      const swayX = Math.sin(now / 450) * 3;
      const bobY = Math.sin(now / 225) * 1.5;
      // Décale légèrement Mettaton à gauche uniquement s'il y a une bulle à droite pour éviter tout chevauchement
      const baseCx = rt.activeBubble ? 124 : 158;
      const cx = Math.round(baseCx + swayX);
      const upperTop = Math.round(23 + bobY);
      const hipY = upperTop + 56;

      if (!hit || Math.floor(now / 45) % 2 === 0) {
        // 1. Jambes authentiques ancrées directement sous le bassin (pieds posés sur le tapis de scène)
        const activePose = (poseIdx + beat) % 2;
        if (activePose === 0) {
          drawSprite(c, 'mettLeg3', cx - 12, hipY);
          drawSprite(c, 'mettLeg5', cx + 1, hipY + 3);
        } else {
          drawMirrored(c, 'mettLeg5', cx - 1, hipY + 3);
          drawSprite(c, 'mettLeg3', cx + 2, hipY);
        }

        // 2. Bras articulés fixés aux épaulettes (disparaissent en phase 2 sans bras)
        if (!noArms) {
          const armKey = beat ? 'mettArm2' : 'mettArm1';
          const armW = imgReady(armKey)?.naturalWidth || 40;
          drawSprite(c, armKey, cx - 14 - armW + 10, upperTop + 26);
          drawMirrored(c, armKey, cx + 14 + armW - 10, upperTop + 26);
        }

        // 3. Torse officiel 74x68 + cœur lumineux sur la poitrine
        const upperKey = hit ? 'mettUpper0' : `mettUpper${Math.floor(now / 240) % 3}`;
        drawSprite(c, upperKey, cx - 37, upperTop);
        drawCentered(c, noArms ? 'mettUpperHeartBreak' : 'mettUpperHeart', cx, upperTop + 49, 1.0);

        // 4. Visage aligné dans l'encoche haute exacte (0..32px du upperbody)
        const faceKey = hit
          ? 'mettFaceHurt0'
          : audimat >= targetAudimat
            ? 'mettFaceDef0'
            : beat
              ? 'mettFace1'
              : 'mettFace0';
        drawCentered(c, faceKey, cx, upperTop + 18, 1.0);
      }

      if (Math.floor(now / 480) % 2 === 0) {
        c.fillStyle = '#ef4444';
        c.fillRect(10, 10, 6, 6);
      }
      c.fillStyle = '#ffffff';
      c.font = `bold 8px ${FONT_SANS}`;
      c.textAlign = 'left';
      c.fillText('DIRECT · MTT-TV', 20, 16);
    } else {
      drawSprite(c, 'mettBg1', -1, 0, 94, 160, 0.35);
      drawSprite(c, 'mettBg2', 93, 0, 129, 48, 0.35);
      drawSprite(c, 'mettBg3', 93, 48, 129, 113, 0.35);
      drawSprite(c, 'mettBg4', 222, 0, 99, 160, 0.35);
      drawCentered(c, 'mettexBox', 160, 102, 1.15);
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (now - s.born > 900) {
        sparks.splice(i, 1);
        continue;
      }
      c.fillStyle = s.color;
      c.fillRect(Math.round(s.x), Math.round(s.y), 3, 3);
    }
  };

  const addAudimat = (delta: number) => {
    audimat = Math.min(15000, audimat + delta);
    rt.totalAudimat = Math.max(rt.totalAudimat, audimat);
    setActMeter(true, 'AUDIMAT', ((audimat - 7500) / (targetAudimat - 7500)) * 100, `${audimat}`);
  };

  const enemyTurn = () => {
    if (token !== rt.runToken) return;
    turnCount += 1;
    poseIdx += 1;
    const mode = turnCount === 1 ? 'red_bombs' : turnCount % 2 === 0 ? 'yellow_shoot' : 'red_hearts';
    const quip =
      mode === 'yellow_shoot'
        ? 'ÂME JAUNE !\nVISE MES BOMBES !'
        : mode === 'red_hearts'
          ? 'REGARDE CES JAMBES\nSUR LE PLATEAU !'
          : 'MOTEUR ! ACTION !\nÉVITE LE DÉCOR !';
    rt.activeBubble = { speaker: 'mettaton', bubbleKey: 'blconWideR', x: 186, y: 16, w: 124, h: 50, maxInnerW: 108, text: quip };
    snapCam(160, 120, 1.0, 0, 1);
    startDodgePhase({
      bx: 84,
      by: 122,
      bw: 152,
      bh: 96,
      soulMode: mode === 'yellow_shoot' ? 'yellow' : 'red',
      pattern: mode === 'yellow_shoot' ? 'mett_shoot' : mode === 'red_hearts' ? 'mett_hearts' : 'mett_bombs',
      durationSec: 6.2,
      caption:
        mode === 'yellow_shoot'
          ? '* ÂME JAUNE ACTIVÉE ! Tire [ESPACE / CLIC] sur les cibles !'
          : '* DIRECT MTT-TV ! Esquive les bombes et cœurs lumineux !',
      onShotHit: () => addAudimat(250),
      onDone: () => {
        rt.activeBubble = null;
        addAudimat(550);
        playerTurn();
      },
    });
  };

  const playerTurn = () => {
    if (token !== rt.runToken) return;
    const winReady = audimat >= targetAudimat;
    setActMeter(true, 'AUDIMAT', ((audimat - 7500) / (targetAudimat - 7500)) * 100, `${audimat}`);
    snapCam(160, 114, 1.05, 0, 1);
    showCommandIdle(
      winReady
        ? '* L\'audimat explose tous les compteurs !\n* Choisis [ CLÉMENCE ] pour le salut final !'
        : `* Mettaton EX pose sous les projecteurs.\n* Objectif d'audience : ${targetAudimat} (${Math.round((mettHp / mettMaxHp) * 100)}% PV) !`,
      {
        canFight: true,
        canAct: true,
        canItem: true,
        canMercy: true,
        mercyReady: winReady,
        onFight: () =>
          startFightMinigame(
            'METTATON EX',
            (mult) => {
              const dmg = Math.max(16, Math.round(38 * mult));
              mettHp = Math.max(10, mettHp - dmg);
              const boost = Math.round(1050 * mult);
              addAudimat(boost);
              rt.hitFlashUntil = performance.now() + 280;
              burstFireworks();
              const armJustFell = !noArms && (mettHp <= 235 || turnCount >= 3);
              if (armJustFell) noArms = true;
              popText(`+${boost} !`, { y: 40, size: 18, color: '#f472b6', font: FONT_SANS, sfx: 'cheer', life: 950 });
              say(
                [
                  {
                    speaker: 'mettaton',
                    portrait: 'faceMtt1',
                    voice: 'mtt',
                    text: armJustFell
                      ? '* MES BRAS ?! PARFAIT POUR LE DRAME !! QUI A BESOIN DE BRAS AVEC CES JAMBES ?!'
                      : '* QUEL COUP DE THÉÂTRE DRAMATIQUE ! L\'AUDIENCE EN REDEMANDE !',
                  },
                ],
                enemyTurn
              );
            },
            { slashX: 162, slashY: 62, enemyMaxHp: mettMaxHp, enemyHpBefore: mettHp }
          ),
        onAct: () =>
          showChoices(
            [
              {
                label: 'Prendre la pose (+1 350)',
                onSelect: () => {
                  poseIdx += 1;
                  addAudimat(1350);
                  healPlayer(2);
                  burstFireworks();
                  playSfx('applause', 0.48);
                  say([{ speaker: 'mettaton', portrait: 'faceMtt0', voice: 'mtt', text: '* QUELLE POSE MAGISTRALE ! LA CAMÉRA T\'ADORE ! (+1 350 Audimat)' }], enemyTurn);
                },
              },
              {
                label: 'Complimenter ses jambes (+1 600)',
                onSelect: () => {
                  addAudimat(1600);
                  playSfx('cheer', 0.52);
                  say([{ speaker: 'mettaton', portrait: 'faceMtt1', voice: 'mtt', text: '* AH ! ENFIN UN CONNAISSEUR DE VRAIE HAUTE COUTURE ! (+1 600 Audimat)' }], enemyTurn);
                },
              },
              {
                label: 'Activer l\'effet Disco (+2 100)',
                spareReady: true,
                onSelect: () => {
                  addAudimat(2100);
                  burstFireworks();
                  playSfx('applause', 0.58);
                  say([{ speaker: 'mettaton', portrait: 'faceMtt1', voice: 'mtt', text: '* BOULE À FACETTES ET LASER ROSE ! LES COMPTEURS S\'ENVOLENT ! (+2 100 Audimat)' }], enemyTurn);
                },
              },
              { label: '← Retour', onSelect: playerTurn },
            ],
            { header: '* METTATON EX — Actions de scène :' }
          ),
        onItem: () => openItemMenu(enemyTurn, playerTurn),
        onMercy: () => {
          if (winReady) {
            playSfx('applause', 0.65);
            burstFireworks();
            askReturnToElevator(ev, [
              { speaker: 'mettaton', portrait: 'faceMtt0', voice: 'mtt', text: '* 12 500 D\'AUDIMAT FRANCHIS ! UN SHOW HISTORIQUE SUR MTT-TV !' },
              { speaker: 'mettaton', portrait: 'faceMtt1', voice: 'mtt', text: '* RESTE AU TOP, DARLING ! PROCHAINE ÉMISSION TRÈS BIENTÔT !' },
            ]);
          } else {
            say([{ speaker: 'mettaton', portrait: 'faceMtt1', voice: 'mtt', text: `* ATTEINS D'ABORD ${targetAudimat} D'AUDIMAT AVANT LE FINAL, DARLING !` }], enemyTurn);
          }
        },
      }
    );
  };

  say(
    [
      { speaker: 'mettaton', portrait: 'faceMtt0', voice: 'mtt', text: '* BONSOIR CHERS TÉLÉSPECTATEURS ! UN ASCENSEUR SURPRISE VIENT D\'ATTERRIR EN STUDIO !' },
      { speaker: 'mettaton', portrait: 'faceMtt1', voice: 'mtt', text: '* LUMIÈRE ! RÉGIE ! LANCEZ LA TRANSFORMATION GLAMOUR !', onShow: () => { playMusic('mttPre', false); setCinemaMode(true); } },
    ],
    () => {
      playMusic('ohYes', false);
      popText('OH YES.', { y: 110, size: 34, color: '#f472b6', font: FONT_SANS, shake: 6, life: 1900 });
      window.setTimeout(() => {
        if (token !== rt.runToken) return;
        form = 'ex';
        setCinemaMode(false);
        burstFireworks();
        playMusic('mettatonEx', true);
        say([{ speaker: 'mettaton', portrait: 'faceMtt0', voice: 'mtt', text: '* DEATH BY GLAMOUR ! MONTRE À TOUT L\'OUTREMONDE DE QUOI TU ES CAPABLE !' }], playerTurn);
      }, 2200);
    }
  );
}
