import {
  DESIGN_W,
  DESIGN_H,
  GROUND_H,
  CEILING_H,
} from './config.js';
import { Background } from './background.js';
import { Bird } from './bird.js';
import { ObstacleManager } from './obstacles.js';
import { ParticleSystem } from './particles.js';
import { loadBest, saveBest } from './storage.js';

/** @typedef {'menu'|'ready'|'playing'|'dead'} GameState */

export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ audio: import('./audio.js').AudioBus, ui: import('./ui.js').UI, frames: HTMLImageElement[] }} deps
   */
  constructor(canvas, deps) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = deps.audio;
    this.ui = deps.ui;
    this.bg = new Background();
    this.bird = new Bird(deps.frames);
    this.obstacles = new ObstacleManager();
    this.fx = new ParticleSystem();
    /** @type {GameState} */
    this.state = 'menu';
    this.score = 0;
    this.best = loadBest();
    this.time = 0;
    this.shake = 0;
    this.flash = 0;
    this.deadTimer = 0;
    this.worldW = DESIGN_W;
    this.worldH = DESIGN_H;
    this.dpr = 1;
    this._raf = 0;
    this._last = 0;
    this._running = false;
  }

  startLoop() {
    if (this._running) return;
    this._running = true;
    this._last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.033, (now - this._last) / 1000);
      this._last = now;
      this.update(dt);
      this.draw();
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  resize() {
    const parent = this.canvas.parentElement || document.body;
    const cssW = parent.clientWidth || window.innerWidth;
    const cssH = parent.clientHeight || window.innerHeight;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    // Fixed logical world — letterboxed so physics stay fair on PC & mobile
    this.worldW = DESIGN_W;
    this.worldH = DESIGN_H;

    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    this.canvas.style.width = cssW + 'px';
    this.canvas.style.height = cssH + 'px';

    this.bg.resize(this.worldW, this.worldH);
    this.obstacles.resize(this.worldW, this.worldH);

    if (this.state === 'menu' || this.state === 'ready') {
      this.bird.reset(this.worldW, this.worldH);
    }
  }

  goMenu() {
    this.state = 'menu';
    this.score = 0;
    this.obstacles.reset();
    this.fx.clear();
    this.shake = 0;
    this.flash = 0;
    this.bird.reset(this.worldW, this.worldH);
    this.bird.alive = true;
    this.ui.showMenu();
  }

  goReady() {
    this.state = 'ready';
    this.score = 0;
    this.obstacles.reset();
    this.fx.clear();
    this.shake = 0;
    this.flash = 0;
    this.bird.reset(this.worldW, this.worldH);
    this.ui.showReady();
  }

  flap() {
    if (this.state === 'dead') return;
    if (this.state === 'menu') return;
    if (this.state === 'ready') {
      this.state = 'playing';
      this.ui.showPlaying();
      this.obstacles.spawn(0, 120);
    }
    this.bird.flap();
    this.audio.flap();
    this.fx.feathers(this.bird.x - 8, this.bird.y + 6, 6);
    this.fx.dust(this.bird.x, this.bird.y + 10, 5);
  }

  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);

    if (this.state === 'menu' || this.state === 'ready') {
      this.bg.update(dt, 40);
      // Idle bob
      this.bird.y = this.worldH * 0.42 + Math.sin(this.time * 2.6) * 10;
      this.bird.vy = Math.cos(this.time * 2.6) * 20;
      this.bird.rot = Math.sin(this.time * 2.6) * 0.15;
      this.bird.frameTimer += dt * 8;
      if (this.bird.frameTimer >= 1) {
        this.bird.frameTimer = 0;
        this.bird.frame = (this.bird.frame + 1) % Math.max(1, this.bird.frames.length);
      }
      this.fx.update(dt);
      return;
    }

    if (this.state === 'playing') {
      this.bird.update(dt);
      const scrollSpeed = this.obstacles.update(dt, this.score, (pair) => {
        this.score += 1;
        this.ui.setScore(this.score);
        this.audio.score();
        this.fx.scorePop(pair.x + pair.w / 2, pair.gapY, '+1');
      });
      this.bg.update(dt, scrollSpeed);
      this._checkCollisions();
    } else if (this.state === 'dead') {
      this.bird.update(dt);
      this.bg.update(dt, 20);
      this.deadTimer += dt;
    }

    this.fx.update(dt);
  }

  _checkCollisions() {
    const hb = this.bird.hitbox();
    const gy = this.worldH - GROUND_H;

    if (hb.y <= CEILING_H) {
      this._die(this.bird.x, CEILING_H + 8);
      return;
    }
    if (hb.y + hb.h >= gy) {
      this._die(this.bird.x, gy);
      return;
    }

    const hit = this.obstacles.collides(hb);
    if (hit) {
      this._die(this.bird.x, this.bird.y);
    }
  }

  _die(ix, iy) {
    if (this.state !== 'playing') return;
    this.state = 'dead';
    this.bird.alive = false;
    this.deadTimer = 0;
    this.shake = 0.45;
    this.flash = 0.22;
    this.fx.impact(ix, iy);
    this.fx.feathers(ix, iy, 14);
    this.audio.hit();

    const prev = this.best;
    const isNew = this.score > prev;
    this.best = saveBest(this.score);
    if (isNew) {
      this.audio.record();
      this.fx.recordBurst(this.worldW / 2, this.worldH * 0.35);
    } else {
      this.audio.gameOver();
    }

    // Brief delay before end screen for impact readability
    setTimeout(() => {
      if (this.state !== 'dead') return;
      this.ui.showEnd({
        score: this.score,
        best: this.best,
        isNewRecord: isNew,
      });
    }, 650);
  }

  draw() {
    const ctx = this.ctx;
    const cssW = this.canvas.clientWidth;
    const cssH = this.canvas.clientHeight;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Letterbox fill
    ctx.fillStyle = '#1a4060';
    ctx.fillRect(0, 0, cssW, cssH);

    const scale = Math.min(cssW / this.worldW, cssH / this.worldH);
    const ox = (cssW - this.worldW * scale) / 2;
    const oy = (cssH - this.worldH * scale) / 2;

    let sx = 0;
    let sy = 0;
    if (this.shake > 0) {
      const mag = this.shake * 10;
      sx = (Math.random() - 0.5) * mag;
      sy = (Math.random() - 0.5) * mag;
    }

    ctx.save();
    ctx.translate(ox + sx, oy + sy);
    ctx.scale(scale, scale);

    this.bg.draw(ctx, this.time);
    if (this.state !== 'menu') this.obstacles.draw(ctx);
    this.bird.draw(ctx);
    this.fx.draw(ctx);

    // Soft vignette
    const vig = ctx.createRadialGradient(
      this.worldW / 2,
      this.worldH / 2,
      this.worldH * 0.35,
      this.worldW / 2,
      this.worldH / 2,
      this.worldH * 0.85,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,20,30,0.18)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.worldW, this.worldH);

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,230,180,${this.flash * 0.55})`;
      ctx.fillRect(0, 0, this.worldW, this.worldH);
    }

    ctx.restore();
  }

  inputFlap() {
    if (this.state === 'menu' || this.state === 'dead') return;
    this.flap();
  }
}
