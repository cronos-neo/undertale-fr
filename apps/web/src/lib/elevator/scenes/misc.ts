import { drawCentered, drawSprite, imgReady } from '../assets.js';
import { playMusic, playSfx } from '../audio.js';
import { startDodgePhase } from '../battle.js';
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
  popText,
  rt,
  say,
  setActMeter,
  setCam,
  setCinemaMode,
  showChoices,
  snapCam,
  updateActor,
} from '../runtime.js';
import type { ElevatorEvent } from '../types.js';

function drawScrollingGalaxy(c: CanvasRenderingContext2D, now: number, speed: number): void {
  const bg = imgReady('galaxy');
  if (bg && bg.naturalWidth > 0) {
    const w = bg.naturalWidth;
    const period = w * 2;
    const offset = (now * speed) % period;
    for (let k = -1; k * w - offset < CW + 80; k++) {
      const x = k * w - offset;
      c.save();
      if (Math.abs(k) % 2 === 1) {
        c.translate(x + w, -40);
        c.scale(-1, 1);
        c.drawImage(bg, 0, 0, w, CH + 80);
      } else {
        c.drawImage(bg, x, -40, w, CH + 80);
      }
      c.restore();
    }
  } else {
    c.fillStyle = '#020617';
    c.fillRect(-40, -40, CW + 80, CH + 80);
  }
}

