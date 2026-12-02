export interface TagInfo {
  tag: string;
  label: string;
  category: 'Émotion' | 'Couleur' | 'Contrôle' | 'Formatage' | 'Fin';
  desc: string;
  example: string;
}

export interface RenderedToken {
  isTag: boolean;
  text: string;
  color?: string;
  bg?: string;
  border?: string;
  tagStr?: string;
}

export const TAG_DICTIONARY: Record<string, TagInfo> = {
  '\\E0': { tag: '\\E0', label: 'Neutre / Par défaut', category: 'Émotion', desc: 'Expression faciale standard du personnage', example: '\\E0* Bonjour./%%' },
  '\\E1': { tag: '\\E1', label: 'Sourire / Joie', category: 'Émotion', desc: 'Visage joyeux, souriant ou amusé', example: "\\E1* C'est génial !/%%" },
  '\\E2': { tag: '\\E2', label: 'Doute / Confus', category: 'Émotion', desc: 'Expression incertaine, pensive ou perplexe', example: '\\E2* Tu es sûr ?/%%' },
  '\\E3': { tag: '\\E3', label: 'Triste / Déçu', category: 'Émotion', desc: 'Expression mélancolique ou peinée', example: "\\E3* Oh... d'accord./%%" },
  '\\E4': { tag: '\\E4', label: "Clin d'œil / Malicieux", category: 'Émotion', desc: 'Visage moqueur, malicieux ou confiant', example: '\\E4* Heh./%%' },
  '\\E5': { tag: '\\E5', label: 'Surpris / Choc', category: 'Émotion', desc: 'Étonnement ou surprise modérée', example: '\\E5* Quoi ?!/%%' },
  '\\E6': { tag: '\\E6', label: 'Agacé / Frustré', category: 'Émotion', desc: 'Frustration ou agacement marqué', example: '\\E6* Pas encore.../%%' },
  '\\E7': { tag: '\\E7', label: 'Panique / Crainte', category: 'Émotion', desc: 'Inquiétude aiguë ou panique', example: '\\E7* Attention !/%%' },
  '\\EF': { tag: '\\EF', label: 'Sérieux / Grave', category: 'Émotion', desc: 'Ton solennel, dramatique ou sérieux', example: '\\EF* Écoute-moi./%%' },
  '\\F0': { tag: '\\F0', label: 'Sans portrait', category: 'Émotion', desc: 'Masque le portrait et affiche uniquement la bulle', example: '\\F0* (...)/%%' },
  '\\W': { tag: '\\W', label: 'Attente Touche', category: 'Contrôle', desc: "Interrompt le défilement et attend l'appui sur Confirmer (Z/Entrée)", example: '* Regarde...\\W* Surprise !/%%' },
  '\\X': { tag: '\\X', label: 'Pause Texte', category: 'Contrôle', desc: 'Pause momentanée dans le défilement des caractères', example: '* Attends\\X... voilà./%%' },
  '\\Y': { tag: '\\Y', label: 'Texte Jaune', category: 'Couleur', desc: 'Affiche le texte en jaune (PNJ épargnables, alertes)', example: '\\Y* PNJ Épargnable/%%' },
  '\\R': { tag: '\\R', label: 'Texte Rouge', category: 'Couleur', desc: 'Affiche le texte en rouge (Détermination, danger)', example: '\\R* Danger immédiat./%%' },
  '\\G': { tag: '\\G', label: 'Texte Vert', category: 'Couleur', desc: 'Affiche le texte en vert (Soins, magie)', example: '\\G* PV restaurés./%%' },
  '\\B': { tag: '\\B', label: 'Texte Bleu', category: 'Couleur', desc: 'Affiche le texte en bleu (Attaques bleues, patience)', example: '\\B* Reste immobile./%%' },
  '\\C': { tag: '\\C', label: 'Menu Choix', category: 'Contrôle', desc: 'Active le menu de sélection de choix pour le joueur', example: '   Oui     Non\\C' },
  '\\TS': { tag: '\\TS', label: 'Son de Frappe', category: 'Contrôle', desc: 'Modifie la voix ou le son de frappe du dialogue', example: '\\TS\\F0* Bip boup./%%' },
  '^1': { tag: '^1', label: 'Pause 0.1s', category: 'Contrôle', desc: 'Délai de pause de 0.1 seconde avant la suite', example: '* Attends^1, quoi ?/%%' },
  '^2': { tag: '^2', label: 'Pause 0.2s', category: 'Contrôle', desc: 'Délai de pause de 0.2 seconde', example: '* Mais..^2. pourquoi ?/%%' },
  '^3': { tag: '^3', label: 'Pause 0.3s', category: 'Contrôle', desc: 'Délai de pause de 0.3 seconde', example: '* Je...^3 je ne sais pas./%%' },
  '^5': { tag: '^5', label: 'Pause 0.5s', category: 'Contrôle', desc: 'Pause dramatique de 0.5 seconde', example: '* Silence.^5/%%' },
  '&': { tag: '&', label: 'Saut de Ligne', category: 'Formatage', desc: 'Retour à la ligne spécifique au moteur Undertale', example: '* Ligne 1&  Ligne 2./%%' },
  '/%': { tag: '/%', label: 'Fin de Bulle', category: 'Fin', desc: 'Ferme la bulle actuelle et passe à la suivante si existante', example: '* Première bulle./%' },
  '/%%': { tag: '/%%', label: 'Fin Définitive', category: 'Fin', desc: 'Termine le dialogue et rend le contrôle au joueur', example: '* Au revoir !/%%' },
  '/': { tag: '/', label: 'Suite de Dialogue', category: 'Fin', desc: 'Passe au fragment de texte suivant', example: '* Suite.../' },
  '%%': { tag: '%%', label: 'Fermeture', category: 'Fin', desc: 'Clôture le dialogue', example: '* Fin.%%' }
};

