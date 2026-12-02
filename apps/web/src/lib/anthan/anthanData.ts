export interface TierInfo {
  id: 'anomalie' | 'collector' | 'insolite' | 'classique' | 'culte';
  label: string;
  color: string;
  rank: number;
}

export interface AnthanEntry {
  id: number;
  name: string;
  hint: string;
  weight: number;
  tier: TierInfo;
  avatarKey: string;
  fontStyle: string;
  sfxKey: string | null;
  cardFx: string;
  dropPct: number;
}

export interface AnthanState {
  unlocked: Record<string, number>;
  recent: string[];
  totalRolls: number;
  lastRolled: string;
}

export const TIERS: TierInfo[] = [
  { id: 'anomalie', label: 'Anomalie', color: '#f43f5e', rank: 0 },
  { id: 'collector', label: 'Collector', color: '#c084fc', rank: 1 },
  { id: 'insolite', label: 'Insolite', color: '#38bdf8', rank: 2 },
  { id: 'classique', label: 'Classique', color: '#facc15', rank: 3 },
  { id: 'culte', label: 'Culte', color: '#4ade80', rank: 4 },
];

const TIER_MAP = Object.fromEntries(TIERS.map((t) => [t.id, t])) as Record<TierInfo['id'], TierInfo>;
const STORAGE_KEY = 'undertale_fr_anthan_analytics_v10';

export function avatarUrl(key: string): string {
  const stem = key === 'default' ? 'anthan_pp' : `anthan_${key}`;
  return `/assets/images/${stem}.webp?v=4.0.1`;
}

type RawTuple = [string, string, number, TierInfo['id'], string, string, string | null, string];