export function runImpostorScene(token: number, ev: ElevatorEvent): void {
  playMusic('waterfall', true);
  snapCam(160, 120, 1.0, 0, 1);
  const undyne = createActor(310, 134, 'undyneD', 4);
  const papyrus = createActor(306, 138, 'papyrusL', 4);
  let stage: 'lab' | 'eject' = 'lab';
  let redAlarm = false;
  let ejectX = -20;
  let accusedKind: 'red' | 'sans' = 'red';
  const clues = new Set<string>();

  rt.sceneRenderer = (c, now, dt) => {
    updateActor(undyne, dt);
    updateActor(papyrus, dt);
    if (stage === 'eject') {
      drawScrollingGalaxy(c, now, 0.04);
      ejectX += dt * 52;
      c.save();
      c.translate(ejectX, 118 + Math.sin(now / 350) * 6);
      c.rotate(now * 0.004);
      drawCentered(c, accusedKind === 'red' ? 'amongUsRed' : 'sansD0', 0, 0, 1.25);
      c.restore();
      return;
    }
    drawSprite(c, 'steamRoom', 0, 0, CW, CH);
    if (redAlarm && Math.floor(now / 260) % 2 === 0) {
      c.fillStyle = 'rgba(220, 38, 38, 0.25)';
      c.fillRect(-40, -40, CW + 80, CH + 80);
    }
    drawCentered(c, 'emergencyBtn', 160, 152, 0.95);
    drawCentered(c, 'alphysFreaked', 160, 96, 1.35);
    drawCentered(c, 'amongUsRed', 102, 136, 1.15);
    drawCentered(c, 'friskR0', 62, 146, 1.2);
    drawCentered(c, getActorSprite(undyne, 'undyneD0'), undyne.x, undyne.y, 1.25);
    drawCentered(c, getActorSprite(papyrus, 'papyrusD0'), papyrus.x, papyrus.y, 1.2);
  };

  const runVoteOutcome = (accused: 'sans' | 'red') => {
    accusedKind = accused;
    setCinemaMode(true);
    stage = 'eject';
    playSfx('noise', 0.45);
    const verdict =
      accused === 'sans'
        ? 'Sans n\'était pas l\'Imposteur. (Il était vraiment parti faire la sieste.)'
        : 'Le Visiteur Rouge était l\'Imposteur du Conduit d\'Hotland !';
    popText(accused === 'sans' ? 'MAUVAIS VOTE !' : 'IMPOSTEUR ÉJECTÉ !', { y: 66, size: 19, color: '#facc15', font: FONT_SANS, sfx: 'vineboom', shake: 5, life: 2200 });
    window.setTimeout(() => {
      if (token !== rt.runToken) return;
      rt.totalAudimat += 2100;
      setActMeter(false);
      playSfx('victory', 0.55);
      askReturnToElevator(ev, [
        { speaker: 'narrator', voice: 'narrator', text: `* ${verdict}` },
        { speaker: 'undyne', portrait: 'faceUndyne0', voice: 'undyne', text: '* PARFAIT ! L\'ALIMENTATION DU LABO EST RÉTABLIE À 100 % !' },
      ]);
    }, 3400);
  };

  const openVoteMenu = () => {
    showChoices(
      [
        { label: 'Éjecter le Visiteur Rouge', spareReady: true, onSelect: () => runVoteOutcome('red') },
        { label: 'Éjecter Sans (alibi douteux)', onSelect: () => runVoteOutcome('sans') },
        { label: '← Continuer l\'enquête', onSelect: openInvestigationMenu },
      ],
      { header: '* VOTE D\'URGENCE (1 Saboteur restant) :', cmdConfig: buildDefaultNonCombatCmds(openInvestigationMenu) }
    );
  };

  const openInvestigationMenu = () => {
    setActMeter(true, 'INDICES', (clues.size / 3) * 100, `${clues.size} / 3`);
    showChoices(
      [
        {
          label: `${clues.has('cable') ? '✓' : '•'} Examiner les câbles du secteur`,
          onSelect: () => {
            clues.add('cable');
            say([{ speaker: 'narrator', portrait: 'faceAlphys0', voice: 'narrator', text: '* Alphys note que la gaine thermique a été tranchée proprement par une petite créature en combinaison rouge.' }], openInvestigationMenu);
          },
        },
        {
          label: `${clues.has('vents') ? '✓' : '•'} Vérifier le conduit d'aération`,
          onSelect: () => {
            clues.add('vents');
            say([{ speaker: 'papyrus', portrait: 'facePapyrusWacky', voice: 'papyrus', text: '* C\'EST ÉTRANGE ! LES CONDUITS SENTENT LA CARTOUCHE D\'ESPACE ET IL MANQUE UNE CLÉ ANGLAISE !' }], openInvestigationMenu);
          },
        },
        {
          label: `${clues.has('alibi') ? '✓' : '•'} Interroger Sans`,
          onSelect: () => {
            clues.add('alibi');
            say([{ speaker: 'sans', portrait: 'faceSansWink', voice: 'sans', text: '* j\'étais chez grillby\'s, promis. regarde plutôt le p\'tit bonhomme rouge qui fixe la trappe de ventilation.' }], openInvestigationMenu);
          },
        },
        {
          label: 'Passer au Vote d\'Urgence !',
          spareReady: clues.size >= 2,
          onSelect: openVoteMenu,
        },
      ],
      { header: `* ENQUÊTE HOTLAND (${clues.size}/3 indices) :`, cmdConfig: buildDefaultNonCombatCmds(openVoteMenu) }
    );
  };

  say(
    [
      { speaker: 'narrator', voice: 'narrator', text: '* Salle des Machines d\'Hotland. Les voyants de sécurité viennent de passer au rouge vif...' },
      {
        speaker: 'alert', voice: 'undyne', text: '* RÉUNION D\'URGENCE !! QUELQU\'UN A SABOTÉ LES TURBINES DU SECTEUR !',
        onShow: () => {
          redAlarm = true; setCinemaMode(true);
          moveActor(undyne, 232, 134, 110); moveActor(papyrus, 268, 138, 95);
          popText('RÉUNION D\'URGENCE !', { y: 66, size: 19, color: '#ffffff', bg: '#dc2626', font: FONT_SANS, sfx: 'amongus', shake: 7, life: 2000 });
        },
      },
      {
        speaker: 'narrator', portrait: 'faceAlphys0', voice: 'narrator', text: '* [ALPHYS] « H-hey ! Un intrus en combinaison rouge vient d\'entrer dans la salle de contrôle ! »',
        onShow: () => { setCam(160, 102, 1.38, 0, 1, 5); popText('SUSPECT.', { y: 152, size: 26, color: '#f87171', sfx: 'vineboom', shake: 5, life: 1300 }); },
      },
      { speaker: 'papyrus', portrait: 'facePapyrusWacky', voice: 'papyrus', text: 'JE JURE QUE J\'ÉTAIS EN TRAIN DE CALIBRER LES ÉNIGMES DANS LE COULOIR !', onShow: () => setCam(250, 130, 1.4, 0.03, 1, 6) },
      { speaker: 'undyne', portrait: 'faceUndyne2', voice: 'undyne', text: '* MÈNE L\'ENQUÊTE RAPIDEMENT ET VOTE POUR ÉJECTER LE SABOTEUR !', onShow: () => { setCinemaMode(false); setCam(160, 120, 1.05, 0, 1, 4); } },
    ],
    openInvestigationMenu
  );
}

