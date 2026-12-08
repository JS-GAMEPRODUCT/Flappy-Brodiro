export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.floatTexts = [];
  }

  clear() {
    this.particles.length = 0;
    this.floatTexts.length = 0;
  }

  feathers(x, y, count = 8) {
    const colors = ['#8b4e2a', '#c48a4a', '#f0e6d0', '#2a2420'];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const sp = 50 + Math.random() * 140;
      this.particles.push({
        kind: 'feather',
        x, y,
        vx: Math.cos(a) * sp * (Math.random() > 0.5 ? 1 : -1) * 0.5,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.4,
        max: 0.85,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 10,
        color: colors[i % colors.length],
        size: 3 + Math.random() * 5,
      });
    }
  }

  dust(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 40,
        vy: -20 - Math.random() * 40,
        life: 0.3 + Math.random() * 0.25,
        max: 0.55,
        color: 'rgba(255,255,255,0.7)',
        size: 2 + Math.random() * 3,
      });
    }
  }

  impact(x, y) {
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 80 + Math.random() * 220;
      this.particles.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.35,
        max: 0.7,
        color: i % 2 ? '#ffd24a' : '#fff8e7',
        size: 2 + Math.random() * 4,
      });
    }
    this.particles.push({
      kind: 'ring',
      x, y,
      vx: 0, vy: 0,
      life: 0.4,
      max: 0.4,
      color: 'rgba(255,210,74,0.85)',
      size: 12,
    });
  }

  scorePop(x, y, text = '+1') {
    this.floatTexts.push({
      x, y,
      text,
      life: 0.7,
      max: 0.7,
      color: '#ffe566',
    });
  }

  recordBurst(x, y) {
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const sp = 60 + Math.random() * 160;
      this.particles.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.6 + Math.random() * 0.4,
        max: 1,
        color: i % 3 === 0 ? '#ffd24a' : '#fff',
        size: 2 + Math.random() * 3,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'feather' || p.kind === 'dust') p.vy += 280 * dt;
      if (p.vr) p.rot += p.vr * dt;
      if (p.kind === 'ring') p.size += 90 * dt;
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const t = this.floatTexts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.floatTexts.splice(i, 1);
        continue;
      }
      t.y -= 40 * dt;
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.max);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'feather') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const t of this.floatTexts) {
      const a = Math.max(0, t.life / t.max);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '800 22px Nunito, system-ui, sans-serif';
      ctx.fillStyle = t.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 3;
      ctx.textAlign = 'center';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
