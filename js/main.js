import { AudioBus } from './audio.js';
import { UI } from './ui.js';
import { Game } from './game.js';
import { loadSoundEnabled } from './storage.js';

const FLY_SRCS = [
  'assets/sprites/fly/brodiro_fly_01.png',
  'assets/sprites/fly/brodiro_fly_02.png',
  'assets/sprites/fly/brodiro_fly_03.png',
  'assets/sprites/fly/brodiro_fly_04.png',
];

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(img);
    img.src = src;
  });
}

function preventGestures() {
  const block = (e) => e.preventDefault();
  document.addEventListener('gesturestart', block, { passive: false });
  document.addEventListener('gesturechange', block, { passive: false });
  document.addEventListener('gestureend', block, { passive: false });
  document.body.addEventListener('touchmove', (e) => {
    if (e.target.closest('button')) return;
    e.preventDefault();
  }, { passive: false });
}

async function boot() {
  preventGestures();

  const canvas = document.getElementById('game-canvas');
  const audio = new AudioBus();
  audio.setEnabled(loadSoundEnabled());
  const ui = new UI(audio);

  const frames = await Promise.all(FLY_SRCS.map(loadImage));
  const game = new Game(canvas, { audio, ui, frames });

  const unlock = () => audio.unlock();

  ui.bind({
    onPlay: async () => {
      await unlock();
      game.goReady();
    },
    onReplay: async () => {
      await unlock();
      game.goReady();
    },
    onMenu: () => game.goMenu(),
    onSound: async () => {
      await unlock();
      ui.toggleSound();
    },
  });

  const tryFlap = async (e) => {
    if (e.target.closest('button')) return;
    if (game.state === 'menu' || game.state === 'dead') return;
    await unlock();
    e.preventDefault();
    game.inputFlap();
  };

  canvas.addEventListener('pointerdown', tryFlap);
  document.getElementById('screen-ready').addEventListener('pointerdown', tryFlap);

  window.addEventListener('keydown', async (e) => {
    if (e.repeat) return;
    const flapKey = e.code === 'Space' || e.code === 'ArrowUp' || e.key === ' ';
    if (!flapKey) return;
    e.preventDefault();
    if (game.state === 'menu') {
      await unlock();
      game.goReady();
      return;
    }
    if (game.state === 'dead') {
      await unlock();
      game.goReady();
      return;
    }
    await unlock();
    game.inputFlap();
  }, { passive: false });

  window.addEventListener('resize', () => game.resize());
  window.addEventListener('orientationchange', () => setTimeout(() => game.resize(), 120));

  game.resize();
  game.goMenu();
  game.startLoop();
}

boot();
