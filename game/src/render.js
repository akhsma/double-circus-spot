// Procedural canvas art for THE DOUBLE CIRCUS. No images, no fonts, no
// network: every object is bold vector shapes with a strong silhouette,
// drawn the same way in both rings so only declared mutations can differ.
import { rng, hashSeed, PANEL_W, PANEL_H } from './engine.js';

const INK = '#1b1035';
const WHITE = '#fff8ec';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}
function line(ctx, x1, y1, x2, y2, w, stroke) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = w; ctx.strokeStyle = stroke; ctx.lineCap = 'round'; ctx.stroke();
}
function starPath(ctx, x, y, r, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = rot + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}

// Each painter draws centred on (0,0) at scale s; flip is applied by caller.
const PAINTERS = {
  tent(ctx, o) {
    const s = o.s;
    tri(ctx, -s, s * 0.75, s, s * 0.75, 0, -s * 0.85, o.c);
    ctx.save(); ctx.beginPath();
    ctx.moveTo(-s, s * 0.75); ctx.lineTo(s, s * 0.75); ctx.lineTo(0, -s * 0.85); ctx.closePath(); ctx.clip();
    ctx.fillStyle = WHITE;
    for (let i = -3; i <= 3; i += 2) tri(ctx, i * s * 0.28 - s * 0.14, s * 0.8, i * s * 0.28 + s * 0.14, s * 0.8, 0, -s * 0.85, WHITE);
    ctx.restore();
    tri(ctx, -s * 0.24, s * 0.75, s * 0.24, s * 0.75, 0, s * 0.05, INK);
    line(ctx, 0, -s * 0.85, 0, -s * 1.18, 5, INK);
    tri(ctx, 0, -s * 1.18, s * 0.34, -s * 1.05, 0, -s * 0.92, '#ffd166');
    ctx.fillStyle = '#ffd166';
    for (let i = -4; i <= 4; i++) circle(ctx, i * s * 0.22, s * 0.75 - Math.abs(i) * s * 0.035, 5, '#ffd166');
  },
  wheel(ctx, o) {
    const s = o.s;
    line(ctx, -s * 0.55, s, 0, 0, 10, INK); line(ctx, s * 0.55, s, 0, 0, 10, INK);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.92, 0, Math.PI * 2);
    ctx.lineWidth = 9; ctx.strokeStyle = o.c; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
    ctx.lineWidth = 4; ctx.strokeStyle = WHITE; ctx.stroke();
    const cols = ['#e63946', '#06d6a0', '#4361ee', '#ef476f', '#ffd166', '#4cc9f0', '#ff8fab', '#f4a261'];
    for (let i = 0; i < o.n; i++) {
      const a = (i / o.n) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * s * 0.92, y = Math.sin(a) * s * 0.92;
      line(ctx, 0, 0, x, y, 4, WHITE);
      rr(ctx, x - s * 0.13, y - s * 0.02, s * 0.26, s * 0.24, 7);
      ctx.fillStyle = cols[i % cols.length]; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    }
    circle(ctx, 0, 0, s * 0.14, '#e63946');
    circle(ctx, 0, 0, s * 0.06, WHITE);
  },
  carousel(ctx, o) {
    const s = o.s;
    tri(ctx, -s, -s * 0.25, s, -s * 0.25, 0, -s * 0.95, o.c);
    ctx.save(); ctx.beginPath();
    ctx.moveTo(-s, -s * 0.25); ctx.lineTo(s, -s * 0.25); ctx.lineTo(0, -s * 0.95); ctx.closePath(); ctx.clip();
    for (let i = -3; i <= 3; i += 2) tri(ctx, i * s * 0.28 - s * 0.14, -s * 0.2, i * s * 0.28 + s * 0.14, -s * 0.2, 0, -s * 0.95, WHITE);
    ctx.restore();
    line(ctx, 0, -s * 0.95, 0, -s * 1.2, 5, INK);
    tri(ctx, 0, -s * 1.2, s * 0.3, -s * 1.08, 0, -s * 0.96, '#ffd166');
    rr(ctx, -s * 0.92, s * 0.62, s * 1.84, s * 0.22, 10); ctx.fillStyle = '#7b2d8b'; ctx.fill();
    const cols = ['#ffd166', '#06d6a0', '#4361ee', '#ef476f'];
    for (let i = 0; i < o.n; i++) {
      const x = -s * 0.66 + i * (s * 1.32 / Math.max(1, o.n - 1));
      const bob = (i % 2 ? -1 : 1) * s * 0.07;
      line(ctx, x, -s * 0.25, x, s * 0.62, 5, '#ffd166');
      // horse: body, neck/head, legs, tail, saddle
      ctx.fillStyle = WHITE;
      rr(ctx, x - s * 0.2, s * 0.12 + bob, s * 0.4, s * 0.2, s * 0.09); ctx.fill();
      tri(ctx, x + s * 0.12, s * 0.16 + bob, x + s * 0.34, -s * 0.12 + bob, x + s * 0.36, s * 0.1 + bob, WHITE);
      line(ctx, x - s * 0.14, s * 0.3 + bob, x - s * 0.2, s * 0.52 + bob, 6, WHITE);
      line(ctx, x + s * 0.14, s * 0.3 + bob, x + s * 0.22, s * 0.5 + bob, 6, WHITE);
      line(ctx, x - s * 0.2, s * 0.14 + bob, x - s * 0.34, s * 0.34 + bob, 7, cols[i % 4]);
      rr(ctx, x - s * 0.1, s * 0.08 + bob, s * 0.2, s * 0.14, 4); ctx.fillStyle = cols[i % 4]; ctx.fill();
      circle(ctx, x + s * 0.3, -s * 0.04 + bob, 3.5, INK);
    }
  },
  elephant(ctx, o) {
    const s = o.s;
    ctx.fillStyle = o.c;
    rr(ctx, -s * 0.75, -s * 0.45, s * 1.35, s * 0.95, s * 0.42); ctx.fill();
    circle(ctx, s * 0.62, -s * 0.28, s * 0.46, o.c);
    circle(ctx, s * 0.42, -s * 0.3, s * 0.34, 'rgba(0,0,0,0.18)'); // ear
    ctx.beginPath(); ctx.moveTo(s * 0.95, -s * 0.1);
    ctx.quadraticCurveTo(s * 1.25, s * 0.35, s * 1.02, s * 0.72);
    ctx.lineWidth = s * 0.24; ctx.strokeStyle = o.c; ctx.lineCap = 'round'; ctx.stroke();
    for (const lx of [-s * 0.5, s * 0.3]) { rr(ctx, lx, s * 0.35, s * 0.3, s * 0.55, 8); ctx.fillStyle = o.c; ctx.fill(); }
    line(ctx, -s * 0.75, -s * 0.3, -s * 0.98, s * 0.35, 7, o.c);
    rr(ctx, -s * 0.42, -s * 0.62, s * 0.72, s * 0.34, 8); ctx.fillStyle = '#e63946'; ctx.fill();
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) circle(ctx, -s * 0.24 + i * s * 0.24, -s * 0.45, 5, '#ffd166');
    circle(ctx, s * 0.74, -s * 0.38, s * 0.07, INK);
    tri(ctx, s * 0.88, s * 0.08, s * 1.18, s * 0.22, s * 0.86, s * 0.3, WHITE);
  },
  lion(ctx, o) {
    const s = o.s;
    ctx.fillStyle = o.c;
    rr(ctx, -s * 0.8, -s * 0.25, s * 1.25, s * 0.62, s * 0.3); ctx.fill();
    for (const lx of [-s * 0.62, s * 0.18]) { rr(ctx, lx, s * 0.25, s * 0.26, s * 0.55, 8); ctx.fillStyle = o.c; ctx.fill(); }
    line(ctx, -s * 0.8, -s * 0.15, -s * 1.12, -s * 0.55, 8, o.c);
    circle(ctx, -s * 1.14, -s * 0.6, s * 0.14, '#9c6644');
    // mane: sunburst
    ctx.fillStyle = '#bc6c25';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      tri(ctx, s * 0.55 + Math.cos(a) * s * 0.3, -s * 0.35 + Math.sin(a) * s * 0.3,
              s * 0.55 + Math.cos(a + 0.26) * s * 0.3, -s * 0.35 + Math.sin(a + 0.26) * s * 0.3,
              s * 0.55 + Math.cos(a + 0.13) * s * 0.62, -s * 0.35 + Math.sin(a + 0.13) * s * 0.62, '#bc6c25');
    }
    circle(ctx, s * 0.55, -s * 0.35, s * 0.38, o.c);
    circle(ctx, s * 0.44, -s * 0.42, s * 0.055, INK);
    circle(ctx, s * 0.68, -s * 0.42, s * 0.055, INK);
    tri(ctx, s * 0.5, -s * 0.28, s * 0.62, -s * 0.28, s * 0.56, -s * 0.18, '#e63946');
    ctx.beginPath(); ctx.arc(s * 0.56, -s * 0.16, s * 0.12, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  },
  clown(ctx, o) {
    const s = o.s;
    // body: baggy suit + big buttons
    tri(ctx, -s * 0.55, s * 0.95, s * 0.55, s * 0.95, 0, s * 0.05, o.c);
    circle(ctx, 0, s * 0.42, s * 0.11, '#ffd166');
    circle(ctx, 0, s * 0.68, s * 0.11, '#e63946');
    line(ctx, -s * 0.2, s * 0.3, -s * 0.78, -s * 0.05, s * 0.2, o.c);
    line(ctx, s * 0.2, s * 0.3, s * 0.78, -s * 0.05, s * 0.2, o.c);
    circle(ctx, -s * 0.82, -s * 0.08, s * 0.15, WHITE);
    circle(ctx, s * 0.82, -s * 0.08, s * 0.15, WHITE);
    // ruff collar
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.08 + i * 0.105);
      circle(ctx, Math.cos(a) * s * 0.42, s * 0.02 + Math.sin(a) * s * 0.3, s * 0.14, '#ffd166');
    }
    circle(ctx, 0, -s * 0.42, s * 0.46, WHITE);
    circle(ctx, -s * 0.46, -s * 0.55, s * 0.2, '#e63946'); // hair puffs
    circle(ctx, s * 0.46, -s * 0.55, s * 0.2, '#e63946');
    tri(ctx, -s * 0.22, -s * 0.78, s * 0.22, -s * 0.78, 0, -s * 1.25, '#4361ee');
    circle(ctx, 0, -s * 1.27, s * 0.11, '#ffd166');
    circle(ctx, -s * 0.17, -s * 0.5, s * 0.06, INK);
    circle(ctx, s * 0.17, -s * 0.5, s * 0.06, INK);
    circle(ctx, 0, -s * 0.36, s * 0.13, '#e63946');
    // one-sided flower: makes a Mirror Turn on a clown plainly visible
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      circle(ctx, -s * 0.34 + Math.cos(a) * s * 0.11, s * 0.3 + Math.sin(a) * s * 0.11, s * 0.09, '#ef476f');
    }
    circle(ctx, -s * 0.34, s * 0.3, s * 0.08, '#ffd166');
    ctx.beginPath(); ctx.arc(0, -s * 0.3, s * 0.26, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.lineWidth = 5; ctx.strokeStyle = '#e63946'; ctx.stroke();
  },
  rabbit(ctx, o) {
    const s = o.s;
    ctx.fillStyle = o.c;
    rr(ctx, -s * 0.55, s * 0.05, s * 1.1, s * 0.8, s * 0.4); ctx.fill();
    circle(ctx, s * 0.42, -s * 0.12, s * 0.42, o.c);
    for (const dx of [-0.12, 0.18]) {
      ctx.save(); ctx.translate(s * (0.42 + dx), -s * 0.45); ctx.rotate(dx * 1.4);
      rr(ctx, -s * 0.13, -s * 0.72, s * 0.26, s * 0.78, s * 0.13); ctx.fillStyle = o.c; ctx.fill();
      rr(ctx, -s * 0.06, -s * 0.6, s * 0.12, s * 0.55, s * 0.06); ctx.fillStyle = '#ff8fab'; ctx.fill();
      ctx.restore();
    }
    circle(ctx, -s * 0.62, s * 0.35, s * 0.2, WHITE);
    circle(ctx, s * 0.52, -s * 0.2, s * 0.06, INK);
    tri(ctx, s * 0.72, -s * 0.08, s * 0.86, -s * 0.02, s * 0.72, s * 0.04, '#ff8fab');
    rr(ctx, s * 0.3, s * 0.78, s * 0.55, s * 0.18, 8); ctx.fillStyle = o.c; ctx.fill();
  },
  dove(ctx, o) {
    const s = o.s;
    ctx.fillStyle = o.c;
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.85, s * 0.48, -0.25, 0, Math.PI * 2); ctx.fill();
    circle(ctx, s * 0.72, -s * 0.38, s * 0.3, o.c);
    tri(ctx, s * 0.95, -s * 0.42, s * 1.28, -s * 0.3, s * 0.95, -s * 0.22, '#ffb703');
    circle(ctx, s * 0.78, -s * 0.44, s * 0.06, INK);
    ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.2);
    ctx.quadraticCurveTo(-s * 0.7, -s * 1.05, -s * 1.15, -s * 0.75);
    ctx.quadraticCurveTo(-s * 0.55, -s * 0.35, s * 0.25, -s * 0.05);
    ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fill();
    tri(ctx, -s * 0.75, s * 0.15, -s * 1.25, s * 0.5, -s * 0.55, s * 0.42, o.c);
  },
  balloons(ctx, o) {
    const s = o.s;
    const cols = [o.c, '#ffd166', '#ef476f', '#4cc9f0', '#06d6a0'];
    const spots = [[0, -0.55], [-0.55, -0.15], [0.55, -0.15], [-0.3, -0.85], [0.32, -0.88]];
    for (let i = 0; i < Math.min(o.n, 5); i++) {
      const [dx, dy] = spots[i];
      ctx.beginPath(); ctx.moveTo(dx * s, dy * s + s * 0.42);
      ctx.quadraticCurveTo(dx * s * 0.4, s * 0.55, 0, s * 0.95);
      ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,248,236,0.85)'; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(dx * s, dy * s, s * 0.42, s * 0.52, 0, 0, Math.PI * 2);
      ctx.fillStyle = cols[i % cols.length]; ctx.fill();
      circle(ctx, dx * s - s * 0.14, dy * s - s * 0.2, s * 0.1, 'rgba(255,255,255,0.55)');
    }
  },
  lamp(ctx, o) {
    const s = o.s;
    line(ctx, 0, -s * 0.4, 0, s, 8, INK);
    rr(ctx, -s * 0.3, s * 0.92, s * 0.6, s * 0.14, 5); ctx.fillStyle = INK; ctx.fill();
    const glow = ctx.createRadialGradient(0, -s * 0.62, 4, 0, -s * 0.62, s * 0.95);
    glow.addColorStop(0, 'rgba(255,232,163,0.75)');
    glow.addColorStop(1, 'rgba(255,232,163,0)');
    circle(ctx, 0, -s * 0.62, s * 0.95, glow);
    tri(ctx, -s * 0.42, -s * 0.38, s * 0.42, -s * 0.38, 0, -s * 1.05, INK);
    circle(ctx, 0, -s * 0.62, s * 0.3, o.c);
    circle(ctx, 0, -s * 0.62, s * 0.16, WHITE);
  },
  sign(ctx, o) {
    const s = o.s;
    rr(ctx, -s * 1.35, -s * 0.52, s * 2.7, s * 1.04, s * 0.22);
    ctx.fillStyle = '#3a1c5e'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = o.c; ctx.stroke();
    ctx.fillStyle = o.c;
    const bulbs = 9;
    for (let i = 0; i < bulbs; i++) {
      const x = -s * 1.2 + (i * s * 2.4) / (bulbs - 1);
      circle(ctx, x, -s * 0.52, 4.5, o.c);
      circle(ctx, x, s * 0.52, 4.5, o.c);
    }
    ctx.fillStyle = WHITE;
    ctx.font = `900 ${Math.round(s * 0.62)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.label, 0, 2);
  },
  booth(ctx, o) {
    const s = o.s;
    rr(ctx, -s * 0.78, -s * 0.15, s * 1.56, s * 1.05, 8); ctx.fillStyle = o.c; ctx.fill();
    rr(ctx, -s * 0.55, s * 0.05, s * 1.1, s * 0.55, 8); ctx.fillStyle = INK; ctx.fill();
    rr(ctx, -s * 0.55, s * 0.05, s * 1.1, s * 0.16, 8); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
    // striped awning
    for (let i = 0; i < 6; i++) {
      const x = -s * 0.95 + i * s * 0.317;
      tri(ctx, x, -s * 0.12, x + s * 0.317, -s * 0.12, x + s * 0.16, -s * 0.72, i % 2 ? WHITE : o.c);
      circle(ctx, x + s * 0.16, -s * 0.12, s * 0.16, i % 2 ? WHITE : o.c);
    }
    rr(ctx, -s * 0.72, -s * 1.08, s * 1.44, s * 0.4, 9); ctx.fillStyle = '#3a1c5e'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffd166'; ctx.stroke();
    ctx.fillStyle = WHITE;
    ctx.font = `900 ${Math.round(s * 0.3)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.label, 0, -s * 0.87);
  },
  car(ctx, o) {
    const s = o.s;
    rr(ctx, -s, s * 0.05, s * 2, s * 0.55, s * 0.22); ctx.fillStyle = o.c; ctx.fill();
    rr(ctx, -s * 0.62, -s * 0.48, s * 1.24, s * 0.6, s * 0.24); ctx.fillStyle = o.c; ctx.fill();
    rr(ctx, -s * 0.5, -s * 0.38, s * 0.44, s * 0.42, 8); ctx.fillStyle = '#caf0f8'; ctx.fill();
    rr(ctx, s * 0.08, -s * 0.38, s * 0.44, s * 0.42, 8); ctx.fillStyle = '#caf0f8'; ctx.fill();
    circle(ctx, s * 0.88, s * 0.28, s * 0.13, '#ffd166');
    rr(ctx, -s * 1.06, s * 0.42, s * 0.2, s * 0.16, 5); ctx.fillStyle = '#adb5bd'; ctx.fill();
    rr(ctx, s * 0.86, s * 0.42, s * 0.2, s * 0.16, 5); ctx.fillStyle = '#adb5bd'; ctx.fill();
    for (const wx of [-s * 0.58, s * 0.58]) {
      circle(ctx, wx, s * 0.62, s * 0.27, INK);
      circle(ctx, wx, s * 0.62, s * 0.13, '#e9ecef');
    }
    starPath(ctx, 0, s * 0.32, s * 0.2); ctx.fillStyle = '#ffd166'; ctx.fill();
  },
  cage(ctx, o) {
    const s = o.s;
    rr(ctx, -s * 0.95, s * 0.72, s * 1.9, s * 0.2, 8); ctx.fillStyle = '#6c757d'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, s * 0.72, s * 0.95, Math.PI, 0);
    ctx.lineWidth = 8; ctx.strokeStyle = o.c; ctx.stroke();
    for (let i = -4; i <= 4; i++) {
      const x = i * s * 0.21;
      const top = s * 0.72 - Math.sqrt(Math.max(0, (s * 0.95) ** 2 - x * x));
      line(ctx, x, top, x, s * 0.72, 6, o.c);
    }
    line(ctx, -s * 0.95, s * 0.1, s * 0.95, s * 0.1, 6, o.c);
    circle(ctx, 0, -s * 0.32, s * 0.09, '#ffd166');
  },
  stage(ctx, o) {
    const s = o.s;
    rr(ctx, -s, s * 0.55, s * 2, s * 0.3, 8); ctx.fillStyle = '#5a189a'; ctx.fill();
    rr(ctx, -s, s * 0.55, s * 2, s * 0.1, 5); ctx.fillStyle = '#ffd166'; ctx.fill();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * s, -s * 0.95);
      ctx.quadraticCurveTo(side * s * 0.55, -s * 0.1, side * s * 0.82, s * 0.55);
      ctx.lineTo(side * s, s * 0.55); ctx.closePath();
      ctx.fillStyle = '#c9184a'; ctx.fill();
    }
    rr(ctx, -s, -s * 1.05, s * 2, s * 0.24, 10); ctx.fillStyle = '#c9184a'; ctx.fill();
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 11; i++) circle(ctx, -s * 0.9 + i * s * 0.18, -s * 0.8, 5, '#ffd166');
    starPath(ctx, 0, -s * 0.93, s * 0.11); ctx.fillStyle = '#ffd166'; ctx.fill();
  },
  hat(ctx, o) {
    const s = o.s;
    ctx.beginPath(); ctx.ellipse(0, s * 0.55, s * 0.95, s * 0.24, 0, 0, Math.PI * 2);
    ctx.fillStyle = o.c; ctx.fill();
    rr(ctx, -s * 0.58, -s * 0.75, s * 1.16, s * 1.3, 10); ctx.fillStyle = o.c; ctx.fill();
    rr(ctx, -s * 0.58, s * 0.22, s * 1.16, s * 0.3, 6); ctx.fillStyle = '#e63946'; ctx.fill();
    starPath(ctx, 0, s * 0.37, s * 0.13); ctx.fillStyle = '#ffd166'; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, -s * 0.45, -s * 0.68, s * 0.2, s * 1.15, 8); ctx.fill();
  },
  cannon(ctx, o) {
    const s = o.s;
    ctx.save(); ctx.rotate(-0.62);
    rr(ctx, -s * 0.15, -s * 0.3, s * 1.5, s * 0.6, s * 0.28); ctx.fillStyle = o.c; ctx.fill();
    rr(ctx, s * 1.05, -s * 0.38, s * 0.34, s * 0.76, s * 0.16); ctx.fillStyle = '#343a40'; ctx.fill();
    circle(ctx, s * 1.39, 0, s * 0.3, INK);
    rr(ctx, s * 0.35, -s * 0.34, s * 0.16, s * 0.68, 6); ctx.fillStyle = '#ffd166'; ctx.fill();
    ctx.restore();
    circle(ctx, -s * 0.35, s * 0.62, s * 0.34, '#9c6644');
    circle(ctx, -s * 0.35, s * 0.62, s * 0.15, '#6f4518');
    circle(ctx, s * 0.45, s * 0.7, s * 0.26, '#9c6644');
    circle(ctx, s * 0.45, s * 0.7, s * 0.11, '#6f4518');
    starPath(ctx, -s * 0.05, s * 0.05, s * 0.22); ctx.fillStyle = '#ffd166'; ctx.fill();
  },
  trapeze(ctx, o) {
    const s = o.s;
    line(ctx, -s * 0.7, -s * 1.15, -s * 0.7, 0, 5, WHITE);
    line(ctx, s * 0.7, -s * 1.15, s * 0.7, 0, 5, WHITE);
    line(ctx, -s * 0.85, 0, s * 0.85, 0, 11, o.c);
    circle(ctx, -s * 0.85, 0, 9, '#ffd166');
    circle(ctx, s * 0.85, 0, 9, '#ffd166');
  },
  acrobat(ctx, o) {
    const s = o.s;
    line(ctx, 0, -s * 0.15, 0, s * 0.45, s * 0.34, o.c); // torso
    circle(ctx, 0, -s * 0.42, s * 0.27, '#f1c27d');
    ctx.beginPath(); ctx.arc(0, -s * 0.5, s * 0.27, Math.PI, 0); ctx.fillStyle = INK; ctx.fill();
    line(ctx, 0, -s * 0.05, -s * 0.85, -s * 0.55, s * 0.17, o.c);
    line(ctx, 0, -s * 0.05, s * 0.85, -s * 0.55, s * 0.17, o.c);
    circle(ctx, -s * 0.88, -s * 0.57, s * 0.12, '#f1c27d');
    circle(ctx, s * 0.88, -s * 0.57, s * 0.12, '#f1c27d');
    line(ctx, 0, s * 0.45, -s * 0.55, s * 1.05, s * 0.2, o.c);
    line(ctx, 0, s * 0.45, s * 0.55, s * 1.05, s * 0.2, o.c);
    starPath(ctx, 0, s * 0.16, s * 0.17); ctx.fillStyle = '#ffd166'; ctx.fill();
    // diagonal sash: makes a Mirror Turn on an acrobat plainly visible
    line(ctx, -s * 0.3, -s * 0.12, s * 0.34, s * 0.48, s * 0.16, '#ef476f');
  },
  tightrope(ctx, o) {
    const s = o.s;
    line(ctx, -s, 0, s, 0, 5, o.c);
    line(ctx, -s, 0, -s, s * 0.85, 9, INK);
    line(ctx, s, 0, s, s * 0.85, 9, INK);
    for (const side of [-1, 1]) {
      tri(ctx, side * s, -s * 0.02, side * s * 0.86, -s * 0.14, side * s, -s * 0.26, '#e63946');
    }
  },
  hoop(ctx, o) {
    const s = o.s;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2);
    ctx.lineWidth = s * 0.16; ctx.strokeStyle = o.c; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, s * 0.85, -0.4, 0.7);
    ctx.lineWidth = s * 0.16; ctx.strokeStyle = '#ffd166'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, s * 0.85, Math.PI - 0.4, Math.PI + 0.7);
    ctx.strokeStyle = '#ffd166'; ctx.stroke();
  },
  umbrella(ctx, o) {
    const s = o.s;
    ctx.beginPath(); ctx.arc(0, s * 0.15, s * 0.95, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = o.c; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(0, s * 0.15, s * 0.95, Math.PI, 0); ctx.closePath(); ctx.clip();
    ctx.fillStyle = WHITE;
    for (let i = -2; i <= 2; i += 2) tri(ctx, i * s * 0.38 - s * 0.19, s * 0.2, i * s * 0.38 + s * 0.19, s * 0.2, 0, -s * 0.85, WHITE);
    ctx.restore();
    ctx.fillStyle = o.c;
    for (let i = 0; i < 5; i++) circle(ctx, -s * 0.76 + i * s * 0.38, s * 0.15, s * 0.19, i % 2 ? WHITE : o.c);
    line(ctx, 0, -s * 0.8, 0, s * 0.95, 6, INK);
    ctx.beginPath(); ctx.arc(s * 0.16, s * 0.95, s * 0.16, Math.PI, 0, true);
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  },
  lollipop(ctx, o) {
    const s = o.s;
    line(ctx, 0, s * 0.2, 0, s * 1.05, 9, WHITE);
    circle(ctx, 0, -s * 0.25, s * 0.72, o.c);
    ctx.lineWidth = s * 0.13; ctx.strokeStyle = WHITE;
    ctx.beginPath();
    for (let t = 0; t <= Math.PI * 5; t += 0.15) {
      const r = (t / (Math.PI * 5)) * s * 0.6;
      const x = Math.cos(t) * r, y = -s * 0.25 + Math.sin(t) * r;
      t === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  },
  popcorn(ctx, o) {
    const s = o.s;
    tri(ctx, -s * 0.62, -s * 0.25, s * 0.62, -s * 0.25, s * 0.42, s * 0.95, '#e63946');
    ctx.save(); ctx.beginPath();
    ctx.moveTo(-s * 0.62, -s * 0.25); ctx.lineTo(s * 0.62, -s * 0.25); ctx.lineTo(s * 0.42, s * 0.95); ctx.lineTo(-s * 0.42, s * 0.95); ctx.closePath(); ctx.clip();
    ctx.fillStyle = WHITE;
    for (let i = -1; i <= 1; i += 2) { rr(ctx, i * s * 0.34 - s * 0.13, -s * 0.3, s * 0.26, s * 1.3, 6); ctx.fill(); }
    ctx.restore();
    const kernels = [[-0.42, -0.42], [0, -0.58], [0.42, -0.42], [-0.2, -0.78], [0.22, -0.8], [0, -0.95], [-0.55, -0.62]];
    for (let i = 0; i < Math.min(o.n + 2, kernels.length); i++) {
      const [dx, dy] = kernels[i];
      circle(ctx, dx * s, dy * s, s * 0.24, o.c);
      circle(ctx, dx * s - s * 0.07, dy * s - s * 0.07, s * 0.09, '#ffd166');
    }
  },
  drum(ctx, o) {
    const s = o.s;
    rr(ctx, -s * 0.75, -s * 0.55, s * 1.5, s * 1.15, 10); ctx.fillStyle = o.c; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -s * 0.55, s * 0.75, s * 0.24, 0, 0, Math.PI * 2);
    ctx.fillStyle = WHITE; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const x = -s * 0.75 + i * s * 0.375;
      i % 2 ? ctx.lineTo(x, s * 0.5) : ctx.lineTo(x, -s * 0.35);
    }
    ctx.stroke();
    line(ctx, -s * 0.9, -s * 1.05, -s * 0.2, -s * 0.62, 6, '#c98a4b');
    line(ctx, s * 0.9, -s * 1.05, s * 0.2, -s * 0.62, 6, '#c98a4b');
    circle(ctx, -s * 0.92, -s * 1.07, s * 0.11, '#c98a4b');
    circle(ctx, s * 0.92, -s * 1.07, s * 0.11, '#c98a4b');
  },
  crate(ctx, o) {
    const s = o.s;
    rr(ctx, -s * 0.85, -s * 0.85, s * 1.7, s * 1.7, 8); ctx.fillStyle = o.c; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, -s * 0.85, -s * 0.85, s * 1.7, s * 1.7, 8); ctx.stroke();
    line(ctx, -s * 0.85, -s * 0.85, s * 0.85, s * 0.85, 7, 'rgba(0,0,0,0.35)');
    line(ctx, s * 0.85, -s * 0.85, -s * 0.85, s * 0.85, 7, 'rgba(0,0,0,0.35)');
    starPath(ctx, 0, 0, s * 0.34); ctx.fillStyle = '#ffd166'; ctx.fill();
  },
  ball(ctx, o) {
    const s = o.s;
    circle(ctx, 0, 0, s * 0.9, o.c);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, s * 0.9, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = WHITE;
    rr(ctx, -s * 0.95, -s * 0.28, s * 1.9, s * 0.56, 4); ctx.fill();
    ctx.fillStyle = '#ffd166';
    rr(ctx, -s * 0.28, -s * 0.95, s * 0.56, s * 1.9, 4); ctx.fill();
    ctx.restore();
    circle(ctx, -s * 0.3, -s * 0.35, s * 0.16, 'rgba(255,255,255,0.6)');
  },
  moon(ctx, o) {
    const s = o.s;
    // crescent as a single filled path (outer arc + inner arc), so it sits
    // cleanly over any sky without erasing what is behind it
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.85, Math.PI * 0.32, Math.PI * 1.68, false);
    ctx.arc(s * 0.48, 0, s * 0.72, Math.PI * 1.62, Math.PI * 0.38, true);
    ctx.closePath();
    ctx.fillStyle = o.c; ctx.fill();
    circle(ctx, -s * 0.38, s * 0.28, s * 0.12, 'rgba(0,0,0,0.14)');
    circle(ctx, -s * 0.18, -s * 0.42, s * 0.09, 'rgba(0,0,0,0.14)');
  },
  star(ctx, o) {
    starPath(ctx, 0, 0, o.s);
    ctx.fillStyle = o.c; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(27,16,53,0.45)'; ctx.stroke();
    circle(ctx, 0, 0, o.s * 0.18, WHITE);
  },
  tree(ctx, o) {
    const s = o.s;
    rr(ctx, -s * 0.13, s * 0.25, s * 0.26, s * 0.8, 6); ctx.fillStyle = '#6f4518'; ctx.fill();
    circle(ctx, 0, -s * 0.35, s * 0.72, o.c);
    circle(ctx, -s * 0.55, s * 0.05, s * 0.48, o.c);
    circle(ctx, s * 0.55, s * 0.05, s * 0.48, o.c);
    circle(ctx, -s * 0.25, -s * 0.5, s * 0.1, '#e63946');
    circle(ctx, s * 0.3, -s * 0.2, s * 0.1, '#ffd166');
    circle(ctx, s * 0.05, s * 0.15, s * 0.1, '#ef476f');
  },
  bunting(ctx, o) {
    const s = o.s;
    const cols = [o.c, '#ffd166', '#06d6a0', '#4361ee', '#ef476f'];
    ctx.beginPath(); ctx.moveTo(-s * 2.6, -s * 0.3);
    ctx.quadraticCurveTo(0, s * 0.55, s * 2.6, -s * 0.3);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,248,236,0.9)'; ctx.stroke();
    for (let i = 0; i < o.n; i++) {
      const t = (i + 0.5) / o.n;
      const x = -s * 2.6 + t * s * 5.2;
      const y = -s * 0.3 + Math.sin(t * Math.PI) * s * 0.42;
      tri(ctx, x - s * 0.24, y, x + s * 0.24, y, x, y + s * 0.55, cols[i % cols.length]);
    }
  },
  firework(ctx, o) {
    const s = o.s;
    for (let i = 0; i < o.n; i++) {
      const a = (i / o.n) * Math.PI * 2;
      const r1 = s * 0.25, r2 = s * (0.85 + (i % 2) * 0.2);
      line(ctx, Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * r2, Math.sin(a) * r2, 6, o.c);
      circle(ctx, Math.cos(a) * r2, Math.sin(a) * r2, 6, WHITE);
    }
    circle(ctx, 0, 0, s * 0.16, '#ffd166');
  },
};

