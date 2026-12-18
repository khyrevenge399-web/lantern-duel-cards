// Procedural art for Lantern Duel: the festival-night table, hanging
// lanterns, card faces and backs, suit emblems and little guardian beasts.
// Everything is drawn on canvas — no image files.

import { W, H, SUITS } from './config.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, t, dim = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#141c44');
  sky.addColorStop(0.55, '#1d2a5e');
  sky.addColorStop(1, '#0d1230');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // stars
  ctx.fillStyle = 'rgba(255,244,200,0.8)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % W;
    const y = (i * 97.7) % 300;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.001 + i));
    ctx.globalAlpha = 0.25 + 0.55 * tw;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // moon
  const moon = ctx.createRadialGradient(1140, 84, 8, 1140, 84, 90);
  moon.addColorStop(0, 'rgba(255,240,190,0.95)');
  moon.addColorStop(0.35, 'rgba(255,240,190,0.35)');
  moon.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(1020, 0, 240, 210);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(1140, 84, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(220,190,120,0.5)';
  ctx.beginPath(); ctx.arc(1128, 74, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1152, 94, 4, 0, Math.PI * 2); ctx.fill();

  // distant rooftops
  ctx.fillStyle = '#101736';
  ctx.beginPath();
  ctx.moveTo(0, 300);
  const roofs = [70, 130, 55, 160, 90, 140, 65, 175, 80, 120, 60, 150, 95, 135];
  let x = 0;
  for (const rw of roofs) {
    ctx.lineTo(x + rw / 2, 300 - 34 - (rw % 40));
    ctx.lineTo(x + rw, 300);
    x += rw;
  }
  ctx.lineTo(W, 300); ctx.lineTo(W, H); ctx.lineTo(0, H);
  ctx.closePath(); ctx.fill();

  // strings of lanterns
  drawLanternString(ctx, -20, 26, W + 20, 60, 9, t);
  drawLanternString(ctx, -20, 96, W + 20, 128, 7, t + 900);

  // the table: a wide wooden oval with a teal felt mat
  ctx.save();
  ctx.translate(W / 2, 430);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 18, 560, 252, 0, 0, Math.PI * 2); ctx.fill();
  const wood = ctx.createRadialGradient(0, -40, 80, 0, 0, 580);
  wood.addColorStop(0, '#8a5a33');
  wood.addColorStop(0.8, '#6b4020');
  wood.addColorStop(1, '#4a2a12');
  ctx.fillStyle = wood;
  ctx.beginPath(); ctx.ellipse(0, 0, 560, 252, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 548, 242, 0, 0, Math.PI * 2); ctx.stroke();
  const felt = ctx.createRadialGradient(0, -30, 60, 0, 0, 500);
  felt.addColorStop(0, '#1e6b63');
  felt.addColorStop(1, '#123f42');
  ctx.fillStyle = felt;
  ctx.beginPath(); ctx.ellipse(0, 0, 505, 218, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.ellipse(0, 0, 478, 200, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // fireflies
  for (let i = 0; i < 26; i++) {
    const fx = (i * 211.7 + Math.sin(t * 0.0004 + i * 2.1) * 40 + W) % W;
    const fy = 240 + ((i * 83.3) % 420) + Math.cos(t * 0.0006 + i) * 14;
    const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.0016 + i * 1.7));
    ctx.fillStyle = `rgba(255,226,140,${0.5 * glow})`;
    ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, Math.PI * 2); ctx.fill();
  }

  if (dim > 0) {
    ctx.fillStyle = `rgba(5,8,24,${dim})`;
    ctx.fillRect(0, 0, W, H);
  }
}

const LANTERN_COLORS = ['#ff7a3c', '#f2c14e', '#38b6d3', '#58c472', '#e86a92'];

function drawLanternString(ctx, x0, y0, x1, y1, count, t) {
  ctx.strokeStyle = 'rgba(10,14,36,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    const x = x0 + (x1 - x0) * p;
    const y = y0 + (y1 - y0) * p + Math.sin(p * Math.PI) * 46;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const p = (i + 0.5) / count;
    const x = x0 + (x1 - x0) * p;
    const y = y0 + (y1 - y0) * p + Math.sin(p * Math.PI) * 46;
    drawLantern(ctx, x, y + 16, 15, LANTERN_COLORS[i % LANTERN_COLORS.length],
                0.85 + 0.15 * Math.sin(t * 0.002 + i * 1.3));
  }
}

