import { STORAGE_KEY, STORAGE_SOUND_KEY } from './config.js';

export function loadBest() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const data = JSON.parse(raw);
    return Number(data.bestScore) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  const best = Math.max(loadBest(), score | 0);
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    bestScore: best,
    updatedAt: Date.now(),
  }));
  return best;
}

export function loadSoundEnabled() {
  const v = localStorage.getItem(STORAGE_SOUND_KEY);
  if (v === null) return true;
  return v !== '0';
}

export function saveSoundEnabled(on) {
  localStorage.setItem(STORAGE_SOUND_KEY, on ? '1' : '0');
}