const RAW_ENTRIES: RawTuple[] = [
  ['Toby Fox déguisé en Anthan', 'Un chien blanc en bonnet rouge qui valide les pires fautes du script.', 6, 'anomalie', 'toby_anim', 'pixel', 'dog', 'fx-toby'],
  ['Giga-Than', 'Ne corrige pas le dico : le dico demande pardon et s\'adapte tout seul.', 6, 'anomalie', 'gigachad_ultra', 'impact', 'gigachad', 'fx-gigachad'],
  ['Stonktan', 'Cote du pseudo à +420 % sans aucune raison légale.', 6, 'anomalie', 'stonks', 'impact', 'stonks', 'fx-stonks'],
  ['W.D. Gasthan', 'A disparu du vocal en laissant juste un bruit de modem 56k.', 6, 'anomalie', 'gaster', 'gaster', 'gaster', 'fx-gaster'],
  ['Spamthan [[BIG SHOT]]', 'ACHÈTE TON [[Pseudo Certifié]] POUR SEULEMENT 1997 [[Kromer]] !!', 6, 'anomalie', 'spamton', 'impact', 'mtt', 'fx-spamton'],
  ['Charanthan', '9999999 dégâts critiques directement dans ton fichier .po.', 7, 'anomalie', 'charaslash', 'impact', 'slash', 'fx-chara'],
  ['Sansthan', 'Tu sens tes virgules ramper sur ton dos ? Passons un bon quart d\'heure.', 7, 'anomalie', 'sans_eye', 'comic', 'sans', 'fx-sans'],
  ['nahtnA', 'Tout s\'est retourné dans le miroir sans prévenir personne.', 7, 'anomalie', 'mirror', 'mono', 'glitch', 'fx-invert'],
  ['Anthan (Double Maléfique)', 'Laisse volontairement passer trois « au jour d\'aujourd\'hui » en prod.', 7, 'anomalie', 'evil', 'pixel', 'evil', 'fx-evil'],
  ['Jonathan (attends, quoi ?)', 'Les deux Spider-Man qui se pointent quand le vocal appelle Jonathan.', 7, 'anomalie', 'spiderman', 'comic', 'vineboom', 'fx-spiderman'],
  ['Tanza-tan', 'Une fan-art mythique grillée en direct dans le salon vocal.', 8, 'collector', 'tanza', 'serif', 'heal', 'fx-tanza'],
  ['Po-than-ssium', 'Kris Prends La Banane. Anhtna Prend Le Bescherelle.', 8, 'collector', 'potassium', 'pixel', 'banana', 'fx-banana'],
  ['Plaisanthan', 'JE PEUX INVERSER N\'IMPORTE QUELLE SYLLABE ! CHAOS, CHAOS !', 8, 'collector', 'jevil', 'comic', 'chaos', 'fx-chaos'],
  ['Glaciathan', 'A gelé net quiconque a essayé de traduire « Snowgrave » mot à mot.', 8, 'collector', 'ice', 'pixel', 'ice_shatter', 'fx-ice'],
  ['Flambanthan', '400 erreurs dans le log mais le café est encore chaud : tout va bien.', 8, 'collector', 'fine', 'impact', 'vineboom', 'fx-fine'],
  ['Anhtna-à-Table', '« C\'EST ANTHAN ! » — Le chat calme devant sa salade : « Anhtna. »', 8, 'collector', 'womancat', 'impact', 'heal', 'fx-womancat'],
  ['Anthanos', 'Un claquement de doigts supprime la moitié des « du coup » du script.', 8, 'collector', 'thanos', 'impact', 'vaporized', 'fx-thanos'],
  ['Manhattan Project', 'Champignon atomique sur sa photo après deux touches pressées ensemble.', 9, 'collector', 'nuclear_boom', 'mono', 'nuke_boom', 'fx-nuclear'],
  ['Anthanium-235', 'Demi-vie de l\'orthographe estimée à quatre minutes sur Discord.', 8, 'collector', 'nuke', 'mono', 'nuke_boom', 'fx-nuke'],
  ['A.N.T.H.A.N. Mk. II', 'Armure en titane brossé équipée d\'un scanner à anglicismes.', 9, 'collector', 'metal', 'mono', 'mtt', 'fx-metal'],
  ['Antivirus', 'Bloque net les traducteurs automatiques louches qui rôdent sur le serveur.', 9, 'collector', 'antivirus', 'mono', 'heal', 'fx-antivirus'],
  ['Anthan 8-Bit', 'Version Game Boy prête à rentrer dans la boîte de dialogue d\'Hotland.', 9, 'collector', 'pixel', 'pixel', 'mtt', 'fx-pixel'],
  ['Anthamie', 'vEnD dEs PsEuDoS pOuR pAyEr sOn ÉcOlE d\'OrThOgRaPhE !!', 9, 'collector', 'temmie', 'comic', 'tem', 'fx-temmie'],
  ['Ping @Anthan', 'Notifié à 3h14 du matin juste pour un espace insécable ligne 8.', 8, 'collector', 'discord', 'mono', 'discord_ping', 'fx-discord'],
  ['Anthan vs Anhtna', 'Le bouton rouge et le bouton bleu que personne n\'ose choisir.', 8, 'collector', 'twobuttons', 'impact', 'vineboom', 'fx-reverse'],
  ['Chadanthan', 'Sait pertinemment où va le H, mais garde le secret pour le spectacle.', 8, 'collector', 'rollsafe', 'impact', 'gigachad', 'fx-gigachad'],
  ['Spamthan NEO', 'VIT DANS UN [[Salon Vocal]] DÉSERT AVEC DES AILES [[Hyperlien Bloqué]].', 8, 'collector', 'spamton_neo', 'pixel', 'mtt', 'fx-spamton'],
  ['Anthan.exe', 'Le fichier texte vient de cligner des yeux et de te parler en Wingdings.', 8, 'collector', 'glitch_anim', 'gaster', 'gaster', 'fx-gaster'],
  ['Anthanôme', 'Allongé sur le parquet à écouter du lo-fi après une grosse coquille.', 9, 'collector', 'anthanome', 'pixel', 'lofi', 'fx-anthanome'],
  ['Mettathan EX', 'OH OUI ! Le vrai Mettaton EX avec bonnet rouge lâche « Death by Glamour » en direct !', 9, 'collector', 'mtt', 'impact', 'mettaton_ex', 'fx-mettaton'],
  ['Antinomique', 'Dort à midi, chasse les fautes de frappe à 4h du matin.', 11, 'insolite', 'invert', 'serif', 'glitch', 'fx-invert'],
  ['Euh... Ahtnan ?', 'Quand le vocal prononce ton pseudo à l\'envers en faisant semblant de rien.', 11, 'insolite', 'monkeypuppet', 'serif', null, ''],
  ['Antigel', 'Bidon d\'hiver obligatoire avant de mettre les pieds à Snowdin.', 11, 'insolite', 'antigel', 'pixel', 'ice_shatter', 'fx-ice'],
  ['Rem-than (Qui ?)', 'Sert un café noir juste avant que tout le serveur oublie comment tu t\'appelles.', 11, 'insolite', 'antidote', 'pixel', 'heal', ''],
  ['Anthan-la-Paresse', 'MON CERVEAU TREMBLE devant autant de coquilles... bonne nuit.', 11, 'insolite', 'anesthesiant', 'pixel', 'heal', ''],
  ['Anathalie', 'Édition botanique sous haute verrière, zéro pollen mais beaucoup de style.', 11, 'insolite', 'anathalie', 'serif', 'heal', 'fx-flora'],
  ['Chrysanthème', 'Couronne de fleurs d\'Asgore posée délicatement autour du bonnet.', 11, 'insolite', 'chrysantheme', 'serif', 'heal', 'fx-flora'],
  ['Tiretan', 'Étiré horizontalement à 140 % — Toute l\'interface marche au ralenti façon Wide Putin !', 11, 'insolite', 'tiretan', 'impact', 'wideputin', 'fx-tiretan'],
  ['Charlatan', 'Tente de te vendre un synonyme inventé avec un monocle en or.', 11, 'insolite', 'charlatan', 'serif', null, ''],
  ['Orang-Outan', 'Résultat certifié d\'une dictée vocale lancée avec la bouche pleine.', 11, 'insolite', 'orangutan', 'comic', null, ''],
  ['Antenne 2', 'Mire cathodique de 1984 captée par erreur chez Napstablook.', 11, 'insolite', 'antenna', 'mono', null, ''],
  ['Antananarivo', 'Oui, c\'est officiellement la capitale de Madagascar. Ne cherche pas.', 11, 'insolite', 'globe', 'pixel', null, ''],
  ['Natation Synchronisée', 'Deux fautes de frappe synchrones dans le même message.', 11, 'insolite', 'natation_sync', 'pixel', null, 'fx-water'],
  ['Natation', 'Quand le correcteur orthographique jette ton prénom à la piscine sans bouée.', 12, 'insolite', 'natation', 'pixel', null, 'fx-water'],
  ['Antarctique', 'Il fait -40°C dans la pièce mais le ventilateur du PC tourne encore à fond sur #relecture.', 11, 'insolite', 'antarctique', 'pixel', null, 'fx-ice'],
  ['Manhattan', 'Gratte-ciels allumés à 3h du matin dès que Cronos balance un hotfix sauvage.', 11, 'insolite', 'manhattan', 'serif', null, ''],
  ['Antena-san', 'Artiste du fan-art : antena-san — Pièce à conviction n°1 du dossier secret.', 11, 'insolite', 'antena_san', 'serif', 'heal', 'fx-tanza'],
  ['Hentan', 'Le drame absolu d\'un seul doigt qui dérape d\'une touche sur AZERTY sans prévenir.', 11, 'insolite', 'hentan', 'pixel', null, ''],
  ['Tanzanite', 'Cristal violet arraché des grottes de Waterfall uniquement pour briller dans tes crédits.', 11, 'insolite', 'cristal', 'serif', null, ''],
  ['Anthocyane', 'Potion violette suspecte brassée en cave pour alimenter le thème sombre.', 11, 'insolite', 'anthocyane', 'serif', null, 'fx-water'],
  ['Tandoori', 'Plus épicé que les retours à chaud à 1h du matin sur Discord.', 11, 'insolite', 'tandoori', 'pixel', null, ''],
  ['Banathan', 'Queen débarque en décapotable : « PRENDS LA BANANE ».', 10, 'insolite', 'banathan', 'pixel', 'banana', ''],
  ['Anhtna (Tant Pis)', 'Le script brûle avec 42 warnings, mais le chat sourit droit à la caméra.', 11, 'insolite', 'disaster', 'comic', null, ''],
  ['Autant pour moi (OBJECTION !)', 'Arrêté net en plein tribunal par le procureur de #relecture.', 11, 'insolite', 'bescherelle', 'impact', 'vineboom', ''],
  ['Lancer-tan', 'Klaxonne trois fois à vélo devant la porte des Ruines.', 10, 'insolite', 'lancer', 'comic', 'papyrus', ''],
  ['Satan', 'Invoqué sans faire exprès en écrivant ton pseudo sans lunettes.', 10, 'insolite', 'satan', 'impact', 'vineboom', 'fx-flames'],
  ['Antipasti', 'Papyrus exige des spaghettis avant de lancer la suite du chapitre.', 11, 'insolite', 'spaghetti', 'papyrus', 'papyrus', 'fx-warm'],
  ['Anthan_FINAL_v2_DEF', 'Nom de fichier authentique après 14 exports de dernière minute à 4h du matin.', 11, 'insolite', 'code', 'mono', null, ''],
  ['Ananas-Tan', 'Ingrédient formellement interdit sur les pizzas de Grillby\'s.', 11, 'insolite', 'ananas', 'comic', null, ''],
  ['Antimatière', 'Explose instantanément au contact du moindre « comme même ».', 10, 'insolite', 'antimatter', 'mono', 'glitch', ''],
  ['Antonyme', 'Mi-noir mi-négatif : tout ce qui essaie de fuir l\'ordre normal.', 13, 'classique', 'antonyme', 'pixel', null, 'fx-invert'],
  ['Où est le H ?', 'La boussole refuse de pointer le Nord tant que personne n\'a rangé les lettres.', 13, 'classique', 'compass', 'pixel', null, ''],
  ['Évangile d\'Anhtna', 'Vieux parchemin sacré indiquant quelles voyelles inverser aujourd\'hui.', 13, 'classique', 'scroll', 'serif', null, ''],
  ['Atnhna (En Attente)', 'Toujours assis sur le banc à attendre que quelqu\'un tape son pseudo correctement.', 13, 'classique', 'skeleton', 'serif', null, ''],
  ['Pantalon', 'Quand le chat tente de rentrer dans un jean deux fois trop grand.', 13, 'classique', 'pantalon', 'pixel', null, ''],
  ['Tartan', 'Tenue officielle des Highlands : écharpe écossaise et air distingué.', 13, 'classique', 'tartan', 'serif', null, 'fx-tartan'],
  ['Cantal', 'Fromage sec affiné tout au long du laboratoire d\'Hotland.', 13, 'classique', 'cantal', 'pixel', null, 'fx-warm'],
  ['À ton avis', 'Le point d\'interrogation posé avant chaque calembour douteux.', 13, 'classique', 'a_ton_avis', 'pixel', null, ''],
  ['Croa-than', 'Froggit ne comprend même pas comment on écrit Anthan, mais te soutient quand même.', 13, 'classique', 'froggit', 'pixel', null, ''],
  ['Détermin-Anthan', 'Rempli de DÉTERMINATION à garder enfin le H au même endroit.', 13, 'classique', 'undertale', 'pixel', null, ''],
  ['Reinhard-Than', 'Possède la Bénédiction Divine de la Relecture… sauf pour son propre pseudo.', 13, 'classique', 'crown', 'serif', null, 'fx-warm'],
  ['Sult-Anthan', 'Règne sans partage sur les guillemets français « » et espaces fines.', 13, 'classique', 'sult_anthan', 'serif', null, 'fx-warm'],
  ['Léviathan', 'Œil géant tapi sous les eaux sombres de Waterfall.', 12, 'classique', 'leviathan', 'serif', null, 'fx-water'],
  ['Anthanémone', 'Corail marin de Waterfall qui répète « anhtna... » à chaque marée.', 12, 'classique', 'anthozoaire', 'serif', null, 'fx-water'],
  ['Anathème', 'Malédiction écarlate jetée sur quiconque écrit sans relire.', 13, 'classique', 'anatheme', 'serif', null, 'fx-anatheme'],
  ['Anathème Céleste', 'Comète astrale invoquée par erreur au-dessus de Waterfall — le chat survit quand même.', 12, 'classique', 'anatheme_celeste', 'serif', 'heal', 'fx-anatheme'],
  ['Anthan (Vierge)', 'Format usine avant le premier café et la moindre relecture.', 13, 'classique', 'default', 'pixel', null, ''],
  ['Anthracite', 'Sculpté dans le charbon d\'Hotland entre deux lignes de combat.', 13, 'classique', 'anthracite', 'mono', null, 'fx-anthracite'],
  ['Anathan', 'A gagné un A bonus sans que personne sache qui a signé le formulaire.', 13, 'classique', 'anathan_double', 'serif', null, ''],
  ['Anatholien', 'D\'une élégance impériale, même au milieu d\'un tableur CSV.', 13, 'classique', 'anatholien', 'serif', null, ''],
  ['Thé d\'Échidna', 'Infusion chaude recommandée avant toute session de débogage.', 12, 'classique', 'tea', 'serif', 'heal', 'fx-warm'],
  ['Safran', 'Épice rouge et or réservée aux dialogues royaux de New Home.', 13, 'classique', 'safran', 'serif', null, 'fx-safran'],
  ['Antitan', 'Bouclier blindé contre toutes les fautes d\'accord du participe passé.', 12, 'classique', 'shield', 'pixel', null, ''],
  ['Circonflexe', 'A posé un petit chapeau pointu sur le U pour faire sérieux.', 13, 'classique', 'circonflexe', 'serif', null, ''],
  ['Anthan (Dark)', 'Reste caché sous les néons violets quand la lumière des Ruines s\'éteint.', 12, 'classique', 'dark', 'pixel', null, ''],
  ['Anthan-du-Temps', 'A cassé le chronomètre de révision et refuse de le réparer.', 13, 'classique', 'stopwatch', 'mono', null, ''],
  ['Anthan (Verrouillé)', 'Cadenas fermé à double tour devant les dossiers critiques.', 12, 'classique', 'padlock', 'mono', null, 'fx-security'],
  ['Givré', 'A glacé ses propres notes pour qu\'elles restent fraîches jusqu\'à la release.', 13, 'classique', 'givre', 'pixel', 'ice_shatter', 'fx-ice'],
  ['L\'Amalgamathan', 'Fusion incontrôlée de douze pseudos restés trop longtemps dans le Labo.', 12, 'classique', 'amalgam', 'gaster', 'gaster', 'fx-gaster'],
  ['Anthan l\'Époque', 'A une moustache si noble qu\'on hésite à corriger ses virgules.', 13, 'classique', 'anthan_epoque', 'serif', null, 'fx-warm'],
  ['L\'Honnête Anthan', 'A vraiment relu ses propres lignes avant d\'appuyer sur Envoyer (un exploit rare).', 15, 'culte', 'halo', 'serif', 'heal', ''],
  ['L\'Anthan Ancien', 'Présent depuis la première ébauche du glossaire en 2016.', 15, 'culte', 'ancient', 'serif', null, ''],
  ['Anthan le Magne', 'Signe ses relectures au sceau de cire doré et à la plume d\'oie.', 15, 'culte', 'anthan_le_magne', 'serif', 'heal', 'fx-warm'],
  ['Petit Chien', 'A encore agrandi son cou pour voir l\'écran d\'Anthan.', 15, 'culte', 'lesserdog', 'pixel', 'dog', ''],
  ['Anthen', 'Faute d\'inattention tellement propre qu\'on la laisse parfois passer.', 15, 'culte', 'anthen', 'pixel', null, ''],
  ['Anthan (Classique)', 'La version d\'origine, juste après un rafraîchissement complet.', 15, 'culte', 'classic', 'pixel', null, ''],
  ['Anthan (En Feu)', 'Enchaîne les corrections à 120 mots par minute sans boire d\'eau.', 15, 'culte', 'fire', 'impact', 'fire', 'fx-flames'],
  ['L\'Anthan du Lac', 'Observe paisiblement le reflet d\'Waterfall entre deux chapitres.', 15, 'culte', 'water', 'serif', null, 'fx-water'],
  ['Anthan', 'La photo sacrée d\'origine : chat noir, bonnet rouge, tirage de langue.', 16, 'culte', 'default', 'pixel', 'cat', ''],
  ['Anhtna', 'Le tout premier dérapage historique qui a déclenché la légende.', 16, 'culte', 'anhtna', 'pixel', 'vineboom', ''],
];