export function drawLantern(ctx, x, y, r, color, glow = 1) {
  const halo = ctx.createRadialGradient(x, y, 2, x, y, r * 3.2);
  halo.addColorStop(0, hexA(color, 0.5 * glow));
  halo.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  ctx.strokeStyle = 'rgba(10,14,36,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - r - 12); ctx.lineTo(x, y - r); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,10,0.55)';
  ctx.lineWidth = 1.4;
  for (const k of [-0.55, -0.28, 0, 0.28, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(r * 0.82 * Math.cos(k * 1.9)) + 1, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.34, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a14';
  ctx.fillRect(x - r * 0.4, y - r - 4, r * 0.8, 5);
  ctx.fillRect(x - r * 0.4, y + r - 1, r * 0.8, 5);
}

export function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

// ---- suit emblems -------------------------------------------------------

export function drawSuitIcon(ctx, suitId, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const s = size;
  if (suitId === 'ember') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.6, s * 0.45, s * 0.34, s * 0.78);
    ctx.bezierCurveTo(s * 0.12, s * 1.02, -s * 0.34, s * 1.0, -s * 0.52, s * 0.6);
    ctx.bezierCurveTo(-s * 0.78, s * 0.05, -s * 0.3, -s * 0.5, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,246,216,0.92)';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.25);
    ctx.bezierCurveTo(s * 0.38, s * 0.25, s * 0.3, s * 0.72, 0, s * 0.82);
    ctx.bezierCurveTo(-s * 0.3, s * 0.72, -s * 0.34, s * 0.2, 0, -s * 0.25);
    ctx.fill();
  } else if (suitId === 'tide') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.72, -s * 0.1, s * 0.78, s * 0.35, s * 0.55, s * 0.68);
    ctx.bezierCurveTo(s * 0.3, s * 1.05, -s * 0.3, s * 1.05, -s * 0.55, s * 0.68);
    ctx.bezierCurveTo(-s * 0.78, s * 0.35, -s * 0.72, -s * 0.1, 0, -s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(2, s * 0.16);
    ctx.beginPath();
    ctx.arc(-s * 0.18, s * 0.42, s * 0.34, Math.PI * 0.9, Math.PI * 1.75);
    ctx.stroke();
  } else if (suitId === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, s * 0.78);
    ctx.bezierCurveTo(-s * 0.78, -s * 0.35, -s * 0.05, -s * 0.92, s * 0.82, -s * 0.86);
    ctx.bezierCurveTo(s * 0.86, s * 0.1, s * 0.28, s * 0.82, -s * 0.72, s * 0.78);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = Math.max(2, s * 0.14);
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, s * 0.66);
    ctx.quadraticCurveTo(0, 0, s * 0.66, -s * 0.68);
    ctx.stroke();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? s : s * 0.46;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// A little guardian beast: round body, pointed ears, curled tail, closed
