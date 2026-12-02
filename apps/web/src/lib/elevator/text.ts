import { imgReady } from './assets.js';
import type { SpeakerKind, SpeechBubbleSpec } from './types.js';
export const CW = 320;
export const CH = 240;
export const FONT_SANS = '"DTM-Sans", "Determination Sans", sans-serif';
export const FONT_MONO = '"DTM-Mono", "Determination Mono", monospace';
export const FONT_COMIC = '"Comic Sans Undertale", "Comic Sans MS", sans-serif';
export const FONT_PAPYRUS = '"Papyrus Undertale", "Papyrus", fantasy';
/**
 * Lie chaque ponctuation haute française (!, ?, :, ;, ») à son mot précédent
 * avec une espace insécable (\u00A0) pour qu'aucun "!" ne passe jamais seul à la ligne.
 */
export function bindFrenchPunctuation(input: string): string {
  return input.replace(/ +([!?:;»%])/g, '\u00A0$1');
}
/**
 * Formate le texte strictement à la Undertale :
 * - Indentation de 2 espaces alignée sous le "*" pour chaque retour à la ligne.
 * - Aucun point d'exclamation ou d'interrogation isolé en début de ligne.
 * - Papyrus n'a ni "*" ni indentation, tout en majuscules uniformes.
 */
export function formatUtText(raw: string, hasPortrait: boolean, speaker: SpeakerKind): string {
  const isPap = speaker === 'papyrus';
  const maxChars = hasPortrait ? 31 : 40;
  let text = bindFrenchPunctuation(String(raw || '').replace(/\r/g, ''));
  if (isPap) text = text.replace(/^\*\s*/gm, '').toUpperCase();
  const rawLines = text.split('\n');
  const paragraphs: string[] = [];
  for (const rl of rawLines) {
    const trimmed = rl.trim();
    if (!trimmed) continue;
    if (isPap || rl.startsWith('* ') || paragraphs.length === 0) {
      paragraphs.push(trimmed);
    } else {
      paragraphs[paragraphs.length - 1] += ' ' + trimmed;
    }
  }
  const out: string[] = [];
  for (const p of paragraphs) {
    const words = p.split(' ').filter(Boolean);
    if (!words.length) continue;
    let cur = words[0];
    let firstLine = true;
    const indent = isPap ? '' : '  ';
    for (let i = 1; i < words.length; i++) {
      const candidate = cur + ' ' + words[i];
      if (candidate.length <= maxChars) {
        cur = candidate;
      } else {
        out.push(cur);
        cur = indent + words[i];
        firstLine = false;
      }
    }
    if (firstLine || cur.trim()) out.push(cur);
  }
  return out.join('\n');
}
export function drawSpeechBubble(ctx: CanvasRenderingContext2D, spec: SpeechBubbleSpec | null): void {
  if (!spec || !spec.text) return;
  const bKey = spec.bubbleKey || 'blconWideR';
  const im = imgReady(bKey);
  const sp = spec.speaker || 'narrator';
  const isSans = sp === 'sans';
  const isPap = sp === 'papyrus';
  ctx.save();
  ctx.font = isSans
    ? `400 8.5px ${FONT_COMIC}`
    : isPap
      ? `400 8px ${FONT_PAPYRUS}`
      : `8px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  const padL = bKey === 'blconWideR' ? 16 : bKey === 'blconWideL' ? 13 : 10;
  const padR = bKey === 'blconWideL' ? 17 : 10;
  const padT = 13;
  const padB = 7;
  const lineH = 10;
  const maxInnerW = Math.min(spec.maxInnerW || 118, 146);
  const rawLines = bindFrenchPunctuation(String(spec.text)).split('\n');
  const wrapped: string[] = [];
  for (const r of rawLines) {
    const transformed = isPap ? r.toUpperCase() : r;
    const words = transformed.split(' ').filter(Boolean);
    if (!words.length) {
      wrapped.push('');
      continue;
    }
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = cur + ' ' + words[i];
      if (ctx.measureText(candidate).width <= maxInnerW) {
        cur = candidate;
      } else {
        wrapped.push(cur);
        cur = words[i];
      }
    }
    wrapped.push(cur);
  }
  let maxLineW = 0;
  for (const ln of wrapped) maxLineW = Math.max(maxLineW, ctx.measureText(ln).width);
  const bw = Math.min(CW - 14, Math.max(spec.w || 92, Math.ceil(maxLineW) + padL + padR));
  const bh = Math.min(CH - 16, Math.max(spec.h || 34, wrapped.length * lineH + padT + padB - 4));
  const bx = Math.max(6, Math.min(CW - bw - 6, Math.round(spec.x)));
  const by = Math.max(6, Math.min(CH - bh - 6, Math.round(spec.y)));
  if (im) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, bx, by, bw, bh);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx, by, bw, bh);
  }
  ctx.fillStyle = '#000000';
  wrapped.forEach((ln, idx) => {
    ctx.fillText(ln, bx + padL, by + padT + idx * lineH);
  });
  ctx.restore();
}