export const KINDS = Object.keys(PAINTERS);

// Draw one object with its ground shadow (shadow direction is a mutation).
export function drawObject(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  // shadow first, unflipped, offset by direction
  ctx.beginPath();
  ctx.ellipse(o.shadow * o.s * 0.35, o.s * 0.92, o.s * 0.72, o.s * 0.16, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,5,30,0.28)';
  ctx.fill();
  if (o.flip) ctx.scale(-1, 1);
  PAINTERS[o.kind](ctx, o);
  ctx.restore();
}

// Seeded set dressing: identical in both rings for a given scene+seed.
export function drawBackdrop(ctx, scene, seed) {
  const rand = rng(hashSeed(scene.id) ^ (seed * 2654435761));
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, scene.sky[0]);
  grad.addColorStop(1, scene.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // stars
  for (let i = 0; i < 46; i++) {
    const x = rand() * PANEL_W, y = rand() * PANEL_H * 0.62, r = 1 + rand() * 2.4;
    ctx.globalAlpha = 0.35 + rand() * 0.6;
    circle(ctx, x, y, r, WHITE);
  }
  ctx.globalAlpha = 1;
  // distant tent silhouettes + hills
  ctx.fillStyle = scene.hill;
  ctx.beginPath();
  ctx.moveTo(0, PANEL_H * 0.78);
  for (let x = 0; x <= PANEL_W; x += 60) ctx.lineTo(x, PANEL_H * 0.78 - Math.sin(x * 0.013 + seed) * 16 - 8);
  ctx.lineTo(PANEL_W, PANEL_H); ctx.lineTo(0, PANEL_H); ctx.closePath(); ctx.fill();
  for (const [tx, ts] of [[70, 52], [530, 62], [300, 40]]) {
    tri(ctx, tx - ts, PANEL_H * 0.8, tx + ts, PANEL_H * 0.8, tx, PANEL_H * 0.8 - ts * 1.5, scene.hill);
  }
  // ground
  ctx.fillStyle = scene.ground;
  ctx.fillRect(0, PANEL_H * 0.84, PANEL_W, PANEL_H * 0.16);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, PANEL_H * 0.84, PANEL_W, 5);
  // confetti dots on the ground, seeded
  const cols = ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0'];
  for (let i = 0; i < 26; i++) {
    circle(ctx, rand() * PANEL_W, PANEL_H * 0.86 + rand() * PANEL_H * 0.12, 3, cols[i % 4]);
  }
}

export function drawPanel(ctx, scene, objects, seed) {
  drawBackdrop(ctx, scene, seed);
  // paint far (small y) first so nearer objects overlap naturally
  const sorted = [...objects].sort((a, b) => a.y - b.y);
  for (const o of sorted) drawObject(ctx, o);
}
