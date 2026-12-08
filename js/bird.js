import {
  GRAVITY,
  FLAP_VELOCITY,
  MAX_FALL,
  BIRD_DRAW_W,
  BIRD_DRAW_H,
  BIRD_HIT_W,
  BIRD_HIT_H,
  BIRD_X_RATIO,
} from './config.js';

export class Bird {
  constructor(images) {
    this.frames = images;
    this.x = 0;
    this.y = 0;
    this.vy = 0;
    this.rot = 0;
    this.frame = 0;
    this.frameTimer = 0;
    this.flapBoost = 0;
    this.alive = true;
    this.w = BIRD_DRAW_W;
    this.h = BIRD_DRAW_H;
  }

  reset(worldW, worldH) {
    this.x = worldW * BIRD_X_RATIO;
    this.y = worldH * 0.42;
    this.vy = 0;
    this.rot = 0;
    this.frame = 0;
    this.frameTimer = 0;
    this.flapBoost = 0;
    this.alive = true;
  }

  flap() {
    if (!this.alive) return;
    this.vy = FLAP_VELOCITY;
    this.flapBoost = 0.18;
    this.frame = 0;
    this.frameTimer = 0;
  }

  update(dt) {
    if (!this.alive) {
      this.vy = Math.min(MAX_FALL, this.vy + GRAVITY * dt * 0.85);
      this.y += this.vy * dt;
      this.rot = Math.min(1.35, this.rot + 3.5 * dt);
      return;
    }

    this.vy = Math.min(MAX_FALL, this.vy + GRAVITY * dt);
    this.y += this.vy * dt;

    // Wing animation — faster while rising
    const flapSpeed = this.vy < 0 ? 14 : 7;
    this.frameTimer += dt * flapSpeed;
    if (this.frameTimer >= 1) {
      this.frameTimer = 0;
      this.frame = (this.frame + 1) % Math.max(1, this.frames.length);
    }

    // Target rotation from velocity
    let target = this.vy < 0 ? -0.55 : Math.min(1.2, this.vy / 700);
    if (this.flapBoost > 0) {
      this.flapBoost -= dt;
      target = -0.7;
    }
    this.rot += (target - this.rot) * Math.min(1, 10 * dt);
  }

  hitbox() {
    return {
      x: this.x - BIRD_HIT_W / 2,
      y: this.y - BIRD_HIT_H / 2,
      w: BIRD_HIT_W,
      h: BIRD_HIT_H,
    };
  }

  draw(ctx) {
    const img = this.frames[this.frame] || this.frames[0];
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, -this.w / 2, -this.h / 2, this.w, this.h);
    } else {
      this._fallback(ctx);
    }
    ctx.restore();
  }

  _fallback(ctx) {
    // Procedural Brodiro placeholder
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.ellipse(0, 4, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(6, -6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(-4, -2, 16, 5);
    ctx.fillStyle = '#f5c542';
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(28, -4);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c48a4a';
    ctx.beginPath();
    ctx.ellipse(-8, -2, 16, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}
