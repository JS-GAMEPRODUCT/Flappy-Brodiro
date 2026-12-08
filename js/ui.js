import { FUNNY_MESSAGES } from './config.js';
import { loadBest, loadSoundEnabled, saveSoundEnabled } from './storage.js';

export class UI {
  constructor(audio) {
    this.audio = audio;
    this.els = {
      menu: document.getElementById('screen-menu'),
      ready: document.getElementById('screen-ready'),
      end: document.getElementById('screen-end'),
      hud: document.getElementById('hud'),
      score: document.getElementById('hud-score'),
      menuRecord: document.getElementById('menu-record'),
      endScore: document.getElementById('end-score'),
      endBest: document.getElementById('end-best'),
      endMessage: document.getElementById('end-message'),
      endRecord: document.getElementById('end-new-record'),
      soundHud: document.getElementById('btn-sound-hud'),
      soundImg: document.getElementById('hud-sound-img'),
      btnPlay: document.getElementById('btn-play'),
      btnReplay: document.getElementById('btn-replay'),
      btnMenu: document.getElementById('btn-menu'),
    };
    this.refreshRecord();
    this.syncSound(loadSoundEnabled());
  }

  refreshRecord() {
    const best = loadBest();
    this.els.menuRecord.textContent = String(best);
  }

  syncSound(on) {
    this.audio.setEnabled(on);
    saveSoundEnabled(on);
    this.els.soundHud.setAttribute('aria-pressed', on ? 'true' : 'false');
    this.els.soundImg.src = on
      ? 'assets/ui/icon_sound_on.png'
      : 'assets/ui/icon_sound_off.png';
  }

  toggleSound() {
    const next = !this.audio.enabled;
    this.syncSound(next);
    return next;
  }

  showMenu() {
    this.hideAll();
    this.els.menu.classList.remove('hidden');
    this.refreshRecord();
  }

  showReady() {
    this.hideAll();
    this.els.ready.classList.remove('hidden');
    this.els.hud.classList.remove('hidden');
    this.setScore(0);
  }

  showPlaying() {
    this.els.menu.classList.add('hidden');
    this.els.ready.classList.add('hidden');
    this.els.end.classList.add('hidden');
    this.els.hud.classList.remove('hidden');
  }

  showEnd({ score, best, isNewRecord }) {
    this.els.ready.classList.add('hidden');
    this.els.menu.classList.add('hidden');
    this.els.end.classList.remove('hidden');
    this.els.hud.classList.add('hidden');
    this.els.endScore.textContent = String(score);
    this.els.endBest.textContent = String(best);
    this.els.endMessage.textContent =
      FUNNY_MESSAGES[(Math.random() * FUNNY_MESSAGES.length) | 0];
    this.els.endRecord.classList.toggle('hidden', !isNewRecord);
  }

  setScore(n) {
    this.els.score.textContent = String(n);
  }

  hideAll() {
    this.els.menu.classList.add('hidden');
    this.els.ready.classList.add('hidden');
    this.els.end.classList.add('hidden');
    this.els.hud.classList.add('hidden');
  }

  bind({ onPlay, onReplay, onMenu, onSound }) {
    this.els.btnPlay.addEventListener('click', (e) => {
      e.stopPropagation();
      onPlay?.();
    });
    this.els.btnReplay.addEventListener('click', (e) => {
      e.stopPropagation();
      onReplay?.();
    });
    this.els.btnMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      onMenu?.();
    });
    this.els.soundHud.addEventListener('click', (e) => {
      e.stopPropagation();
      onSound?.();
    });
  }
}