export function runWideCorridorScene(token: number, ev: ElevatorEvent): void {
  playMusic('widePutin', true);
  snapCam(160, 120, 1.0, 0, 1);
  const wideSans = createActor(-38, 148, 'sansD', 4);
  const widePaps = createActor(-76, 148, 'papyrusD', 4);
  let squashP = 0;

  rt.sceneRenderer = (c, now, dt) => {
    updateActor(wideSans, dt);
    updateActor(widePaps, dt);
    drawSprite(c, 'wideCorridor', 0, 0, CW, CH);
    const step = Math.sin(now / 150) * 3;
    const flatScaleY = squashP > 0 ? 0.42 : 1.0;
    const flatScaleX = squashP > 0 ? 1.55 : 1.0;
    if (squashP > 0) squashP = Math.max(0, squashP - dt * 0.45);
    drawCentered(c, 'friskR0', 58, 150, 1.2);
    c.save(); c.translate(wideSans.x, wideSans.y + step); c.scale(2.45 * flatScaleX, 0.96 * flatScaleY);
    drawCentered(c, 'sansShrug', 0, 0, 1.15); c.restore();
    c.save(); c.translate(widePaps.x, widePaps.y - step); c.scale(2.3 * flatScaleX, 0.96 * flatScaleY);
    drawCentered(c, 'papyrusD0', 0, 0, 1.15); c.restore();
  };

  moveActor(wideSans, 166, 148, 36);
  moveActor(widePaps, 246, 148, 42);
  say(
    [
      { speaker: 'sans', portrait: 'faceSans', voice: 'sans', text: '* euh... pourquoi on vient de doubler de largeur en sortant de l\'ascenseur ?' },
      {
        speaker: 'papyrus', portrait: 'facePapyrusWacky', voice: 'papyrus', text: 'ATTENTION ! NOTRE CHARISME OCCUPE TOUT LE COULOIR À 240 POURCENT !',
        onShow: () => { squashP = 1.0; addShake(8); playSfx('vineboom', 0.6); },
      },
    ],
    () => {
      if (token !== rt.runToken) return;
      startDodgePhase({
        pattern: 'wide_doors',
        durationSec: 5.2,
        caption: '* Évite l\'onde de choc horizontale !',
        onDone: () => {
          rt.totalAudimat += 1500;
          askReturnToElevator(ev, [{ speaker: 'sans', portrait: 'faceSansWink', voice: 'sans', text: '* ok, c\'était l\'étage le plus large de l\'immeuble. (+1 500 Audimat)' }]);
        },
      });
    }
  );
}

