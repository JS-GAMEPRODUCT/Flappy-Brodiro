import { GROUND_H } from './config.js';

/** Parallax sky / lake / nature décor — same universe as Chasse le Brodiro */
export class Background {
  constructor() {
    this.w = 420;
    this.h = 720;
    this.clouds = [];
    this.hills = [];
    this.reeds = [];
    this.scroll = 0;
    this._init();
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    this._init();
  }

  _init() {
    const w = this.w;
    const h = this.h;
    this.clouds = Array.from({ length: 5 }, (_, i) => ({
      x: (i / 5) * w + Math.random() * 40,
      y: 36 + Math.random() * h * 0.22,
      s: 0.55 + Math.random() * 0.7,
      speed: 12 + Math.random() * 18,
    }));
    this.hills = [
      { x: 0, h: 70, color: '#3f9a48' },
      { x: w * 0.35, h: 95, color: '#348540' },
      { x: w * 0.7, h: 80, color: '#2f7a3a' },
    ];
    this.reeds = Array.from({ length: 14 }, (_, i) => ({
      x: 20 + (i / 14) * (w - 40),
      h: 28 + Math.random() * 34,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  update(dt, speed) {
    this.scroll += speed * dt;
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > this.w + 100) c.x = -100;
    }
  }

  groundY() {
    return this.h - GROUND_H;
  }

  draw(ctx, time) {
    const w = this.w;
    const h = this.h;
    const gy = this.groundY();

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, '#3a9fe0');
    sky.addColorStop(0.45, '#7ec8f0');
    sky.addColorStop(0.78, '#b7e4a8');
    sky.addColorStop(1, '#6cbc6a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, gy);

    // Soft sun
    const sunX = w * 0.82;
    const sunY = h * 0.14;
    const sun = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 70);
    sun.addColorStop(0, 'rgba(255, 240, 170, 0.95)');
    sun.addColorStop(0.4, 'rgba(255, 220, 120, 0.35)');
    sun.addColorStop(1, 'rgba(255, 220, 120, 0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 70, 0, Math.PI * 2);
    ctx.fill();

    // Clouds
    for (const c of this.clouds) this._cloud(ctx, c.x, c.y, c.s);

    // Distant hills
    for (const hill of this.hills) {
      const hx = ((hill.x - this.scroll * 0.15) % (w + 160) + w + 160) % (w + 160) - 80;
      ctx.fillStyle = hill.color;
      ctx.beginPath();
      ctx.moveTo(hx - 90, gy);
      ctx.quadraticCurveTo(hx, gy - hill.h, hx + 90, gy);
      ctx.closePath();
      ctx.fill();
    }

    // Lake strip
    const lakeY = gy - 36;
    const lake = ctx.createLinearGradient(0, lakeY, 0, gy);
    lake.addColorStop(0, 'rgba(70, 160, 210, 0.55)');
    lake.addColorStop(1, 'rgba(40, 120, 170, 0.35)');
    ctx.fillStyle = lake;
    ctx.fillRect(0, lakeY, w, gy - lakeY);

    // Lilypads
    ctx.fillStyle = '#3e9a45';
    for (let i = 0; i < 5; i++) {
      const lx = ((i * 95 - this.scroll * 0.35) % (w + 40) + w + 40) % (w + 40) - 20;
      const ly = lakeY + 10 + (i % 3) * 6;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reeds
    for (const r of this.reeds) {
      const sway = Math.sin(time * 2.2 + r.phase) * 4;
      ctx.strokeStyle = '#2d6b32';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(r.x, gy);
      ctx.quadraticCurveTo(r.x + sway, gy - r.h * 0.5, r.x + sway * 1.4, gy - r.h);
      ctx.stroke();
    }

    // Ground
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(0, gy, w, GROUND_H);
    ctx.fillStyle = '#3f9a48';
    ctx.fillRect(0, gy, w, 18);

    // Grass tufts scrolling
    ctx.fillStyle = '#2f7a38';
    const grassStep = 22;
    const gOff = -(this.scroll % grassStep);
    for (let x = gOff; x < w + grassStep; x += grassStep) {
      ctx.beginPath();
      ctx.moveTo(x, gy + 4);
      ctx.lineTo(x + 5, gy - 10);
      ctx.lineTo(x + 10, gy + 4);
      ctx.fill();
    }

    // Dirt stripes
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    const dirtStep = 36;
    const dOff = -((this.scroll * 1.05) % dirtStep);
    for (let x = dOff; x < w + dirtStep; x += dirtStep) {
      ctx.fillRect(x, gy + 28, 18, 6);
    }
  }

  _cloud(ctx, x, y, s) {
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.ellipse(x, y, 28 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 22 * s, y + 2 * s, 22 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 20 * s, y + 4 * s, 18 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