// happy eyes. Rank 9 wears a tiny crown; the suit colours it.
function drawBeast(ctx, card, x, y, scale) {
  const suit = SUITS[card.suit];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // tail
  ctx.strokeStyle = suit.dark;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(26, 26);
  ctx.quadraticCurveTo(58, 18, 52, -14);
  ctx.stroke();
  ctx.fillStyle = suit.color;
  ctx.beginPath(); ctx.arc(52, -16, 9, 0, Math.PI * 2); ctx.fill();
  // ears
  ctx.fillStyle = suit.dark;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 26, -22);
    ctx.lineTo(dir * 38, -52);
    ctx.lineTo(dir * 8, -36);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = suit.soft;
    ctx.beginPath();
    ctx.moveTo(dir * 24, -27);
    ctx.lineTo(dir * 31, -43);
    ctx.lineTo(dir * 14, -34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = suit.dark;
  }
  // body
  const body = ctx.createRadialGradient(-10, -18, 8, 0, 0, 52);
  body.addColorStop(0, suit.soft);
  body.addColorStop(0.55, suit.color);
  body.addColorStop(1, suit.dark);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 2, 40, 38, 0, 0, Math.PI * 2); ctx.fill();
  // belly
  ctx.fillStyle = 'rgba(255,250,235,0.9)';
  ctx.beginPath(); ctx.ellipse(0, 16, 21, 17, 0, 0, Math.PI * 2); ctx.fill();
  // eyes (happy arcs) + nose + cheeks
  ctx.strokeStyle = '#2a1c10';
  ctx.lineWidth = 3.4;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(dir * 15, -8, 6, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a1c10';
  ctx.beginPath(); ctx.ellipse(0, 0, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(232,106,146,0.55)';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(dir * 26, 3, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // suit emblem on the belly
  drawSuitIcon(ctx, card.suit, 0, 16, 9, suit.dark);
  if (card.rank === 9) {
    ctx.fillStyle = '#f2c14e';
    ctx.strokeStyle = '#7a5510';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-15, -40); ctx.lineTo(-15, -54); ctx.lineTo(-7, -45);
    ctx.lineTo(0, -58); ctx.lineTo(7, -45); ctx.lineTo(15, -54);
    ctx.lineTo(15, -40); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// ---- cards ---------------------------------------------------------------

export const CARD_W = 148;
export const CARD_H = 206;

// Draw a card face centred at (x, y). opts: {scale, rot, lift, glow, dim}
export function drawCardFace(ctx, card, x, y, opts = {}) {
  const { scale = 1, rot = 0, glow = false, dim = false } = opts;
  const suit = SUITS[card.suit];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  const w = CARD_W;
  const h = CARD_H;

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, -w / 2 + 4, -h / 2 + 8, w, h, 14);
  ctx.fill();

  if (glow) {
    ctx.shadowColor = suit.color;
    ctx.shadowBlur = 26;
  }
  const face = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  face.addColorStop(0, '#fffaf0');
  face.addColorStop(1, suit.soft);
  ctx.fillStyle = face;
  roundRect(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = suit.dark;
  ctx.lineWidth = 3;
  roundRect(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.stroke();
  ctx.strokeStyle = hexA(suit.color, 0.65);
  ctx.lineWidth = 1.6;
  roundRect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 10);
  ctx.stroke();

  // header band with rank + suit
  ctx.save();
  roundRect(ctx, -w / 2, -h / 2, w, 44, 14);
  ctx.clip();
  ctx.fillStyle = suit.color;
  ctx.fillRect(-w / 2, -h / 2, w, 44);
  ctx.restore();
  ctx.fillStyle = '#fffaf0';
  ctx.font = '900 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(card.rank), -w / 2 + 12, -h / 2 + 23);
  drawSuitIcon(ctx, card.suit, -w / 2 + 42, -h / 2 + 22, 12, '#fffaf0');
  ctx.font = '700 13.5px Georgia, serif';
  ctx.fillText(suit.label.toUpperCase(), -w / 2 + 58, -h / 2 + 23);
  // cost dots (lantern-light)
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < card.cost ? '#fff3c4' : 'rgba(255,250,240,0.35)';
    ctx.beginPath();
    ctx.arc(w / 2 - 11 - i * 12, -h / 2 + 22, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // art window
  const art = ctx.createRadialGradient(0, -6, 10, 0, 4, 78);
  art.addColorStop(0, hexA(suit.color, 0.28));
  art.addColorStop(1, hexA(suit.dark, 0.1));
  ctx.fillStyle = art;
  roundRect(ctx, -w / 2 + 12, -h / 2 + 52, w - 24, 92, 10);
  ctx.fill();
  ctx.strokeStyle = hexA(suit.dark, 0.35);
  ctx.lineWidth = 1.4;
  roundRect(ctx, -w / 2 + 12, -h / 2 + 52, w - 24, 92, 10);
  ctx.stroke();
  drawBeast(ctx, card, 0, 2, 0.82);

  // name + ability
  ctx.fillStyle = '#2a1c10';
  ctx.textAlign = 'center';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(card.name, 0, h / 2 - 44);
  ctx.fillStyle = suit.dark;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText(`${suit.ability}: ${suit.abilityText}`, 0, h / 2 - 24);
  ctx.fillStyle = 'rgba(42,28,16,0.62)';
  ctx.font = 'italic 11.5px Georgia, serif';
  ctx.fillText(`${suit.label} ${suit.verb} ${SUITS[suit.beats].label}  ·  +3`, 0, h / 2 - 8);

  if (dim) {
    ctx.fillStyle = 'rgba(20,24,52,0.45)';
    roundRect(ctx, -w / 2, -h / 2, w, h, 14);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, opts = {}) {
  const { scale = 1, rot = 0 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  const w = CARD_W;
  const h = CARD_H;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, -w / 2 + 4, -h / 2 + 8, w, h, 14);
  ctx.fill();
  const back = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  back.addColorStop(0, '#2a3570');
  back.addColorStop(1, '#161e4a');
  ctx.fillStyle = back;
  roundRect(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 3;
  roundRect(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,193,78,0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 10);
  ctx.stroke();
  // dotted starfield
  ctx.fillStyle = 'rgba(255,243,196,0.75)';
  for (let i = 0; i < 34; i++) {
    const px = -w / 2 + 14 + ((i * 37.7) % (w - 28));
    const py = -h / 2 + 14 + ((i * 53.3) % (h - 28));
    ctx.fillRect(px, py, 2, 2);
  }
  drawLantern(ctx, 0, -6, 34, '#f2c14e', 0.9);
  ctx.fillStyle = '#fbeecb';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LANTERN DUEL', 0, h / 2 - 22);
  ctx.restore();
}

// A keeper portrait medallion: hooded figure with a lantern.
export function drawKeeper(ctx, keeper, x, y, r, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.arc(3, 6, r, 0, Math.PI * 2); ctx.fill();
  const disc = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.2, 0, 0, r);
  disc.addColorStop(0, '#2e3a7d');
  disc.addColorStop(1, '#141c44');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = keeper.color;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, r - 2, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r - 4, 0, Math.PI * 2); ctx.clip();
  // hood + face
  ctx.fillStyle = keeper.color;
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, r);
  ctx.quadraticCurveTo(-r * 0.7, -r * 0.55, 0, -r * 0.72);
  ctx.quadraticCurveTo(r * 0.7, -r * 0.55, r * 0.62, r);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6d9b8';
  ctx.beginPath(); ctx.ellipse(0, -r * 0.12, r * 0.36, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1c10';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.arc(dir * r * 0.15, -r * 0.18, r * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2a1c10';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, r * 0.02, r * 0.14, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.fillStyle = 'rgba(232,106,146,0.5)';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(dir * r * 0.26, -r * 0.02, r * 0.09, r * 0.055, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  drawLantern(ctx, r * 0.78, r * 0.55 + Math.sin(t * 0.002) * 3, r * 0.3, keeper.color, 1);
  ctx.restore();
}
