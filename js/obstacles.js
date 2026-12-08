import {
  PIPE_W,
  GAP_START,
  GAP_MIN,
  SPEED_START,
  SPEED_MAX,
  SPAWN_DIST_START,
  SPAWN_DIST_MIN,
  DIFFICULTY_SCORE_SOFT,
  OBSTACLE_SKINS,
  SIGN_TEXTS,
  GROUND_H,
  CEILING_H,
} from './config.js';

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function difficultyFactor(score) {
  return clamp(score / DIFFICULTY_SCORE_SOFT, 0, 1);
}

export function currentSpeed(score) {
  const t = difficultyFactor(score);
  return SPEED_START + (SPEED_MAX - SPEED_START) * t;
}

export function currentGap(score) {
  const t = difficultyFactor(score);
  // Ease-out so early game stays forgiving
  const e = 1 - (1 - t) * (1 - t);
  return GAP_START - (GAP_START - GAP_MIN) * e;
}

export function currentSpawnDist(score) {
  const t = difficultyFactor(score);
  return SPAWN_DIST_START - (SPAWN_DIST_START - SPAWN_DIST_MIN) * t;
}

export class ObstaclePair {
  constructor(x, gapY, gap, skin, signText) {
    this.x = x;
    this.gapY = gapY;
    this.gap = gap;
    this.skin = skin;
    this.signText = signText;
    this.w = PIPE_W;
    this.passed = false;
  }

  topRect() {
    return {
      x: this.x,
      y: CEILING_H,
      w: this.w,
      h: this.gapY - this.gap / 2 - CEILING_H,
    };
  }

  bottomRect(worldH) {
    const top = this.gapY + this.gap / 2;
    return {
      x: this.x,
      y: top,
      w: this.w,
      h: worldH - GROUND_H - top,
    };
  }
}

export class ObstacleManager {
  constructor() {
    this.pairs = [];
    this.w = 420;
    this.h = 720;
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
  }

  reset() {
    this.pairs.length = 0;
  }

  spawn(score, extraX = 0) {
    const gap = currentGap(score);
    const margin = 48;
    const minCenter = CEILING_H + gap / 2 + margin;
    const maxCenter = this.h - GROUND_H - gap / 2 - margin;
    const gapY = minCenter + Math.random() * Math.max(1, maxCenter - minCenter);
    const skin = OBSTACLE_SKINS[(Math.random() * OBSTACLE_SKINS.length) | 0];
    const signText = SIGN_TEXTS[(Math.random() * SIGN_TEXTS.length) | 0];
    this.pairs.push(new ObstaclePair(this.w + 40 + extraX, gapY, gap, skin, signText));
  }

  update(dt, score, onScore) {
    const speed = currentSpeed(score);
    const dist = currentSpawnDist(score);

    for (const p of this.pairs) {
      p.x -= speed * dt;
      if (!p.passed && p.x + p.w < this.w * 0.28) {
        p.passed = true;
        onScore?.(p);
      }
    }

    this.pairs = this.pairs.filter((p) => p.x + p.w > -40);

    const last = this.pairs[this.pairs.length - 1];
    if (!last || this.w - last.x >= dist) {
      this.spawn(score);
    }

    return speed;
  }

  collides(hitbox) {
    for (const p of this.pairs) {
      const top = p.topRect();
      const bot = p.bottomRect(this.h);
      if (rectsOverlap(hitbox, top) || rectsOverlap(hitbox, bot)) return p;
    }
    return null;
  }

  draw(ctx) {
    for (const p of this.pairs) {
      const top = p.topRect();
      const bot = p.bottomRect(this.h);
      drawObstacle(ctx, top, p.skin, p.signText, true);
      drawObstacle(ctx, bot, p.skin, p.signText, false);
    }
  }
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function drawObstacle(ctx, r, skin, signText, isTop) {
  if (r.h < 8) return;
  ctx.save();
  switch (skin) {
    case 'crate':
      drawCrate(ctx, r, isTop);
      break;
    case 'barrier':
      drawBarrier(ctx, r, isTop);
      break;
    case 'tower':
      drawTower(ctx, r, isTop);
      break;
    case 'wood':
      drawWood(ctx, r, isTop);
      break;
    case 'bunker':
      drawBunker(ctx, r, isTop);
      break;
    case 'wagon':
      drawWagon(ctx, r, isTop);
      break;
    case 'sign':
    default:
      drawSign(ctx, r, isTop, signText);
      break;
  }
  ctx.restore();
}

function rim(ctx, r, isTop) {
  const rimH = 14;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  if (isTop) ctx.fillRect(r.x - 6, r.y + r.h - rimH, r.w + 12, rimH);
  else ctx.fillRect(r.x - 6, r.y, r.w + 12, rimH);
}

function drawCrate(ctx, r, isTop) {
  const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
  g.addColorStop(0, '#8b6a2e');
  g.addColorStop(0.5, '#c4a04a');
  g.addColorStop(1, '#6e5220');
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = '#3d2a10';
  ctx.lineWidth = 3;
  ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);

  const step = 28;
  for (let y = r.y + (isTop ? r.h % step : 0); y < r.y + r.h; y += step) {
    ctx.strokeStyle = 'rgba(60,40,10,0.45)';
    ctx.beginPath();
    ctx.moveTo(r.x + 4, y);
    ctx.lineTo(r.x + r.w - 4, y);
    ctx.stroke();
  }
  // 5LE stencil
  ctx.fillStyle = 'rgba(20,40,18,0.55)';
  ctx.font = '800 16px Nunito, system-ui';
  ctx.textAlign = 'center';
  const ty = isTop ? r.y + r.h - 28 : r.y + 28;
  if (r.h > 50) ctx.fillText('5LE', r.x + r.w / 2, ty);
  rim(ctx, r, isTop);
}