const TOTAL_WEIGHT = RAW_ENTRIES.reduce((s, r) => s + r[2], 0);

export const ENTRIES: AnthanEntry[] = RAW_ENTRIES.map((r, id) => ({
  id,
  name: r[0],
  hint: r[1],
  weight: r[2],
  tier: TIER_MAP[r[3]],
  avatarKey: r[4],
  fontStyle: r[5],
  sfxKey: r[6],
  cardFx: r[7],
  dropPct: (r[2] / TOTAL_WEIGHT) * 100,
}));

export function loadAnthanState(): AnthanState {
  const base: AnthanState = { unlocked: { Anthan: 1 }, recent: ['Anthan'], totalRolls: 0, lastRolled: 'Anthan' };
  if (typeof localStorage === 'undefined') return base;
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (parsed && typeof parsed.unlocked === 'object') {
      parsed.unlocked.Anthan = parsed.unlocked.Anthan || 1;
      return {
        unlocked: parsed.unlocked,
        recent: Array.isArray(parsed.recent) ? parsed.recent : ['Anthan'],
        totalRolls: Number(parsed.totalRolls) || 0,
        lastRolled: parsed.lastRolled || 'Anthan',
      };
    }
  } catch {}
  return base;
}

export function saveAnthanState(state: AnthanState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function rollNextEntry(state: AnthanState): AnthanEntry {
  const recentSet = new Set(state.recent.slice(-24));
  let pool = ENTRIES.filter((e) => !recentSet.has(e.name));
  if (!pool.length) pool = ENTRIES.filter((e) => e.name !== state.lastRolled);
  let r = Math.random() * pool.reduce((s, e) => s + e.weight, 0);
  for (const e of pool) {
    r -= e.weight;
    if (r <= 0) return e;
  }
  return pool[0];
}