export function runBlookyGalaxyScene(token: number, ev: ElevatorEvent): void {
  playMusic('blookyHouse', true);
  snapCam(160, 120, 1.05, 0, 1);
  let mode: 'house' | 'space' = 'house';
  let starX = 320;
  let starY = 30;

  rt.sceneRenderer = (c, now, dt) => {
    if (mode === 'space') {
      drawScrollingGalaxy(c, now, 0.025);
      starX -= dt * 78; starY += dt * 42;
      if (starX < -40) { starX = CW + 30; starY = 15 + Math.random() * 80; }
      drawCentered(c, 'shootingStar', starX, starY, 1.0);
      drawCentered(c, 'blookyLie', 160, 118 + Math.sin(now / 620) * 5, 1.25);
      drawCentered(c, 'friskD0', 98, 134 + Math.sin(now / 520) * 3, 1.15);
    } else {
      drawSprite(c, 'blookRoom', 0, 0, CW, CH);
      drawCentered(c, 'blookyStand', 194, 134, 1.2);
      drawCentered(c, 'friskR0', 112, 138, 1.2);
    }
  };

  const openBlookyMenu = () => {
    showChoices(
      [
        {
          label: 'S\'allonger par terre avec lui',
          spareReady: true,
          onSelect: () => {
            mode = 'space'; playMusic('blookyGalaxy', true); setCinemaMode(true);
            setCam(160, 118, 1.25, 0, 1, 1.5); healPlayer(6); rt.totalAudimat += 1700;
            say([{ speaker: 'blooky', voice: 'narrator', text: '* on dirait que les murs ont disparu au profit des étoiles… (+6 PV)' }], () => {
              window.setTimeout(() => {
                if (token !== rt.runToken) return;
                playMusic('elevator', true);
                askReturnToElevator(ev, [{ speaker: 'blooky', voice: 'narrator', text: '* oh... déjà l\'heure de reprendre l\'ascenseur ? à bientôt...' }]);
              }, 2600);
            });
          },
        },
        {
          label: 'Écouter Ghost Fight Remix',
          onSelect: () => {
            playMusic('blookyGhost', true);
            startDodgePhase({
              pattern: 'ghost_tears',
              durationSec: 5.0,
              caption: '* GHOST FIGHT ! Esquive les larmes musicales !',
              onDone: () => {
                playMusic('elevator', true);
                askReturnToElevator(ev, [{ speaker: 'blooky', voice: 'narrator', text: '* oh... merci d\'être passé écouter mes mix...' }]);
              },
            });
          },
        },
      ],
      { header: '* NAPSTABLOOK flotte doucement :', cmdConfig: buildDefaultNonCombatCmds(openBlookyMenu) }
    );
  };
  say([{ speaker: 'blooky', voice: 'narrator', text: '* oh... salut... tu veux écouter un truc avec moi par terre ?' }], openBlookyMenu);
}

