import { drawCentered, drawSprite } from '../assets.js';
import { playMusic } from '../audio.js';
import { CW, CH, FONT_PAPYRUS, FONT_SANS } from '../text.js';
import {
  askReturnToElevator,
  buildDefaultNonCombatCmds,
  createActor,
  damagePlayer,
  getActorSprite,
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

export function runTribunalScene(token: number, ev: ElevatorEvent): void {
  playMusic('acePursuit', true);
  snapCam(160, 120, 1.0, 0, 1);

  const papyrus = createActor(312, 128, 'papyrusL', 4);
  moveActor(papyrus, 236, 128, 88, 'papyrusL');
  let mode: 'ace' | 'dangan' | 'broken' = 'ace';
  let slamOffset = 0;
  let testimonyStep = 0;
  const truthBullets: { x: number; y: number; vx: number; text: string }[] = [];
  let weakTargets: { x: number; y: number; vx: number; label: string; isContradiction: boolean; hit: boolean }[] = [];
  const debris: { x: number; y: number; vx: number; vy: number; color: string; born: number }[] = [];

  const spawnDebris = (x: number, y: number, color = '#facc15') => {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      debris.push({ x, y, vx: Math.cos(a) * (65 + Math.random() * 90), vy: Math.sin(a) * (65 + Math.random() * 90) - 25, color, born: performance.now() });
    }
  };

  rt.sceneRenderer = (c, now, dt) => {
    updateActor(papyrus, dt);
    if (slamOffset > 0.2) slamOffset *= 0.84;
    else slamOffset = 0;
    drawSprite(c, 'courtRoom', 0, 0, CW, CH);
    drawCentered(c, 'friskR0', 74, 134, 1.24);
    drawCentered(c, getActorSprite(papyrus, 'papyrusD0'), papyrus.x, papyrus.y + slamOffset, 1.28);

    c.save();
    c.fillStyle = 'rgba(5, 8, 22, 0.92)';
    c.fillRect(6, 5, CW - 12, 24);
    c.strokeStyle = mode === 'dangan' ? '#ec4899' : '#38bdf8';
    c.lineWidth = 1.5;
    c.strokeRect(6, 5, CW - 12, 24);
    c.fillStyle = mode === 'dangan' ? '#f472b6' : '#38bdf8';
    c.font = `bold 8px ${FONT_SANS}`;
    c.textAlign = 'left';
    c.fillText(mode === 'dangan' ? 'DÉBAT NON-STOP · BALLE DE VÉRITÉ' : 'COUR ROYALE · PROCUREUR PAPYRUS', 12, 20);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i === testimonyStep ? '#facc15' : '#334155';
      c.fillRect(CW - 52 + i * 10, 13, 6, 7);
    }
    c.restore();

    if (mode === 'dangan') {
      c.save();
      c.translate(CW / 2, 56);
      c.rotate(now * 0.0028);
      drawCentered(c, 'danganBadge', 0, 0, 0.46);
      c.restore();
      for (const wt of weakTargets) {
        if (wt.hit) continue;
        wt.x += wt.vx * dt;
        if (wt.x < -95) wt.x = CW + 95;
        c.save();
        c.fillStyle = 'rgba(5, 8, 18, 0.92)';
        c.fillRect(Math.round(wt.x - 86), Math.round(wt.y - 11), 172, 22);
        c.strokeStyle = wt.isContradiction ? '#facc15' : '#64748b';
        c.lineWidth = 2;
        c.strokeRect(Math.round(wt.x - 86), Math.round(wt.y - 11), 172, 22);
        c.fillStyle = wt.isContradiction ? '#fde047' : '#cbd5e1';
        c.font = `bold 8.5px ${FONT_SANS}`;
        c.textAlign = 'center';
        c.fillText(wt.label, Math.round(wt.x), Math.round(wt.y + 3));
        c.restore();
      }
    }

    for (let i = truthBullets.length - 1; i >= 0; i--) {
      const tb = truthBullets[i];
      tb.x += tb.vx * dt;
      c.save();
      c.fillStyle = '#38bdf8';
      c.fillRect(Math.round(tb.x - 42), Math.round(tb.y - 9), 84, 18);
      c.strokeStyle = '#ffffff'; c.lineWidth = 2;
      c.strokeRect(Math.round(tb.x - 42), Math.round(tb.y - 9), 84, 18);
      c.fillStyle = '#000000'; c.font = `bold 8.5px ${FONT_SANS}`; c.textAlign = 'center';
      c.fillText(tb.text, Math.round(tb.x), Math.round(tb.y + 3));
      c.restore();
      if (tb.x > CW + 60) truthBullets.splice(i, 1);
    }

    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      if (now - d.born > 700) { debris.splice(i, 1); continue; }
      d.vy += 180 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      c.fillStyle = d.color;
      c.fillRect(Math.round(d.x), Math.round(d.y), 3, 3);
    }
  };

  const startDebateWave = (waveIdx: number) => {
    if (token !== rt.runToken) return;
    mode = 'dangan';
    testimonyStep = Math.min(3, waveIdx);
    setCinemaMode(false);
    const waves = [
      {
        speech: 'PRIMO ! PERSONNE À SNOWDIN N\'A VU L\'ACCUSÉ ACHETER UN BILLET D\'ASCENSEUR !',
        weak: { label: 'BILLET MANQUANT = COUPABLE', y: 92, vx: -56 },
        decoy: { label: 'PIÈCE N°1 : ÉCHARPE ROUGE', y: 66, vx: -42 },
        bullet: 'PASS GRATUIT !',
        reply: 'NYEH ?! LE PASSE-PARTOUT D\'HOTLAND EST OFFICIELLEMENT GRATUIT POUR LES HUMAINS ?!',
      },
      {
        speech: 'SECUNDO ! DES TRACES DE SAUCE TOMATE PROUVENT LE VOL DE MES SPAGHETTIS ROYAUX !',
        weak: { label: 'SAUCE TOMATE = SPAGHETTI', y: 96, vx: -70 },
        decoy: { label: 'PIÈCE N°2 : OS DE COMPAGNIE', y: 66, vx: -50 },
        bullet: 'KETCHUP DE SANS !',
        reply: 'QUOI ?! MON PROPRE FRÈRE AVAIT RENVERSÉ SA BOUTEILLE DE KETCHUP SUR MON ÉTALAGE ?!',
      },
      {
        speech: 'TERTIO ! L\'ACCUSÉ A SABOTÉ MON LABYRINTHE ÉLECTRIQUE POUR PASSER PLUS VITE !',
        weak: { label: 'LABYRINTHE COURT-CIRCUITÉ !', y: 94, vx: -84 },
        decoy: { label: 'PIÈCE N°3 : ORBE DE VERRE', y: 65, vx: -60 },
        bullet: 'TRACE DE FLEUR !',
        reply: 'ARGH !! C\'EST LA FLEUR JAUNE QUI A RONGÉ LE CÂBLE PRINCIPAL ?! MON DOSSIER S\'EFFONDRE !',
      },
    ];
    const w = waves[waveIdx];
    if (!w) {
      mode = 'broken';
      rt.activeBubble = null;
      rt.totalAudimat += 2400;
      popText('ACQUITTÉ !', { y: 74, size: 24, color: '#facc15', font: FONT_PAPYRUS, sfx: 'victory', shake: 7, life: 1700 });
      setActMeter(false);
      askReturnToElevator(ev, [
        { speaker: 'papyrus', portrait: 'facePapyrusSweat', voice: 'papyrus', text: 'NYEH... JE M\'INCLINE ! LA COUR RECONNAÎT TON INNOCENCE TOTALE, HUMAIN !' },
        { speaker: 'sans', portrait: 'faceSansWink', voice: 'sans', text: '* bien joué gamin. on garde le reste du ketchup comme frais d\'avocat.' },
      ]);
      return;
    }

    setActMeter(true, 'DÉBAT', ((waveIdx + 1) / 3) * 100, `${waveIdx + 1} / 3`);
    weakTargets = [
      { x: 295, y: w.weak.y, vx: w.weak.vx, label: w.weak.label, isContradiction: true, hit: false },
      { x: 175, y: w.decoy.y, vx: w.decoy.vx, label: w.decoy.label, isContradiction: false, hit: false },
    ];
    rt.activeBubble = { speaker: 'papyrus', bubbleKey: 'blconWideL', x: 102, y: 36, w: 122, h: 46, maxInnerW: 108, text: w.speech };
    setCam(160, 120, 1.0, 0, 1, 5);

    const fireAtWeak = () => {
      truthBullets.push({ x: 36, y: w.weak.y, vx: 340, text: w.bullet });
      popText(w.bullet, { y: 74, size: 20, color: '#38bdf8', font: FONT_SANS, sfx: 'laz', shake: 7, life: 900 });
      setCam(220, 118, 1.38, 0.03, 1, 8);
      window.setTimeout(() => {
        if (token !== rt.runToken) return;
        weakTargets[0].hit = true;
        spawnDebris(180, w.weak.y, '#facc15');
        slamOffset = 10;
        rt.activeBubble = null;
        setCam(160, 120, 1.0, 0, 1, 5);
        say([{ speaker: 'papyrus', portrait: 'facePapyrusMad', voice: 'papyrus', text: w.reply }], () => startDebateWave(waveIdx + 1));
      }, 650);
    };

    say([{ speaker: 'papyrus', portrait: 'facePapyrusMad', voice: 'papyrus', text: w.speech }], () => {
      showChoices(
        [
          { label: `Présenter : [${w.bullet}]`, spareReady: true, onSelect: fireAtWeak },
          { label: 'Contester la forme', onSelect: () => { damagePlayer(3); if (rt.playerHp > 0) startDebateWave(waveIdx); } },
        ],
        {
          header: `* DÉBAT (${waveIdx + 1}/3) — Tire sur la faille logique JAUNE :`,
          cmdConfig: buildDefaultNonCombatCmds(() => startDebateWave(waveIdx)),
        }
      );
    });
  };

  const statements = [
    { txt: '1. L\'ACCUSÉ A QUITTÉ LA CABINE D\'HOTLAND SANS PRÉVENIR LE PERSONNEL !', press: 'BON, D\'ACCORD, L\'ASCENSEUR S\'EST MIS EN MARCHE TOUT SEUL...', portrait: 'facePapyrus', isLie: false },
    { txt: '2. DES EMPREINTES DE BOUE FRAÎCHE ONT ÉTÉ RELEVÉES DEVANT MA CUISINE À SNOWDIN !', press: 'ATTENDS… POURQUOI Y AURAIT-IL DE LA BOUE LIQUIDE PAR MOINS QUINZE DEGRÉS ?!', portrait: 'facePapyrusSweat', isLie: true },
    { txt: '3. LE CONCIERGE DU CHÂTEAU N\'A PAS ENCORE DÎNÉ À CAUSE DE CE VOL !', press: 'C\'EST VRAI QU\'IL DORT CHEZ GRILLBY\'S TOUTE LA JOURNÉE...', portrait: 'facePapyrus', isLie: false },
    { txt: '4. ET SANS A JURÉ D\'APPUYER CHAQUE ARGENT D\'AVOCAT AVEC RIGUEUR !', press: 'heya. je prends mon métier très au sérieux, votre honneur. zzz...', portrait: 'facePapyrusMad', isLie: false },
  ];

  const runCrossExam = () => {
    if (token !== rt.runToken) return;
    const st = statements[testimonyStep];
    rt.activeBubble = { speaker: 'papyrus', bubbleKey: 'blconWideL', x: 102, y: 36, w: 120, h: 46, maxInnerW: 106, text: st.txt };
    setCam(160, 120, 1.0, 0, 1, 5);
    say([{ speaker: 'papyrus', portrait: st.portrait, voice: 'papyrus', text: st.txt }], () => {
      showChoices(
        [
          {
            label: 'UN INSTANT ! (Presser)',
            onSelect: () => {
              slamOffset = 8;
              popText('UN INSTANT !', { y: 66, size: 22, color: '#ffffff', bg: '#1d4ed8', font: FONT_SANS, sfx: 'select', shake: 5, life: 900 });
              setCam(76, 126, 1.32, -0.02, 1, 8);
              say([{ speaker: 'papyrus', portrait: 'facePapyrusWacky', voice: 'papyrus', text: st.press }], () => {
                testimonyStep = (testimonyStep + 1) % statements.length;
                runCrossExam();
              });
            },
          },
          {
            label: 'OBJECTION ! (Contradiction)',
            spareReady: st.isLie,
            onSelect: () => {
              slamOffset = 12;
              popText('OBJECTION !', { y: 66, size: 26, color: '#ffffff', bg: '#dc2626', font: FONT_SANS, sfx: 'laz', shake: 8, life: 1050 });
              if (st.isLie) {
                rt.activeBubble = null;
                playMusic('danganHeatup', true);
                say(
                  [
                    { speaker: 'sans', portrait: 'faceSansWink', voice: 'sans', text: '* bien joué, gamin. aucune flaque de boue ne survit au gel de snowdin.' },
                    { speaker: 'papyrus', portrait: 'facePapyrusSweat', voice: 'papyrus', text: 'NYEH ?! PASSONS AU DÉBAT NON-STOP POUR EXAMINER LE RESTE DES PREUVES !' },
                  ],
                  () => startDebateWave(0)
                );
              } else {
                damagePlayer(2);
                if (rt.playerHp <= 0) return;
                say([{ speaker: 'papyrus', portrait: 'facePapyrusCool', voice: 'papyrus', text: 'OBJECTION REJETÉE ! CETTE DÉPOSITION TIENT DEBOUT !' }], () => {
                  testimonyStep = (testimonyStep + 1) % statements.length;
                  runCrossExam();
                });
              }
            },
          },
          {
            label: 'Consulter Sans (Indice)',
            onSelect: () => {
              say([{ speaker: 'sans', portrait: 'faceSans', voice: 'sans', text: '* regarde l\'affirmation n°2. il prétend avoir trouvé de la boue liquide en plein blizzard...' }], runCrossExam);
            },
          },
          {
            label: 'Déposition suivante →',
            onSelect: () => {
              testimonyStep = (testimonyStep + 1) % statements.length;
              runCrossExam();
            },
          },
        ],
        {
          header: `* DÉPOSITION (${testimonyStep + 1}/4) — Repère l'incohérence :`,
          cmdConfig: buildDefaultNonCombatCmds(runCrossExam),
        }
      );
    });
  };

  say(
    [
      {
        speaker: 'papyrus',
        portrait: 'facePapyrusMad',
        voice: 'papyrus',
        text: 'LA SÉANCE EST OUVERTE ! LA GARDE ROYALE EXAMINE L\'AFFAIRE DES SPAGHETTIS DISPARUS !',
        onShow: () => {
          slamOffset = 10;
          setCinemaMode(true);
          setCam(210, 120, 1.2, 0.015, 1, 5);
        },
      },
      {
        speaker: 'sans',
        portrait: 'faceSansWink',
        voice: 'sans',
        text: '* je suis ton avocat commis d\'office aujourd\'hui. presse ses propos et balance une objection dès qu\'il déraille.',
      },
    ],
    () => {
      setCinemaMode(false);
      runCrossExam();
    }
  );
}
