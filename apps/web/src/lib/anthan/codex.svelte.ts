import {
  ENTRIES,
  loadAnthanState,
  rollNextEntry,
  saveAnthanState,
  type AnthanEntry,
  type AnthanState,
} from './anthanData';
import { playAnthanSfx } from './anthanAudio';

class AnthanCodexStore {
  state = $state<AnthanState>({ unlocked: { Anthan: 1 }, recent: ['Anthan'], totalRolls: 0, lastRolled: 'Anthan' });
  modalOpen = $state(false);
  hoveredEntry = $state<AnthanEntry | null>(null);
  impactClass = $state<'' | 'anthan-impact-shake' | 'anthan-impact-nuclear'>('');

  readonly totalCount = ENTRIES.length;
  readonly currentEntry = $derived(ENTRIES.find((e) => e.name === this.state.lastRolled) || ENTRIES[ENTRIES.length - 2]);
  readonly unlockedCount = $derived(ENTRIES.filter((e) => (this.state.unlocked[e.name] || 0) > 0).length);

  init(): void {
    this.state = loadAnthanState();
    this.hoveredEntry = this.currentEntry;
  }

  selectEntry(entry: AnthanEntry): void {
    if (!(this.state.unlocked[entry.name] > 0)) return;
    this.state.lastRolled = entry.name;
    this.hoveredEntry = entry;
    saveAnthanState(this.state);
    playAnthanSfx(entry.sfxKey, entry.tier.id);
  }

  roll(): AnthanEntry {
    const picked = rollNextEntry(this.state);
    this.state.unlocked[picked.name] = (this.state.unlocked[picked.name] || 0) + 1;
    this.state.totalRolls += 1;
    this.state.lastRolled = picked.name;
    this.state.recent = [...this.state.recent.slice(-28), picked.name];
    this.hoveredEntry = picked;
    saveAnthanState(this.state);
    playAnthanSfx(picked.sfxKey, picked.tier.id);

    if (picked.cardFx === 'fx-nuclear' || picked.cardFx === 'fx-nuke') {
      this.impactClass = 'anthan-impact-nuclear';
      setTimeout(() => (this.impactClass = ''), 560);
    } else if (['fx-chara', 'fx-evil', 'fx-spiderman', 'fx-spamton'].includes(picked.cardFx)) {
      this.impactClass = 'anthan-impact-shake';
      setTimeout(() => (this.impactClass = ''), 380);
    }
    return picked;
  }
}

export const codexStore = new AnthanCodexStore();