export const QUICK_TAGS = [
  '\\E0', '\\E1', '\\E2', '\\E3', '\\TS', '\\W', '\\Y', '\\R', '\\B', '^1', '^3', '^5', '&', '/', '%%', '/%', '/%%'
].map((tag) => ({ tag, label: tag }));

export function getTagDetails(rawTagStr: string): TagInfo {
  const tagStr = rawTagStr.startsWith('\\\\') ? '\\' + rawTagStr.substring(2) : rawTagStr;
  if (TAG_DICTIONARY[tagStr]) return TAG_DICTIONARY[tagStr];
  if (tagStr.startsWith('\\E')) {
    return { tag: rawTagStr, label: `Émotion (${tagStr.substring(2)})`, category: 'Émotion', desc: `Expression faciale index ${tagStr.substring(2)}`, example: `${tagStr}* Dialogue./%%` };
  }
  if (tagStr.startsWith('\\F')) {
    return { tag: rawTagStr, label: `Visage (${tagStr.substring(2)})`, category: 'Émotion', desc: `Portrait de personnage index ${tagStr.substring(2)}`, example: `${tagStr}* Dialogue./%%` };
  }
  if (tagStr.startsWith('^')) {
    const num = tagStr.substring(1);
    return { tag: rawTagStr, label: `Pause ${num}00ms`, category: 'Contrôle', desc: `Délai de pause de 0.${num} seconde`, example: `* Attends^${num} voir./%%` };
  }
  if (tagStr.startsWith('\\T')) {
    return { tag: rawTagStr, label: `Vitesse / Son (${tagStr.substring(2)})`, category: 'Contrôle', desc: 'Modifie la vitesse de défilement ou la sonorité de frappe', example: `${tagStr}* Vitesse modifiée./%%` };
  }
  return { tag: rawTagStr, label: 'Balise Undertale', category: 'Formatage', desc: `Balise de contrôle du jeu : ${rawTagStr}`, example: `${rawTagStr}.../%%` };
}

export function getTagStyle(category: string, tag: string) {
  if (tag === '\\Y') return { color: '#ffff00', bg: 'rgba(255, 255, 0, 0.25)', border: '#ffff00' };
  if (tag === '\\R') return { color: '#ff5555', bg: 'rgba(255, 85, 85, 0.25)', border: '#ff5555' };
  if (tag === '\\G') return { color: '#55ff55', bg: 'rgba(85, 255, 85, 0.25)', border: '#55ff55' };
  if (tag === '\\B') return { color: '#55aaff', bg: 'rgba(85, 170, 255, 0.25)', border: '#55aaff' };
  if (category === 'Émotion') return { color: '#ffd166', bg: 'rgba(255, 209, 102, 0.2)', border: '#ffd166' };
  if (category === 'Contrôle') return { color: '#64dfdf', bg: 'rgba(100, 223, 223, 0.2)', border: '#64dfdf' };
  if (category === 'Formatage') return { color: '#e0aaff', bg: 'rgba(224, 170, 255, 0.2)', border: '#e0aaff' };
  if (category === 'Fin') return { color: '#ff70a6', bg: 'rgba(255, 112, 166, 0.2)', border: '#ff70a6' };
  return { color: '#ffe066', bg: 'rgba(255, 224, 102, 0.2)', border: '#ffe066' };
}

export function parseUtTokens(text: string): RenderedToken[] {
  if (!text) return [];
  const tagRegex = /(\\{1,2}[A-Za-z0-9_*]+|\^\d+|&|\/%+|\/|%%+)/g;
  const tokens: RenderedToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ isTag: false, text: text.slice(lastIndex, match.index) });
    }
    const tagStr = match[0];
    const details = getTagDetails(tagStr);
    const normTag = tagStr.startsWith('\\\\') ? '\\' + tagStr.substring(2) : tagStr;
    const style = getTagStyle(details.category, normTag);
    tokens.push({ isTag: true, text: tagStr, tagStr, ...style });
    lastIndex = match.index + tagStr.length;
  }
  if (lastIndex < text.length) {
    tokens.push({ isTag: false, text: text.slice(lastIndex) });
  }
  return tokens;
}
