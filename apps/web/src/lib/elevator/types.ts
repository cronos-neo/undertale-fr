export type SpeakerKind =
  | 'narrator'
  | 'flowey'
  | 'papyrus'
  | 'sans'
  | 'undyne'
  | 'mettaton'
  | 'blooky'
  | 'asgore'
  | 'alert';
export type SoulMode = 'red' | 'green' | 'yellow';
export type DodgePattern =
  | 'undyne_spears'
  | 'green_shield'
  | 'mett_bombs'
  | 'mett_shoot'
  | 'mett_hearts'
  | 'ghost_tears'
  | 'wide_doors'
  | 'sans_blasters';
export interface DialogueLine {
  speaker: SpeakerKind;
  portrait?: string | null;
  voice?: string;
  text: string;
  onShow?: () => void;
}
export interface ChoiceItem {
  label: string;
  spareReady?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}
export interface CommandConfig {
  canFight?: boolean;
  canAct?: boolean;
  canItem?: boolean;
  canMercy?: boolean;
  mercyReady?: boolean;
  onFight?: () => void;
  onAct?: () => void;
  onItem?: () => void;
  onMercy?: () => void;
}
export interface ElevatorEvent {
  id: string;
  isRareCombat?: boolean;
  menuLabel: string;
  smashTitle: string;
  smashTag: string;
  smashColor: string;
  smashSprite: string;
  run: (token: number) => void;
}
export interface Actor {
  x: number;
  y: number;
  tx: number;
  ty: number;
  speed: number;
  prefix: string;
  frames: number;
  moving: boolean;
  animTime: number;
}
export interface SpeechBubbleSpec {
  speaker: SpeakerKind;
  bubbleKey?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  maxInnerW?: number;
  text: string;
}
export interface DodgeConfig {
  soulMode?: SoulMode;
  pattern: DodgePattern;
  durationSec?: number;
  bx?: number;
  by?: number;
  bw?: number;
  bh?: number;
  caption?: string;
  onShotHit?: () => void;
  onDone: (blockedOrHits: number) => void;
}
export interface FightOptions {
  speed?: number;
  slashX?: number;
  slashY?: number;
  miss?: boolean;
  enemyMaxHp?: number;
  enemyHpBefore?: number;
}