function drawBarrier(ctx, r, isTop) {
  const stripeH = 18;
  for (let i = 0; i < r.h; i += stripeH) {
    ctx.fillStyle = ((i / stripeH) | 0) % 2 === 0 ? '#e8c04a' : '#1a1a1a';
    const yy = r.y + i;
    const hh = Math.min(stripeH, r.y + r.h - yy);
    ctx.fillRect(r.x, yy, r.w, hh);
  }
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 3;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  rim(ctx, r, isTop);
}

function drawTower(ctx, r, isTop) {
  const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
  g.addColorStop(0, '#5a6570');
  g.addColorStop(0.5, '#8a96a2');
  g.addColorStop(1, '#3e4852');
  ctx.fillStyle = g;
  ctx.fillRect(r.x + 8, r.y, r.w - 16, r.h);
  ctx.fillStyle = '#2c343c';
  if (isTop) ctx.fillRect(r.x, r.y + r.h - 20, r.w, 20);
  else ctx.fillRect(r.x, r.y, r.w, 20);

  // Windows
  ctx.fillStyle = '#c9e8ff';
  const winY0 = isTop ? r.y + 16 : r.y + 28;
  for (let y = winY0; y < r.y + r.h - 24; y += 26) {
    ctx.fillRect(r.x + 18, y, 12, 12);
    ctx.fillRect(r.x + r.w - 30, y, 12, 12);
  }
  rim(ctx, r, isTop);
}

function drawWood(ctx, r, isTop) {
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  for (let i = 0; i < 4; i++) {
    const px = r.x + 10 + i * ((r.w - 20) / 3);
    ctx.strokeStyle = 'rgba(30,15,5,0.4)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px, r.y + 4);
    ctx.lineTo(px + (i % 2 ? 4 : -4), r.y + r.h - 4);
    ctx.stroke();
  }
  ctx.strokeStyle = '#3a2412';
  ctx.lineWidth = 3;
  ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  // Rope wrap near gap
  ctx.strokeStyle = '#c8a56a';
  ctx.lineWidth = 5;
  const ry = isTop ? r.y + r.h - 10 : r.y + 10;
  ctx.beginPath();
  ctx.moveTo(r.x - 2, ry);
  ctx.lineTo(r.x + r.w + 2, ry);
  ctx.stroke();
  rim(ctx, r, isTop);
}

function drawBunker(ctx, r, isTop) {
  ctx.fillStyle = '#4f5a42';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = '#2f3628';
  if (isTop) {
    ctx.beginPath();
    ctx.moveTo(r.x - 4, r.y + r.h);
    ctx.lineTo(r.x + r.w + 4, r.y + r.h);
    ctx.lineTo(r.x + r.w - 8, r.y + r.h - 22);
    ctx.lineTo(r.x + 8, r.y + r.h - 22);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(r.x - 4, r.y);
    ctx.lineTo(r.x + r.w + 4, r.y);
    ctx.lineTo(r.x + r.w - 8, r.y + 22);
    ctx.lineTo(r.x + 8, r.y + 22);
    ctx.closePath();
    ctx.fill();
  }
  // Slit
  ctx.fillStyle = '#111';
  const sy = isTop ? r.y + r.h - 40 : r.y + 30;
  if (r.h > 55) ctx.fillRect(r.x + 16, sy, r.w - 32, 6);
  ctx.fillStyle = 'rgba(255,210,74,0.35)';
  ctx.font = '800 13px Nunito';
  ctx.textAlign = 'center';
  if (r.h > 70) ctx.fillText('5LE', r.x + r.w / 2, isTop ? r.y + r.h - 50 : r.y + 50);
}

function drawWagon(ctx, r, isTop) {
  ctx.fillStyle = '#7a3030';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = '#3a1818';
  ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, 10);
  // Panels
  ctx.strokeStyle = '#a84848';
  ctx.lineWidth = 2;
  for (let y = r.y + 20; y < r.y + r.h - 10; y += 24) {
    ctx.strokeRect(r.x + 8, y, r.w - 16, 18);
  }
  // Wheels near gap edge
  ctx.fillStyle = '#222';
  const wy = isTop ? r.y + r.h - 8 : r.y + 8;
  ctx.beginPath();
  ctx.arc(r.x + 18, wy, 10, 0, Math.PI * 2);
  ctx.arc(r.x + r.w - 18, wy, 10, 0, Math.PI * 2);
  ctx.fill();
  rim(ctx, r, isTop);
}

function drawSign(ctx, r, isTop, text) {
  // Post
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(r.x + r.w / 2 - 8, r.y, 16, r.h);
  // Board near gap
  const bh = Math.min(70, r.h * 0.45);
  const by = isTop ? r.y + r.h - bh - 4 : r.y + 4;
  ctx.fillStyle = '#d94a3a';
  roundRect(ctx, r.x - 4, by, r.w + 8, bh, 8);
  ctx.fill();
  ctx.strokeStyle = '#fff8e7';
  ctx.lineWidth = 3;
  roundRect(ctx, r.x, by + 4, r.w, bh - 8, 6);
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.font = '900 18px Nunito, system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text || '5LE', r.x + r.w / 2, by + bh / 2);
  // Fill rest with faded panels for collision readability
  ctx.fillStyle = 'rgba(90,58,30,0.85)';
  if (isTop) ctx.fillRect(r.x + 10, r.y, r.w - 20, Math.max(0, by - r.y));
  else ctx.fillRect(r.x + 10, by + bh, r.w - 20, Math.max(0, r.y + r.h - by - bh));
}

function roundRect(ctx, x, y, w, h, rad) {
  const r = Math.min(rad, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