export function runCoreMeltdownScene(token: number, ev: ElevatorEvent): void {
  playMusic('tension', true);
  snapCam(160, 120, 1.0, 0, 1);
  let phase: 'heat' | 'valve' | 'stable' = 'heat';
  let pressure = 92;

  rt.sceneRenderer = (c, now) => {
    c.fillStyle = '#090308';
    c.fillRect(-40, -40, CW + 80, CH + 80);
    // Véritable décor officiel du CORE : spr_coreentrance_bright animé
    const frame = Math.floor(now / (phase === 'stable' ? 320 : 120)) % 4;
    drawSprite(c, `coreEntrance${frame}`, 71, -24, 177, 232);
    const doorFrame = phase === 'stable' ? 0 : Math.floor(now / 140) % 4;
    drawSprite(c, `coreDoor${doorFrame}`, 132, 82, 56, 60);
    drawSprite(c, `coreGlow${frame % 3}`, 24, 96, 20, 28);
    drawSprite(c, `coreGlow${(frame + 1) % 3}`, 276, 96, 20, 28);
    c.fillStyle = phase === 'stable' ? '#1e293b' : '#2a1622';
    c.fillRect(0, 146, CW, 26);
    c.fillStyle = phase === 'stable' ? '#38bdf8' : '#f97316';
    c.fillRect(0, 145, CW, 2);

    if (phase !== 'stable' && Math.floor(now / 260) % 2 === 0) {
      c.fillStyle = 'rgba(239, 68, 68, 0.2)';
      c.fillRect(-40, -40, CW + 80, CH + 80);
    }
    drawCentered(c, phase === 'stable' ? 'alphysD0' : 'alphysFreaked', 112, 152, 1.25);
    drawCentered(c, 'friskR0', 202, 154, 1.2);

    c.save();
    c.fillStyle = 'rgba(0,0,0,0.82)';
    c.fillRect(10, 8, 130, 20);
    c.strokeStyle = phase === 'stable' ? '#4ade80' : '#ef4444';
    c.strokeRect(10, 8, 130, 20);
    c.fillStyle = phase === 'stable' ? '#4ade80' : '#fca5a5';
    c.font = `bold 8px ${FONT_SANS}`;
    c.textAlign = 'left';
    c.fillText(phase === 'stable' ? 'RÉACTEUR STABLE : 38°C' : `PRESSION CORE : ${pressure}%`, 16, 21);
    c.restore();
  };

  const valveStep2 = () => {
    if (token !== rt.runToken) return;
    showChoices(
      [
        {
          label: 'Injecter le fluide BLEU',
          spareReady: true,
          onSelect: () => {
            phase = 'stable';
            pressure = 24;
            playMusic('finale', true);
            popText('CORE STABILISÉ !', { y: 70, size: 22, color: '#4ade80', font: FONT_SANS, sfx: 'save', shake: 6, life: 1500 });
            rt.totalAudimat += 2200;
            askReturnToElevator(ev, [
              { speaker: 'narrator', portrait: 'faceAlphysLaugh', voice: 'narrator', text: '* [ALPHYS] « OUF !! Le réacteur du CORE redescend à température normale ! Merci ! » (+2 200)' },
            ]);
          },
        },
        {
          label: 'Forcer la vanne de vapeur rouge',
          onSelect: () => {
            damagePlayer(4);
            if (rt.playerHp > 0) valveStep2();
          },
        },
      ],
      { header: '* REFROIDISSEMENT (2/2) — Choisis le circuit :' }
    );
  };

  const wirePhase = () => {
    if (token !== rt.runToken) return;
    phase = 'valve';
    playMusic('alarm', true);
    showChoices(
      [
        {
          label: 'Ouvrir la soupape JAUNE',
          spareReady: true,
          onSelect: () => {
            pressure = 58;
            playSfx('select', 0.5);
            say([{ speaker: 'narrator', portrait: 'faceAlphys0', voice: 'narrator', text: '* [ALPHYS] « Bien joué ! La pression chute à 58 % ! Envoie maintenant le liquide bleu ! »' }], valveStep2);
          },
        },
        {
          label: 'Appuyer sur le bouton d\'arrêt d\'urgence',
          onSelect: () => {
            damagePlayer(4);
            if (rt.playerHp > 0) wirePhase();
          },
        },
      ],
      { header: '* URGENCE DANS LE RÉACTEUR (1/2) :' }
    );
  };

  say(
    [
      { speaker: 'alert', portrait: 'faceAlphys0', voice: 'narrator', text: '* [ALERTE CORE] « A-attention !! Le générateur principal est en surcharge critique, il va exploser ! »' },
      { speaker: 'narrator', portrait: 'faceAlphys0', voice: 'narrator', text: '* « Traverses-moi ces décharges thermiques jusqu\'aux valves de refroidissement ! »' },
    ],
    () => startDodgePhase({ pattern: 'sans_blasters', durationSec: 5.5, caption: '* SURCHARGE DU CORE ! Évite les décharges !', onDone: wirePhase })
  );
}
