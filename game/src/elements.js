// Procedural anime-illustration painters for every object that can appear
// in an evidence photograph. An element is {kind, x, y, s, c, c2, flip,
// text}; (x, y) is its anchor — bottom-centre for things that stand on the
// ground, centre for things that float. The same element list renders both
// panels; the suspect copy applies mutations to a few elements (levels.js).
//
// Style: Japanese anime cel shading — flat colour, one hard-edged shadow
// tone (shifted toward indigo), a bright highlight, and a clean ink
// outline. Characters get big highlighted eyes, blush and chunky hair
// locks. Everything is alive: clouds drift, birds flap, lanterns sway,
// tails wag, smoke curls. Animation phase derives from kind + anchor y,
// which no mutation changes (move shifts x, resize scales, recolour swaps
// c), so both panels always animate in perfect sync and a difference can
// never be given away by motion.

const INK = 'rgba(48,36,58,0.88)';

function rgbOf(hex) {
  if (typeof hex !== 'string' || hex[0] !== '#') return null;
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, f) {
  const A = rgbOf(a), B = rgbOf(b);
  if (!A || !B) return a;
  const m = A.map((v, i) => Math.round(v + (B[i] - v) * f));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}
// Cel shadow / highlight tones: shadows lean indigo, lights lean warm white.
const shade = (hex, f) => (f >= 1
  ? mix(hex, '#fff6e8', Math.min(0.5, (f - 1) * 1.7))
  : mix(hex, '#37325e', Math.min(0.58, (1 - f) * 1.55)));
const cel = (hex) => shade(hex, 0.76);
const hi = (hex) => shade(hex, 1.2);

function fillStroke(ctx, fill, ow) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (ow) {
    ctx.strokeStyle = INK; ctx.lineWidth = ow;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  }
}
function circ(ctx, x, y, r, fill, ow = 0) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fillStroke(ctx, fill, ow);
}
function ell(ctx, x, y, rx, ry, fill, rot = 0, ow = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); fillStroke(ctx, fill, ow);
}
function rect(ctx, x, y, w, h, fill) {
  if (fill) ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}
function rr(ctx, x, y, w, h, r, fill, ow = 0) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); fillStroke(ctx, fill, ow);
}
function tri(ctx, x1, y1, x2, y2, x3, y3, fill, ow = 0) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
  fillStroke(ctx, fill, ow);
}
function poly(ctx, pts, fill, ow = 0) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); fillStroke(ctx, fill, ow);
}
function line(ctx, x1, y1, x2, y2, stroke, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function curve(ctx, x1, y1, cx, cy, x2, y2, stroke, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
// Soft radial glow (lanterns, lamps, sun, moon).
function glow(ctx, x, y, r, color, alpha = 0.4) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  const rgb = rgbOf(color);
  const base = rgb ? `${rgb[0]},${rgb[1]},${rgb[2]}` : '255,214,110';
  g.addColorStop(0, `rgba(${base},${alpha})`);
  g.addColorStop(1, `rgba(${base},0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
// One anime eye: white, iris, pupil, twin highlights, thick upper lash.
// `blink` collapses it to a happy closed arc.
function eye(ctx, x, y, s, iris, blink = false) {
  if (blink) {
    ctx.beginPath(); ctx.arc(x, y - 1.4 * s, 3.4 * s, Math.PI * 1.12, Math.PI * 1.88);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.9 * s; ctx.lineCap = 'round'; ctx.stroke();
    return;
  }
  ell(ctx, x, y, 3.3 * s, 4.6 * s, '#ffffff', 0, 0);
  ell(ctx, x, y + 0.7 * s, 2.5 * s, 3.7 * s, iris);
  ell(ctx, x, y + 1.1 * s, 1.25 * s, 2.1 * s, '#241a30');
  circ(ctx, x - 0.9 * s, y - 1.3 * s, 1.05 * s, '#ffffff');
  circ(ctx, x + 1.1 * s, y + 2.2 * s, 0.55 * s, 'rgba(255,255,255,0.9)');
  ctx.beginPath(); ctx.arc(x, y - 0.6 * s, 3.7 * s, Math.PI * 1.08, Math.PI * 1.94);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.1 * s; ctx.lineCap = 'round'; ctx.stroke();
}
function blush(ctx, x, y, s) {
  ell(ctx, x, y, 3.6 * s, 1.9 * s, 'rgba(244,130,150,0.55)');
}
// Rising smoke / steam puffs, looping on the shared clock.
function puffs(ctx, x, y, s, t, ph, color = '255,252,248') {
  for (let i = 0; i < 3; i++) {
    const f = ((t * 0.16 + ph * 0.13 + i / 3) % 1 + 1) % 1;
    const px = x + Math.sin(f * 5 + ph) * 5 * s + f * 9 * s;
    const py = y - f * 34 * s;
    const r = (3.4 + f * 6.5) * s;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${color},${0.5 * (1 - f)})`; ctx.fill();
    ctx.beginPath(); ctx.arc(px + r * 0.55, py + r * 0.25, r * 0.7, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${color},${0.4 * (1 - f)})`; ctx.fill();
  }
}
const blinkAt = (t, ph) => ((t * 0.31 + ph * 0.17) % 1) < 0.035;
const HAIR = ['#5a3a2a', '#33283e', '#8a5a38', '#c96f4a', '#e3b778', '#6e4a7a', '#3e5e8a'];
const hairOf = (ph) => HAIR[Math.floor(ph * 10) % HAIR.length];

const painters = {
  sun(ctx, e) {
    const { x, y, s, c, t, ph } = e;
    glow(ctx, x, y, 58 * s, c, 0.5 + 0.08 * Math.sin(t * 1.6 + ph));
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.07 + ph);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r1 = 25 * s, r2 = (i % 2 ? 34 : 40) * s;
      tri(ctx, Math.cos(a - 0.13) * r1, Math.sin(a - 0.13) * r1,
        Math.cos(a + 0.13) * r1, Math.sin(a + 0.13) * r1,
        Math.cos(a) * r2, Math.sin(a) * r2, shade(c, 1.08));
    }
    ctx.restore();
    circ(ctx, x, y, 23 * s, c, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 23 * s, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 13 * s, y + 12 * s, 17 * s, 15 * s, cel(c));
    ell(ctx, x - 9 * s, y - 11 * s, 10 * s, 6.5 * s, 'rgba(255,255,255,0.5)', -0.5);
    ctx.restore();
    const bl = blinkAt(t, ph);
    eye(ctx, x - 7.5 * s, y - 2 * s, s * 0.95, '#8a4a12', bl);
    eye(ctx, x + 7.5 * s, y - 2 * s, s * 0.95, '#8a4a12', bl);
    blush(ctx, x - 13 * s, y + 5 * s, s); blush(ctx, x + 13 * s, y + 5 * s, s);
    ctx.beginPath(); ctx.arc(x, y + 4.5 * s, 5.5 * s, Math.PI * 0.15, Math.PI * 0.85);
    ctx.strokeStyle = INK; ctx.lineWidth = 2 * s; ctx.lineCap = 'round'; ctx.stroke();
  },
  moon(ctx, e) {
    const { x, y, s, c, t, ph } = e;
    glow(ctx, x, y, 52 * s, c, 0.42 + 0.07 * Math.sin(t * 1.3 + ph));
    ctx.beginPath();
    ctx.arc(x, y, 25 * s, Math.PI * 0.42, Math.PI * 1.58, false);
    ctx.arc(x + 13 * s, y - 5 * s, 20.5 * s, Math.PI * 1.42, Math.PI * 0.58, true);
    ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2 * s; ctx.lineJoin = 'round'; ctx.stroke();
    circ(ctx, x - 13 * s, y + 8 * s, 3.6 * s, shade(c, 0.84));
    circ(ctx, x - 7 * s, y - 12 * s, 2.7 * s, shade(c, 0.84));
    circ(ctx, x - 17 * s, y - 3 * s, 2.2 * s, shade(c, 0.88));
    // sleepy closed eye + tiny smile
    ctx.beginPath(); ctx.arc(x - 9 * s, y - 2 * s, 3.6 * s, Math.PI * 1.1, Math.PI * 1.9);
    ctx.strokeStyle = INK; ctx.lineWidth = 2 * s; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - 6 * s, y + 6 * s, 3.4 * s, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
    blush(ctx, x - 14 * s, y + 4 * s, s * 0.9);
  },
  cloud(ctx, e) {
    const { x, y, s, c } = e;
    const shadowTone = mix(c, '#a9bfe0', 0.55);
    const puffsAt = [[-26, 2, 16], [-8, -9, 21], [13, -12, 23], [30, -2, 15]];
    // anime cloud: puffy top, flat shaded underside, soft outline
    for (const [dx, dy, r] of puffsAt) circ(ctx, x + dx * s, y + dy * s, r * s, c);
    rr(ctx, x - 42 * s, y - 4 * s, 84 * s, 15 * s, 7 * s, c);
    ctx.save();
    ctx.beginPath();
    for (const [dx, dy, r] of puffsAt) { ctx.moveTo(x + (dx + r) * s, y + dy * s); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); }
    ctx.roundRect(x - 42 * s, y - 4 * s, 84 * s, 15 * s, 7 * s);
    ctx.clip();
    rect(ctx, x - 46 * s, y + 3.5 * s, 92 * s, 12 * s, shadowTone);
    ell(ctx, x - 12 * s, y - 18 * s, 17 * s, 7 * s, 'rgba(255,255,255,0.75)', -0.25);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(x - 40 * s, y + 9 * s);
    ctx.quadraticCurveTo(x, y + 14.5 * s, x + 40 * s, y + 9 * s);
    ctx.strokeStyle = 'rgba(120,140,180,0.55)'; ctx.lineWidth = 2 * s; ctx.lineCap = 'round'; ctx.stroke();
  },
  bird(ctx, e) {
    const { x, y, s, c, t, ph } = e;
    const flap = Math.sin(t * 7 + ph * 3);
    // far wing (behind body), swept up on the flap
    ctx.beginPath();
    ctx.moveTo(x - 1 * s, y - 2 * s);
    ctx.quadraticCurveTo(x - 9 * s, y - (9 + flap * 5) * s, x - 17 * s, y - (7 + flap * 7) * s);
    ctx.quadraticCurveTo(x - 8 * s, y - 1 * s, x + 1 * s, y + 1.5 * s);
    ctx.closePath(); fillStroke(ctx, shade(c, 0.88), 1.7 * s);
    // tail fan
    poly(ctx, [[x - 6.5 * s, y + 0.5 * s], [x - 14.5 * s, y - 3 * s], [x - 13.5 * s, y + 3.6 * s]], shade(c, 0.8), 1.6 * s);
    // plump body, pale belly
    ell(ctx, x, y + 1 * s, 8 * s, 5.2 * s, c, -0.12, 1.9 * s);
    ell(ctx, x + 1.6 * s, y + 3.2 * s, 5.6 * s, 3 * s, mix(c, '#ffffff', 0.72), -0.12);
    circ(ctx, x + 7.6 * s, y - 2.8 * s, 3.9 * s, shade(c, 1.05), 1.7 * s);
    tri(ctx, x + 11 * s, y - 3.8 * s, x + 16.5 * s, y - 2 * s, x + 11 * s, y - 0.8 * s, '#f2a03d', 1.3 * s);
    circ(ctx, x + 8.4 * s, y - 3.6 * s, 1.15 * s, '#241a30');
    circ(ctx, x + 8.85 * s, y - 4.05 * s, 0.45 * s, '#fff');
    blush(ctx, x + 6.4 * s, y - 0.6 * s, s * 0.62);
    // near wing
    ctx.beginPath();
    ctx.moveTo(x + 1.5 * s, y - 2.5 * s);
    ctx.quadraticCurveTo(x - 5 * s, y - (11 + flap * 6) * s, x - 13.5 * s, y - (9 + flap * 8) * s);
    ctx.quadraticCurveTo(x - 5 * s, y - 2 * s, x + 2.5 * s, y + 1.5 * s);
    ctx.closePath(); fillStroke(ctx, shade(c, 1.08), 1.8 * s);
    ctx.beginPath();
    ctx.moveTo(x - 1 * s, y - 4 * s);
    ctx.quadraticCurveTo(x - 5.5 * s, y - (8.5 + flap * 5) * s, x - 10.5 * s, y - (7.5 + flap * 6.5) * s);
    ctx.strokeStyle = shade(c, 0.84); ctx.lineWidth = 1.6 * s; ctx.lineCap = 'round'; ctx.stroke();
  },
  star(ctx, e) {
    const { x, y, s, c, t, ph } = e;
    const tw = 0.82 + 0.3 * (0.5 + 0.5 * Math.sin(t * 3.2 + ph * 4));
    const ss = s * tw;
    glow(ctx, x, y, 17 * ss, c, 0.35 * tw);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = (i % 2 === 0 ? 11 : 4.8) * ss;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); fillStroke(ctx, c, 1.7 * ss);
    ctx.save(); ctx.clip();
    poly(ctx, [[x, y - 11 * ss], [x + 11 * ss, y + 8 * ss], [x, y + 8 * ss]], cel(c));
    ctx.restore();
    circ(ctx, x - 2.6 * ss, y - 3.4 * ss, 1.5 * ss, 'rgba(255,255,255,0.85)');
  },
  mountain(ctx, e) {
    const { x, y, s, c, c2 } = e;
    poly(ctx, [[x - 98 * s, y], [x - 34 * s, y - 66 * s], [x, y - 120 * s], [x + 40 * s, y - 62 * s], [x + 98 * s, y]], c, 2.4 * s);
    poly(ctx, [[x, y - 120 * s], [x + 40 * s, y - 62 * s], [x + 98 * s, y], [x + 16 * s, y]], cel(c));
    // ridge shading strokes + tree speckle on the lit face
    curve(ctx, x - 34 * s, y - 66 * s, x - 20 * s, y - 44 * s, x - 30 * s, y - 18 * s, shade(c, 0.86), 2.4 * s);
    curve(ctx, x + 40 * s, y - 62 * s, x + 30 * s, y - 40 * s, x + 42 * s, y - 16 * s, shade(c, 0.66), 2.4 * s);
    for (const [dx, dy] of [[-58, -34], [-44, -22], [-70, -18], [58, -28], [72, -16]]) {
      tri(ctx, x + (dx - 4) * s, y + dy * s, x + (dx + 4) * s, y + dy * s, x + dx * s, y + (dy - 10) * s, shade(c, 0.7));
    }
    // snow cap with cel shadow
    const cap = [[-26, -88], [-13, -101], [0, -120], [14, -100], [26, -87], [14, -93], [4, -85], [-6, -95], [-15, -86]];
    poly(ctx, cap.map(([dx, dy]) => [x + dx * s, y + dy * s]), c2 || '#ffffff', 2 * s);
    poly(ctx, [[x, y - 120 * s], [x + 14 * s, y - 100 * s], [x + 26 * s, y - 87 * s], [x + 14 * s, y - 93 * s], [x + 4 * s, y - 85 * s], [x, y - 96 * s]],
      mix(c2 || '#ffffff', '#a9c6e8', 0.5));
  },
  pine(ctx, e) {
    const { x, y, s, c, t, ph } = e;
    const sway = Math.sin(t * 1.15 + ph) * 1.6 * s;
    poly(ctx, [[x - 4.5 * s, y], [x - 2.5 * s, y - 20 * s], [x + 2.5 * s, y - 20 * s], [x + 4.5 * s, y]], '#7a4f30', 1.8 * s);
    const tiers = [[27, -10, -46], [21, -34, -68], [14.5, -56, -90]];
    tiers.forEach(([w, yb, yt], i) => {
      const tx = x + sway * (i + 1) * 0.55;
      const tone = i === 2 ? shade(c, 1.1) : i === 1 ? c : shade(c, 0.9);
      ctx.beginPath();
      ctx.moveTo(tx - w * s, y + yb * s);
      ctx.quadraticCurveTo(tx - w * 0.55 * s, y + (yb - 7) * s, tx - w * 0.34 * s, y + (yb - 15) * s);
      ctx.lineTo(tx, y + yt * s);
      ctx.lineTo(tx + w * 0.34 * s, y + (yb - 15) * s);
      ctx.quadraticCurveTo(tx + w * 0.55 * s, y + (yb - 7) * s, tx + w * s, y + yb * s);
      ctx.quadraticCurveTo(tx + w * 0.5 * s, y + (yb + 4.5) * s, tx, y + (yb + 1.5) * s);
      ctx.quadraticCurveTo(tx - w * 0.5 * s, y + (yb + 4.5) * s, tx - w * s, y + yb * s);
      ctx.closePath(); fillStroke(ctx, tone, 2.1 * s);
      // cel shadow on the right flank
      ctx.save(); ctx.clip();
      poly(ctx, [[tx, y + yt * s], [tx + w * s, y + yb * s], [tx + 2 * s, y + (yb + 4) * s]], cel(tone));
      ctx.restore();
      if (e.snow) {
        ell(ctx, tx - w * 0.42 * s, y + (yb - 3) * s, w * 0.34 * s, 3.6 * s, '#ffffff');
        ell(ctx, tx + w * 0.3 * s, y + (yb - 9) * s, w * 0.26 * s, 3 * s, '#eef6fd');
      }
    });
    if (e.snow) tri(ctx, x + sway * 1.65 - 6.5 * s, y - 78 * s, x + sway * 1.65 + 6.5 * s, y - 78 * s, x + sway * 1.65, y - 90 * s, '#ffffff');
    circ(ctx, x - 13 * s, y - 26 * s, 2.1 * s, '#a9713f');
    circ(ctx, x + 15 * s, y - 44 * s, 2.1 * s, '#a9713f');
  },
  tree(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const sway = Math.sin(t * 1.05 + ph) * 2 * s;
    poly(ctx, [[x - 6 * s, y], [x - 3 * s, y - 36 * s], [x + 3 * s, y - 36 * s], [x + 6 * s, y]], '#7a4f30', 2 * s);
    curve(ctx, x - 1 * s, y - 8 * s, x - 3 * s, y - 20 * s, x - 1.5 * s, y - 32 * s, '#5e3b22', 1.8 * s);
    line(ctx, x, y - 28 * s, x - 17 * s + sway, y - 44 * s, '#7a4f30', 5 * s);
    line(ctx, x, y - 30 * s, x + 16 * s + sway, y - 46 * s, '#7a4f30', 5 * s);
    const fruit = c2 || '#e4574d';
    const clusters = [[-21, -52, 19], [21, -52, 19], [-11, -68, 20], [12, -69, 19], [0, -58, 22]];
    for (const [dx, dy, r] of clusters) {
      const cxp = x + dx * s + sway, cyp = y + dy * s;
      circ(ctx, cxp, cyp, r * s, c, 2.2 * s);
      ctx.save();
      ctx.beginPath(); ctx.arc(cxp, cyp, r * s, 0, Math.PI * 2); ctx.clip();
      ell(ctx, cxp + r * 0.45 * s, cyp + r * 0.55 * s, r * 0.85 * s, r * 0.62 * s, cel(c));
      ell(ctx, cxp - r * 0.38 * s, cyp - r * 0.45 * s, r * 0.42 * s, r * 0.26 * s, hi(c), -0.5);
      ctx.restore();
    }
    // leaf speckle
    ctx.strokeStyle = shade(c, 0.82); ctx.lineWidth = 1.7 * s; ctx.lineCap = 'round';
    for (const [dx, dy] of [[-26, -58], [-6, -76], [16, -60], [26, -46], [-14, -44], [4, -50]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s + sway, y + dy * s, 3.4 * s, Math.PI * 0.15, Math.PI * 0.75);
      ctx.stroke();
    }
    for (const [dx, dy] of [[-24, -46], [-8, -64], [14, -72], [24, -54], [2, -44], [-16, -74]]) {
      circ(ctx, x + dx * s + sway, y + dy * s, 3.4 * s, fruit, 1.5 * s);
      circ(ctx, x + (dx - 1.1) * s + sway, y + (dy - 1.2) * s, 1.1 * s, 'rgba(255,255,255,0.85)');
    }
    // one drifting leaf, looping
    const f = ((t * 0.09 + ph * 0.21) % 1 + 1) % 1;
    const lx = x + (18 + f * 34) * s + Math.sin(f * 9 + ph) * 6 * s;
    const ly = y + (-62 + f * 58) * s;
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(f * 7 + ph);
    ell(ctx, 0, 0, 4.6 * s, 2.4 * s, shade(c, 1.14), 0, 1.2 * s);
    ctx.restore();
  },
  bush(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const sway = Math.sin(t * 1.3 + ph) * 1.2 * s;
    for (const [dx, dy, r] of [[-16, -10, 13.5], [16, -10, 13.5], [0, -17, 16.5]]) {
      const cxp = x + dx * s + sway, cyp = y + dy * s;
      circ(ctx, cxp, cyp, r * s, c, 2.1 * s);
      ctx.save();
      ctx.beginPath(); ctx.arc(cxp, cyp, r * s, 0, Math.PI * 2); ctx.clip();
      ell(ctx, cxp + r * 0.4 * s, cyp + r * 0.55 * s, r * 0.85 * s, r * 0.6 * s, cel(c));
      ell(ctx, cxp - r * 0.4 * s, cyp - r * 0.42 * s, r * 0.4 * s, r * 0.24 * s, hi(c), -0.5);
      ctx.restore();
    }
    const berry = c2 || '#f6c453';
    for (const [dx, dy] of [[-12, -20], [9, -13], [1, -27], [-4, -9], [17, -22]]) {
      circ(ctx, x + dx * s + sway, y + dy * s, 2.9 * s, berry, 1.3 * s);
      circ(ctx, x + (dx - 0.9) * s + sway, y + (dy - 1) * s, 0.9 * s, 'rgba(255,255,255,0.9)');
    }
  },
  flower(ctx, e) {
    const { x, y, s, c, t, ph } = e;
    const sway = Math.sin(t * 1.8 + ph * 2) * 2.6 * s;
    curve(ctx, x, y, x + sway * 0.3, y - 9 * s, x + sway, y - 17 * s, '#3e7d44', 2.6 * s);
    ell(ctx, x - 5.5 * s, y - 7 * s, 5.4 * s, 2.5 * s, '#4c9953', -0.6, 1.4 * s);
    ell(ctx, x + 5.5 * s, y - 10 * s, 5 * s, 2.3 * s, '#57a75e', 0.55, 1.4 * s);
    const hx = x + sway, hy = y - 21 * s;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2 + Math.sin(t * 1.8 + ph * 2) * 0.06;
      const px = hx + Math.cos(a) * 6.4 * s, py = hy + Math.sin(a) * 6.4 * s;
      ell(ctx, px, py, 5.2 * s, 4 * s, i % 2 ? shade(c, 0.92) : c, a, 1.6 * s);
      ell(ctx, px - 1.4 * s, py - 1.6 * s, 2.2 * s, 1.4 * s, hi(c), a - 0.4);
    }
    circ(ctx, hx, hy, 4.3 * s, '#f6c453', 1.6 * s);
    circ(ctx, hx - 1.4 * s, hy - 1.2 * s, 0.9 * s, '#c98a2d');
    circ(ctx, hx + 1.5 * s, hy + 0.8 * s, 0.9 * s, '#c98a2d');
    circ(ctx, hx + 0.2 * s, hy + 2 * s, 0.8 * s, '#c98a2d');
  },
  house(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    // chimney + curling smoke
    rr(ctx, x + 15 * s, y - 84 * s, 12 * s, 24 * s, 2 * s, shade(c, 0.72), 2 * s);
    rect(ctx, x + 13.5 * s, y - 87 * s, 15 * s, 5 * s, shade(c, 0.6));
    puffs(ctx, x + 21 * s, y - 90 * s, s, t, ph);
    // walls with cel side shadow + stone base
    rr(ctx, x - 34 * s, y - 52 * s, 68 * s, 52 * s, 3 * s, c, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x - 34 * s, y - 52 * s, 68 * s, 52 * s, 3 * s); ctx.clip();
    rect(ctx, x + 17 * s, y - 52 * s, 17 * s, 52 * s, cel(c));
    rect(ctx, x - 34 * s, y - 9 * s, 68 * s, 9 * s, shade(c, 0.8));
    ctx.strokeStyle = shade(c, 0.68); ctx.lineWidth = 1.5 * s;
    for (const dx of [-22, -6, 10, 26]) line(ctx, x + dx * s, y - 9 * s, x + dx * s, y, shade(c, 0.68), 1.5 * s);
    ctx.restore();
    // tiled roof
    poly(ctx, [[x - 43 * s, y - 49 * s], [x, y - 88 * s], [x + 43 * s, y - 49 * s], [x + 36 * s, y - 44 * s], [x - 36 * s, y - 44 * s]], c2, 2.4 * s);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 43 * s, y - 49 * s); ctx.lineTo(x, y - 88 * s); ctx.lineTo(x + 43 * s, y - 49 * s);
    ctx.lineTo(x + 36 * s, y - 44 * s); ctx.lineTo(x - 36 * s, y - 44 * s); ctx.closePath(); ctx.clip();
    poly(ctx, [[x, y - 88 * s], [x + 43 * s, y - 49 * s], [x + 36 * s, y - 44 * s], [x, y - 44 * s]], cel(c2));
    ctx.strokeStyle = shade(c2, 0.82); ctx.lineWidth = 1.8 * s;
    for (let i = 1; i <= 3; i++) {
      const yy = y - (88 - i * 10.5) * s, half = i * 10.5 * s;
      ctx.beginPath(); ctx.moveTo(x - half, yy); ctx.lineTo(x + half, yy); ctx.stroke();
      for (let dx = -half + 7 * s; dx < half; dx += 13 * s) {
        ctx.beginPath(); ctx.arc(x + dx, yy, 5.5 * s, 0, Math.PI); ctx.stroke();
      }
    }
    ctx.restore();
    line(ctx, x - 4 * s, y - 87 * s, x + 4 * s, y - 87 * s, hi(c2), 3.4 * s);
    // round attic window
    circ(ctx, x, y - 63 * s, 6.4 * s, '#ffe9a8', 2.2 * s);
    line(ctx, x - 6 * s, y - 63 * s, x + 6 * s, y - 63 * s, shade(c, 0.65), 1.8 * s);
    line(ctx, x, y - 69 * s, x, y - 57 * s, shade(c, 0.65), 1.8 * s);
    // glowing windows with shine + flower boxes
    for (const dx of [-27, 13]) {
      rr(ctx, x + dx * s, y - 43 * s, 15 * s, 16 * s, 2.5 * s, '#ffe9a8', 2.2 * s);
      poly(ctx, [[x + (dx + 2) * s, y - 27 * s], [x + (dx + 8) * s, y - 43 * s], [x + (dx + 12) * s, y - 43 * s], [x + (dx + 6) * s, y - 27 * s]],
        'rgba(255,255,255,0.55)');
      line(ctx, x + (dx + 7.5) * s, y - 43 * s, x + (dx + 7.5) * s, y - 27 * s, shade(c, 0.65), 1.8 * s);
      rr(ctx, x + (dx - 1.5) * s, y - 27 * s, 18 * s, 5.5 * s, 2 * s, '#8a5a38', 1.6 * s);
      circ(ctx, x + (dx + 2.5) * s, y - 28.5 * s, 2.6 * s, '#e88ca0');
      circ(ctx, x + (dx + 8) * s, y - 29.5 * s, 2.6 * s, '#e4574d');
      circ(ctx, x + (dx + 13) * s, y - 28.5 * s, 2.6 * s, '#f6c453');
    }
    // arched door
    rr(ctx, x - 8.5 * s, y - 35 * s, 17 * s, 35 * s, 8 * s, shade(c2, 0.82), 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x - 8.5 * s, y - 35 * s, 17 * s, 35 * s, 8 * s); ctx.clip();
    rect(ctx, x + 2 * s, y - 35 * s, 7 * s, 35 * s, cel(shade(c2, 0.82)));
    line(ctx, x - 3 * s, y - 33 * s, x - 3 * s, y - 2 * s, shade(c2, 0.66), 1.6 * s);
    ctx.restore();
    circ(ctx, x + 4.6 * s, y - 17 * s, 2 * s, '#f6c453', 1.2 * s);
    ell(ctx, x, y - 1.5 * s, 13 * s, 3 * s, shade(c, 0.78));
  },
  shop(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    rr(ctx, x - 40 * s, y - 78 * s, 80 * s, 78 * s, 3 * s, c, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x - 40 * s, y - 78 * s, 80 * s, 78 * s, 3 * s); ctx.clip();
    rect(ctx, x + 22 * s, y - 78 * s, 18 * s, 78 * s, cel(c));
    // brick hints
    ctx.strokeStyle = shade(c, 0.88); ctx.lineWidth = 1.4 * s;
    for (const yy of [-70, -58, -20, -9]) line(ctx, x - 40 * s, y + yy * s, x + 40 * s, y + yy * s, shade(c, 0.88), 1.4 * s);
    ctx.restore();
    // signboard band
    rr(ctx, x - 45 * s, y - 90 * s, 90 * s, 15 * s, 4 * s, shade(c, 0.78), 2.2 * s);
    rect(ctx, x - 45 * s, y - 90 * s, 90 * s, 4.5 * s, hi(shade(c, 0.78)));
    if (e.text) {
      ctx.fillStyle = '#3a2a1c';
      ctx.font = `bold ${13.5 * s}px Georgia, serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e.text, x, y - 82 * s);
    }
    // striped scalloped awning, gently breathing
    const lift = Math.sin(t * 1.6 + ph) * 1.1 * s;
    for (let i = 0; i < 6; i++) {
      const ax = x - 43 * s + i * 14.4 * s;
      const tone = i % 2 ? '#fdf6e3' : c2;
      poly(ctx, [[ax, y - 63 * s], [ax + 14.4 * s, y - 63 * s], [ax + 11.5 * s, y - 47 * s + lift], [ax + 3 * s, y - 47 * s + lift]],
        tone, 1.7 * s);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ax, y - 63 * s); ctx.lineTo(ax + 14.4 * s, y - 63 * s);
      ctx.lineTo(ax + 11.5 * s, y - 47 * s + lift); ctx.lineTo(ax + 3 * s, y - 47 * s + lift);
      ctx.closePath(); ctx.clip();
      rect(ctx, ax + 8.5 * s, y - 64 * s, 6 * s, 19 * s, cel(tone));
      ctx.restore();
      circ(ctx, ax + 7.2 * s, y - 47 * s + lift, 4.6 * s, tone, 1.6 * s);
    }
    // display window with goods + shine
    rr(ctx, x - 35 * s, y - 41 * s, 31 * s, 28 * s, 3 * s, '#cfeaf2', 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x - 35 * s, y - 41 * s, 31 * s, 28 * s, 3 * s); ctx.clip();
    rect(ctx, x - 35 * s, y - 24 * s, 31 * s, 3 * s, shade(c, 0.7));
    circ(ctx, x - 27 * s, y - 29 * s, 4.4 * s, '#e4574d');
    circ(ctx, x - 18 * s, y - 29.5 * s, 4.4 * s, '#f2a03d');
    circ(ctx, x - 10 * s, y - 29 * s, 4.4 * s, '#57a75e');
    rr(ctx, x - 30 * s, y - 21 * s, 9 * s, 8 * s, 1.5 * s, '#f6c453');
    rr(ctx, x - 17 * s, y - 21 * s, 9 * s, 8 * s, 1.5 * s, '#e88ca0');
    poly(ctx, [[x - 33 * s, y - 13 * s], [x - 22 * s, y - 41 * s], [x - 15 * s, y - 41 * s], [x - 26 * s, y - 13 * s]],
      'rgba(255,255,255,0.5)');
    ctx.restore();
    // door with glass + hanging lantern
    rr(ctx, x + 10 * s, y - 41 * s, 21 * s, 41 * s, 3.5 * s, shade(c2, 0.78), 2.2 * s);
    rr(ctx, x + 14 * s, y - 37 * s, 13 * s, 15 * s, 2.5 * s, '#ffe9a8', 1.8 * s);
    circ(ctx, x + 26.5 * s, y - 18 * s, 2 * s, '#f6c453', 1.2 * s);
    const sway = Math.sin(t * 1.9 + ph) * 0.14;
    ctx.save();
    ctx.translate(x + 36 * s, y - 62 * s); ctx.rotate(sway);
    line(ctx, 0, 0, 0, 7 * s, INK, 1.8 * s);
    glow(ctx, 0, 15 * s, 17 * s, '#ffd76e', 0.45);
    ell(ctx, 0, 15 * s, 6.4 * s, 8 * s, '#ffd76e', 0, 1.8 * s);
    ell(ctx, -2 * s, 12.5 * s, 2 * s, 3.4 * s, 'rgba(255,255,255,0.8)');
    ctx.restore();
    circ(ctx, x - 27 * s, y - 68 * s, 5 * s, '#ffe9a8', 1.8 * s);
    circ(ctx, x + 27 * s, y - 68 * s, 5 * s, '#ffe9a8', 1.8 * s);
  },
  lighthouse(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    // rocks
    ell(ctx, x - 17 * s, y - 3 * s, 15 * s, 6.5 * s, '#8d93a8', 0, 1.8 * s);
    ell(ctx, x + 16 * s, y - 2.5 * s, 13 * s, 5.5 * s, '#7d84a0', 0, 1.8 * s);
    ell(ctx, x - 20 * s, y - 6 * s, 7 * s, 3.4 * s, '#a7adc2');
    const body = [[x - 20 * s, y], [x - 13 * s, y - 118 * s], [x + 13 * s, y - 118 * s], [x + 20 * s, y]];
    poly(ctx, body, c, 2.4 * s);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(body[0][0], body[0][1]);
    for (const p of body.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.closePath(); ctx.clip();
    rect(ctx, x - 22 * s, y - 40 * s, 44 * s, 21 * s, c2);
    rect(ctx, x - 22 * s, y - 80 * s, 44 * s, 21 * s, c2);
    rect(ctx, x - 22 * s, y - 114 * s, 44 * s, 13 * s, c2);
    rect(ctx, x + 5 * s, y - 118 * s, 17 * s, 118 * s, 'rgba(55,50,94,0.28)');
    rect(ctx, x - 19 * s, y - 118 * s, 6 * s, 118 * s, 'rgba(255,255,255,0.4)');
    ctx.restore();
    // gallery + railing
    rr(ctx, x - 17 * s, y - 127 * s, 34 * s, 9 * s, 2.5 * s, '#3a3f52', 2 * s);
    ctx.strokeStyle = '#3a3f52'; ctx.lineWidth = 1.8 * s;
    for (let dx = -15; dx <= 15; dx += 5) line(ctx, x + dx * s, y - 127 * s, x + dx * s, y - 134 * s, '#3a3f52', 1.8 * s);
    line(ctx, x - 16 * s, y - 134 * s, x + 16 * s, y - 134 * s, '#3a3f52', 2 * s);
    // lamp room, breathing glow
    glow(ctx, x, y - 143 * s, 34 * s, '#ffd76e', 0.4 + 0.14 * Math.sin(t * 1.8 + ph));
    rr(ctx, x - 11.5 * s, y - 152 * s, 23 * s, 18 * s, 3 * s, '#ffe9a8', 2.2 * s);
    circ(ctx, x, y - 143 * s, 5.4 * s, '#fff7cf');
    line(ctx, x - 11.5 * s, y - 143 * s, x + 11.5 * s, y - 143 * s, '#3a3f52', 1.8 * s);
    poly(ctx, [[x - 15.5 * s, y - 151 * s], [x + 15.5 * s, y - 151 * s], [x, y - 168 * s]], c2, 2.2 * s);
    poly(ctx, [[x, y - 168 * s], [x + 15.5 * s, y - 151 * s], [x, y - 151 * s]], cel(c2));
    circ(ctx, x, y - 169 * s, 2.8 * s, '#f6c453', 1.4 * s);
    rr(ctx, x - 6.5 * s, y - 27 * s, 13 * s, 27 * s, 6 * s, '#3a3f52', 2 * s);
    circ(ctx, x + 3.4 * s, y - 13 * s, 1.8 * s, '#f6c453');
    rr(ctx, x - 4.5 * s, y - 68 * s, 9 * s, 12 * s, 3 * s, '#3a3f52', 1.8 * s);
    circ(ctx, x, y - 64 * s, 2.2 * s, '#ffe9a8');
  },
  sailboat(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    // reflection shimmer
    ctx.save(); ctx.globalAlpha = 0.3;
    ell(ctx, x, y + 5 * s, 30 * s, 4.5 * s, shade(c2, 0.9));
    ctx.restore();
    poly(ctx, [[x - 35 * s, y - 15 * s], [x + 35 * s, y - 15 * s], [x + 24 * s, y + 1 * s], [x - 24 * s, y + 1 * s]], c, 2.4 * s);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 35 * s, y - 15 * s); ctx.lineTo(x + 35 * s, y - 15 * s);
    ctx.lineTo(x + 24 * s, y + 1 * s); ctx.lineTo(x - 24 * s, y + 1 * s); ctx.closePath(); ctx.clip();
    rect(ctx, x + 8 * s, y - 16 * s, 28 * s, 18 * s, cel(c));
    rect(ctx, x - 36 * s, y - 19 * s, 72 * s, 5.5 * s, shade(c, 0.78));
    ctx.restore();
    line(ctx, x, y - 16 * s, x, y - 80 * s, '#6b4630', 3.6 * s);
    // billowing sails (curve bulges with the breeze)
    const billow = (6 + Math.sin(t * 1.5 + ph) * 2.2) * s;
    ctx.beginPath();
    ctx.moveTo(x + 3 * s, y - 78 * s);
    ctx.quadraticCurveTo(x + 24 * s + billow, y - 50 * s, x + 31 * s, y - 20 * s);
    ctx.lineTo(x + 3 * s, y - 20 * s); ctx.closePath();
    fillStroke(ctx, c2, 2.2 * s);
    ctx.save(); ctx.clip();
    poly(ctx, [[x + 18 * s, y - 78 * s], [x + 34 * s, y - 20 * s], [x + 18 * s, y - 20 * s]], cel(c2));
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(x - 3 * s, y - 71 * s);
    ctx.quadraticCurveTo(x - 18 * s - billow * 0.7, y - 46 * s, x - 25 * s, y - 20 * s);
    ctx.lineTo(x - 3 * s, y - 20 * s); ctx.closePath();
    fillStroke(ctx, shade(c2, 0.94), 2.2 * s);
    // pennant flutter
    const fl = Math.sin(t * 6 + ph * 2) * 2.4 * s;
    poly(ctx, [[x, y - 80 * s], [x + 15 * s, y - 76.5 * s + fl], [x, y - 71 * s]], '#e4574d', 1.6 * s);
    for (const dx of [-13, 1, 15]) {
      circ(ctx, x + dx * s, y - 8 * s, 3.6 * s, '#fdf6e3', 1.7 * s);
      circ(ctx, x + (dx - 1) * s, y - 9.2 * s, 1.1 * s, '#bfe3ea');
    }
    // wake foam
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
    for (const [dx, w] of [[-30, 13], [22, 15]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + 3.5 * s, w * s * 0.5, Math.PI * 1.08, Math.PI * 1.72);
      ctx.stroke();
    }
  },
  boat(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    ctx.save(); ctx.globalAlpha = 0.3;
    ell(ctx, x, y + 5 * s, 32 * s, 4.5 * s, shade(c, 0.95));
    ctx.restore();
    poly(ctx, [[x - 39 * s, y - 17 * s], [x + 39 * s, y - 17 * s], [x + 27 * s, y + 1 * s], [x - 27 * s, y + 1 * s]], c, 2.4 * s);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 39 * s, y - 17 * s); ctx.lineTo(x + 39 * s, y - 17 * s);
    ctx.lineTo(x + 27 * s, y + 1 * s); ctx.lineTo(x - 27 * s, y + 1 * s); ctx.closePath(); ctx.clip();
    rect(ctx, x + 10 * s, y - 18 * s, 30 * s, 20 * s, cel(c));
    rect(ctx, x - 40 * s, y - 20.5 * s, 80 * s, 5 * s, hi(c));
    ctx.restore();
    // cabin
    rr(ctx, x - 17 * s, y - 36 * s, 31 * s, 19 * s, 3 * s, c2, 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x - 17 * s, y - 36 * s, 31 * s, 19 * s, 3 * s); ctx.clip();
    rect(ctx, x + 5 * s, y - 36 * s, 9 * s, 19 * s, cel(c2));
    ctx.restore();
    poly(ctx, [[x - 20 * s, y - 35 * s], [x + 17 * s, y - 35 * s], [x - 1 * s, y - 48 * s]], shade(c2, 0.8), 2.2 * s);
    poly(ctx, [[x - 1 * s, y - 48 * s], [x + 17 * s, y - 35 * s], [x - 1 * s, y - 35 * s]], cel(shade(c2, 0.8)));
    for (const dx of [-12, 2]) {
      rr(ctx, x + dx * s, y - 32 * s, 9.5 * s, 9.5 * s, 2 * s, '#ffe9a8', 1.9 * s);
      poly(ctx, [[x + (dx + 1) * s, y - 22.5 * s], [x + (dx + 5.5) * s, y - 32 * s], [x + (dx + 8) * s, y - 32 * s], [x + (dx + 3.5) * s, y - 22.5 * s]],
        'rgba(255,255,255,0.55)');
    }
    // funnel + smoke
    rr(ctx, x + 20 * s, y - 42 * s, 8 * s, 25 * s, 2 * s, shade(c, 0.74), 2 * s);
    rect(ctx, x + 20 * s, y - 42 * s, 8 * s, 5 * s, '#3a3f52');
    puffs(ctx, x + 24 * s, y - 45 * s, s * 0.9, t, ph);
    circ(ctx, x - 24 * s, y - 9 * s, 3.4 * s, '#fdf6e3', 1.6 * s);
    circ(ctx, x + 24 * s, y - 9 * s, 3.4 * s, '#fdf6e3', 1.6 * s);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x - 34 * s, y + 3.5 * s, 7 * s, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 30 * s, y + 3.5 * s, 8 * s, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
  },
  person(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const skin = e.skin || '#ffd9b8';
    const hair = hairOf(ph);
    const bob = Math.sin(t * 2.1 + ph) * 0.9 * s;
    const waving = Math.floor(ph * 10) % 2 === 0;
    // legs + shoes
    line(ctx, x - 4.5 * s, y - 20 * s, x - 6.5 * s, y - 3 * s, shade(c2, 0.86), 6.4 * s);
    line(ctx, x + 4.5 * s, y - 20 * s, x + 7.5 * s, y - 3 * s, shade(c2, 0.78), 6.4 * s);
    ell(ctx, x - 7.5 * s, y - 2 * s, 5.4 * s, 3 * s, '#4a3626', 0, 1.5 * s);
    ell(ctx, x + 8.5 * s, y - 2 * s, 5.4 * s, 3 * s, '#4a3626', 0, 1.5 * s);
    const by = y + bob; // body bob anchor
    // back arm
    const swing = Math.sin(t * 2.1 + ph) * 2 * s;
    line(ctx, x - 8 * s, by - 40 * s, x - 15 * s, by - 25 * s + swing, cel(c), 6 * s);
    circ(ctx, x - 15.5 * s, by - 24 * s + swing, 3.4 * s, skin, 1.4 * s);
    // torso: shirt with cel shadow, collar, buttons, belt
    rr(ctx, x - 10 * s, by - 45 * s, 20 * s, 27 * s, 7 * s, c, 2.3 * s);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x - 10 * s, by - 45 * s, 20 * s, 27 * s, 7 * s); ctx.clip();
    rect(ctx, x + 3.5 * s, by - 45 * s, 7 * s, 27 * s, cel(c));
    rect(ctx, x - 10 * s, by - 23 * s, 20 * s, 4.6 * s, shade(c2, 0.8));
    ctx.restore();
    poly(ctx, [[x - 5.5 * s, by - 45 * s], [x + 5.5 * s, by - 45 * s], [x, by - 38.5 * s]], '#fdf6e3', 1.6 * s);
    circ(ctx, x, by - 34 * s, 1.5 * s, shade(c, 0.65));
    circ(ctx, x, by - 28.5 * s, 1.5 * s, shade(c, 0.65));
    rr(ctx, x - 3 * s, by - 23.4 * s, 6 * s, 5.4 * s, 1.4 * s, '#f6c453', 1.4 * s);
    // front arm: waving or swinging
    if (waving) {
      const wa = Math.sin(t * 5.2 + ph) * 4.5 * s;
      line(ctx, x + 8 * s, by - 41 * s, x + 16 * s, by - 54 * s, c, 6 * s);
      line(ctx, x + 16 * s, by - 54 * s, x + 19 * s + wa, by - 64 * s, skin, 4.6 * s);
      circ(ctx, x + 19.5 * s + wa, by - 65 * s, 3.6 * s, skin, 1.4 * s);
    } else {
      line(ctx, x + 8 * s, by - 40 * s, x + 15.5 * s, by - 26 * s - swing, c, 6 * s);
      circ(ctx, x + 16 * s, by - 25 * s - swing, 3.4 * s, skin, 1.4 * s);
    }
    // head: big anime face
    const hy = by - 57 * s;
    circ(ctx, x, hy, 12.5 * s, skin, 2.3 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, hy, 12.5 * s, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 9 * s, hy + 7 * s, 8 * s, 9 * s, mix(skin, '#e8a87c', 0.45));
    ctx.restore();
    // chunky hair locks framing the face (under the hat)
    for (const side of [-1, 1]) {
      poly(ctx, [
        [x + side * 12 * s, hy - 6 * s], [x + side * 14.5 * s, hy + 3 * s],
        [x + side * 11 * s, hy + 1 * s], [x + side * 13 * s, hy + 10 * s],
        [x + side * 9.5 * s, hy + 6 * s], [x + side * 10.5 * s, hy - 3 * s],
      ], hair, 1.7 * s);
    }
    // fringe spikes under the brim
    for (const dx of [-8, -3, 2.5, 8]) {
      poly(ctx, [[x + (dx - 3) * s, hy - 9.5 * s], [x + (dx + 3) * s, hy - 9.5 * s], [x + dx * s, hy - 3.5 * s]], hair);
    }
    const bl = blinkAt(t, ph);
    eye(ctx, x - 4.8 * s, hy + 1 * s, s * 1.05, '#4a3a6e', bl);
    eye(ctx, x + 4.8 * s, hy + 1 * s, s * 1.05, '#4a3a6e', bl);
    // brows + nose + mouth + blush
    curve(ctx, x - 8 * s, hy - 5.5 * s, x - 4.8 * s, hy - 7.4 * s, x - 1.8 * s, hy - 5.8 * s, hair, 1.7 * s);
    curve(ctx, x + 1.8 * s, hy - 5.8 * s, x + 4.8 * s, hy - 7.4 * s, x + 8 * s, hy - 5.5 * s, hair, 1.7 * s);
    line(ctx, x + 0.6 * s, hy + 4.6 * s, x - 0.4 * s, hy + 6.4 * s, mix(skin, '#c98a5e', 0.7), 1.5 * s);
    ctx.beginPath(); ctx.arc(x, hy + 7.4 * s, 3.4 * s, Math.PI * 0.18, Math.PI * 0.82);
    ctx.strokeStyle = '#a8543f'; ctx.lineWidth = 1.9 * s; ctx.lineCap = 'round'; ctx.stroke();
    blush(ctx, x - 8.6 * s, hy + 5.6 * s, s * 1.05);
    blush(ctx, x + 8.6 * s, hy + 5.6 * s, s * 1.05);
    // hat: dome + band + brim with cel shadow
    ctx.beginPath(); ctx.arc(x, hy - 8.5 * s, 10.5 * s, Math.PI, 0); ctx.closePath();
    fillStroke(ctx, c2, 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, hy - 8.5 * s, 10.5 * s, Math.PI, 0); ctx.closePath(); ctx.clip();
    rect(ctx, x + 3 * s, hy - 20 * s, 8 * s, 12 * s, cel(c2));
    rect(ctx, x - 11 * s, hy - 12.5 * s, 22 * s, 4 * s, shade(c2, 0.72));
    ell(ctx, x - 4.5 * s, hy - 15.5 * s, 4.6 * s, 2.6 * s, hi(c2), -0.5);
    ctx.restore();
    ell(ctx, x, hy - 8.5 * s, 15.5 * s, 4.2 * s, shade(c2, 0.92), 0, 2.1 * s);
    ell(ctx, x + 6 * s, hy - 7.6 * s, 9 * s, 2.6 * s, cel(shade(c2, 0.92)));
  },
  cat(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const wag = Math.sin(t * 3.4 + ph * 2) * 0.35;
    // tail, wagging
    ctx.save();
    ctx.translate(x - 15 * s, y - 11 * s); ctx.rotate(wag);
    ctx.beginPath(); ctx.arc(-4 * s, -6 * s, 11 * s, Math.PI * 0.75, Math.PI * 1.95);
    ctx.strokeStyle = c; ctx.lineWidth = 5.4 * s; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-4 * s, -6 * s, 11 * s, Math.PI * 1.62, Math.PI * 1.95);
    ctx.strokeStyle = shade(c, 0.78); ctx.lineWidth = 5.4 * s; ctx.stroke();
    ctx.restore();
    ell(ctx, x, y - 10 * s, 16.5 * s, 10.5 * s, c, 0, 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y - 10 * s, 16.5 * s, 10.5 * s, 0, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 9 * s, y - 4 * s, 12 * s, 8 * s, cel(c));
    ell(ctx, x - 2 * s, y - 6.5 * s, 9 * s, 5.5 * s, hi(c));
    ctx.restore();
    // stripes
    ctx.strokeStyle = shade(c, 0.76); ctx.lineWidth = 2.8 * s; ctx.lineCap = 'round';
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y - 15 * s, 4.6 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    line(ctx, x - 9 * s, y - 5 * s, x - 9 * s, y - 1 * s, c, 5.4 * s);
    line(ctx, x + 9 * s, y - 5 * s, x + 9 * s, y - 1 * s, shade(c, 0.92), 5.4 * s);
    ell(ctx, x - 9 * s, y - 1.4 * s, 4.4 * s, 2.4 * s, hi(c));
    ell(ctx, x + 9 * s, y - 1.4 * s, 4.4 * s, 2.4 * s, hi(c));
    // head
    const hx = x + 15 * s, hy = y - 20 * s + Math.sin(t * 2.3 + ph) * 0.8 * s;
    tri(ctx, hx - 8 * s, hy - 5 * s, hx - 6 * s, hy - 15 * s, hx - 1 * s, hy - 8 * s, c, 2 * s);
    tri(ctx, hx + 2 * s, hy - 8 * s, hx + 7 * s, hy - 15 * s, hx + 9 * s, hy - 4 * s, c, 2 * s);
    tri(ctx, hx - 6.2 * s, hy - 7 * s, hx - 5.2 * s, hy - 12.4 * s, hx - 2.2 * s, hy - 8 * s, '#f2a7b8');
    tri(ctx, hx + 4 * s, hy - 8 * s, hx + 6.6 * s, hy - 12.4 * s, hx + 7.4 * s, hy - 6 * s, '#f2a7b8');
    circ(ctx, hx, hy, 10 * s, c, 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(hx, hy, 10 * s, 0, Math.PI * 2); ctx.clip();
    ell(ctx, hx + 7 * s, hy + 5 * s, 7 * s, 7 * s, cel(c));
    ell(ctx, hx, hy + 6.5 * s, 6.4 * s, 4.6 * s, hi(c));
    ctx.restore();
    const bl = blinkAt(t, ph + 0.4);
    eye(ctx, hx - 3.8 * s, hy - 1 * s, s * 0.92, '#2e7d52', bl);
    eye(ctx, hx + 3.8 * s, hy - 1 * s, s * 0.92, '#2e7d52', bl);
    tri(ctx, hx - 1.8 * s, hy + 3.4 * s, hx + 1.8 * s, hy + 3.4 * s, hx, hy + 5.6 * s, c2 || '#e88ca0');
    ctx.beginPath(); ctx.arc(hx - 2 * s, hy + 5.4 * s, 2.1 * s, Math.PI * 0.1, Math.PI * 0.9);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5 * s; ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + 2 * s, hy + 5.4 * s, 2.1 * s, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
    blush(ctx, hx - 7.4 * s, hy + 3.6 * s, s * 0.85);
    blush(ctx, hx + 7.4 * s, hy + 3.6 * s, s * 0.85);
    ctx.strokeStyle = 'rgba(70,55,80,0.65)'; ctx.lineWidth = 1.3 * s; ctx.lineCap = 'round';
    for (const side of [-1, 1]) for (const dy of [2.6, 5]) {
      line(ctx, hx + side * 6.5 * s, hy + dy * s, hx + side * 13.5 * s, hy + (dy - 1.2) * s, 'rgba(70,55,80,0.65)', 1.3 * s);
    }
  },
  dog(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const wag = Math.sin(t * 6.5 + ph * 2) * 0.4;
    ctx.save();
    ctx.translate(x - 18 * s, y - 18 * s); ctx.rotate(-0.5 + wag);
    line(ctx, 0, 0, -11 * s, -8 * s, c, 5.4 * s);
    circ(ctx, -11.5 * s, -8.5 * s, 3.4 * s, hi(c));
    ctx.restore();
    line(ctx, x - 13 * s, y - 8 * s, x - 13 * s, y - 1.5 * s, shade(c, 0.92), 6 * s);
    line(ctx, x + 13 * s, y - 8 * s, x + 13 * s, y - 1.5 * s, c, 6 * s);
    ell(ctx, x - 13 * s, y - 1.6 * s, 5 * s, 2.7 * s, hi(c));
    ell(ctx, x + 13 * s, y - 1.6 * s, 5 * s, 2.7 * s, hi(c));
    ell(ctx, x, y - 15 * s, 19.5 * s, 11.5 * s, c, 0, 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y - 15 * s, 19.5 * s, 11.5 * s, 0, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 11 * s, y - 8 * s, 14 * s, 9 * s, cel(c));
    ell(ctx, x - 4 * s, y - 10 * s, 11 * s, 6 * s, hi(c));
    circ(ctx, x - 6 * s, y - 19 * s, 6.4 * s, c2 || shade(c, 0.8));
    ctx.restore();
    const hx = x + 19 * s, hy = y - 26 * s + Math.sin(t * 2.6 + ph) * 0.9 * s;
    // floppy ear behind head
    ell(ctx, hx - 6 * s, hy - 1 * s, 5.4 * s, 11 * s, shade(c, 0.7), 0.4 + Math.sin(t * 2.6 + ph) * 0.06, 2 * s);
    circ(ctx, hx, hy, 10.5 * s, c, 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(hx, hy, 10.5 * s, 0, Math.PI * 2); ctx.clip();
    ell(ctx, hx + 7.5 * s, hy + 5.5 * s, 7.5 * s, 7.5 * s, cel(c));
    circ(ctx, hx - 3 * s, hy - 7.5 * s, 5 * s, c2 || shade(c, 0.8));
    ctx.restore();
    ell(ctx, hx + 8 * s, hy + 4.4 * s, 7 * s, 5.2 * s, hi(c), 0, 1.9 * s);
    ell(ctx, hx + 13.6 * s, hy + 2.2 * s, 3 * s, 2.5 * s, '#33283e');
    circ(ctx, hx + 12.7 * s, hy + 1.4 * s, 0.9 * s, 'rgba(255,255,255,0.9)');
    // happy open mouth + tongue
    ctx.beginPath(); ctx.arc(hx + 7.5 * s, hy + 6.4 * s, 3.6 * s, Math.PI * 0.05, Math.PI * 0.95);
    ctx.closePath(); fillStroke(ctx, '#7a3b47', 1.5 * s);
    ell(ctx, hx + 8.6 * s, hy + 10.6 * s, 2.7 * s, 3.6 * s, '#f28ba8', 0.15, 1.4 * s);
    const bl = blinkAt(t, ph + 0.7);
    eye(ctx, hx - 1.5 * s, hy - 2.6 * s, s * 0.95, '#5a3a2a', bl);
    eye(ctx, hx + 6.4 * s, hy - 2.6 * s, s * 0.95, '#5a3a2a', bl);
    blush(ctx, hx - 6.4 * s, hy + 3.4 * s, s * 0.85);
    // collar + tag
    ctx.beginPath(); ctx.arc(hx - 4 * s, hy + 7 * s, 8.5 * s, Math.PI * 0.25, Math.PI * 0.95);
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4.4 * s; ctx.lineCap = 'round'; ctx.stroke();
    circ(ctx, hx - 1 * s, hy + 15.5 * s, 2.7 * s, '#f6c453', 1.4 * s);
  },
  lamp(ctx, e) {
    const { x, y, s, c, t, ph } = e;
    ell(ctx, x, y - 1.5 * s, 10 * s, 3.4 * s, '#3a3f52', 0, 1.8 * s);
    line(ctx, x, y - 2 * s, x, y - 62 * s, '#3a3f52', 4.6 * s);
    line(ctx, x - 1.4 * s, y - 4 * s, x - 1.4 * s, y - 60 * s, '#5a6076', 1.7 * s);
    circ(ctx, x, y - 34 * s, 3.6 * s, '#4a5064', 1.6 * s);
    const flicker = 0.42 + 0.1 * Math.sin(t * 7 + ph * 5) * Math.sin(t * 1.3 + ph);
    glow(ctx, x, y - 72 * s, 36 * s, c, flicker);
    // lantern cage
    poly(ctx, [[x - 10 * s, y - 62 * s], [x + 10 * s, y - 62 * s], [x + 7.5 * s, y - 80 * s], [x - 7.5 * s, y - 80 * s]],
      mix(c, '#ffffff', 0.25), 2.1 * s);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 10 * s, y - 62 * s); ctx.lineTo(x + 10 * s, y - 62 * s);
    ctx.lineTo(x + 7.5 * s, y - 80 * s); ctx.lineTo(x - 7.5 * s, y - 80 * s); ctx.closePath(); ctx.clip();
    rect(ctx, x + 2.5 * s, y - 81 * s, 8 * s, 20 * s, 'rgba(217,164,65,0.45)');
    circ(ctx, x, y - 71 * s, 4.6 * s, '#fff7cf');
    ctx.restore();
    line(ctx, x, y - 80 * s, x, y - 62 * s, '#3a3f52', 1.8 * s);
    poly(ctx, [[x - 13 * s, y - 79 * s], [x + 13 * s, y - 79 * s], [x, y - 92 * s]], '#3a3f52', 2.1 * s);
    poly(ctx, [[x, y - 92 * s], [x + 13 * s, y - 79 * s], [x, y - 79 * s]], '#2c3040');
    circ(ctx, x, y - 93.5 * s, 2.6 * s, '#d9a441', 1.3 * s);
  },
  sign(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    line(ctx, x - 3 * s, y, x - 3 * s, y - 42 * s, '#6b4630', 5.4 * s);
    line(ctx, x + 14 * s, y, x + 14 * s, y - 42 * s, '#5e3b22', 5 * s);
    const sway = Math.sin(t * 1.7 + ph) * 0.02;
    ctx.save();
    ctx.translate(x + 5 * s, y - 66 * s); ctx.rotate(sway);
    rr(ctx, -36 * s, -2 * s, 72 * s, 30 * s, 5 * s, c, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(-36 * s, -2 * s, 72 * s, 30 * s, 5 * s); ctx.clip();
    rect(ctx, 14 * s, -2 * s, 22 * s, 30 * s, cel(c));
    rect(ctx, -36 * s, -2 * s, 72 * s, 5 * s, hi(c));
    ctx.restore();
    ctx.strokeStyle = shade(c, 0.66); ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.roundRect(-31.5 * s, 2.5 * s, 63 * s, 21 * s, 3.5 * s); ctx.stroke();
    circ(ctx, -29 * s, 4 * s, 1.9 * s, '#8a6b4a');
    circ(ctx, 29 * s, 4 * s, 1.9 * s, '#8a6b4a');
    ctx.fillStyle = c2 || '#3a2a1c';
    ctx.font = `bold ${15 * s}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(e.text || 'SHOP', 0, 13.5 * s);
    ctx.restore();
  },
  stall(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    // counter with wood planks
    rr(ctx, x - 39 * s, y - 35 * s, 78 * s, 35 * s, 3 * s, '#9a6a42', 2.3 * s);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x - 39 * s, y - 35 * s, 78 * s, 35 * s, 3 * s); ctx.clip();
    rect(ctx, x + 16 * s, y - 35 * s, 23 * s, 35 * s, '#7d5433');
    ctx.strokeStyle = 'rgba(90,58,34,0.55)'; ctx.lineWidth = 1.6 * s;
    for (const dx of [-26, -13, 0, 13, 26]) line(ctx, x + dx * s, y - 35 * s, x + dx * s, y, 'rgba(90,58,34,0.55)', 1.6 * s);
    ctx.restore();
    rr(ctx, x - 43 * s, y - 42 * s, 86 * s, 9 * s, 3 * s, '#6b4630', 2.1 * s);
    line(ctx, x - 37 * s, y - 42 * s, x - 37 * s, y - 80 * s, '#6b4630', 4.4 * s);
    line(ctx, x + 37 * s, y - 42 * s, x + 37 * s, y - 80 * s, '#5e3b22', 4.4 * s);
    // striped canopy with scallop fringe
    const lift = Math.sin(t * 1.8 + ph) * 1.2 * s;
    for (let i = 0; i < 6; i++) {
      const ax = x - 46 * s + i * 15.4 * s;
      const tone = i % 2 ? '#fdf6e3' : c;
      poly(ctx, [[ax, y - 94 * s], [ax + 15.4 * s, y - 94 * s], [ax + 18.5 * s, y - 75 * s + lift], [ax - 3 * s, y - 75 * s + lift]],
        tone, 1.8 * s);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ax, y - 94 * s); ctx.lineTo(ax + 15.4 * s, y - 94 * s);
      ctx.lineTo(ax + 18.5 * s, y - 75 * s + lift); ctx.lineTo(ax - 3 * s, y - 75 * s + lift);
      ctx.closePath(); ctx.clip();
      rect(ctx, ax + 9 * s, y - 95 * s, 10 * s, 22 * s, cel(tone));
      ctx.restore();
      circ(ctx, ax + 7.7 * s, y - 75 * s + lift, 4.8 * s, tone, 1.6 * s);
    }
    // hanging mini lanterns
    for (const dx of [-30, 30]) {
      const sway = Math.sin(t * 2 + ph + dx) * 0.16;
      ctx.save();
      ctx.translate(x + dx * s, y - 74 * s); ctx.rotate(sway);
      line(ctx, 0, 0, 0, 6 * s, INK, 1.6 * s);
      glow(ctx, 0, 12 * s, 15 * s, '#ffd76e', 0.5);
      ell(ctx, 0, 12 * s, 5.6 * s, 6.8 * s, '#e4574d', 0, 1.7 * s);
      ell(ctx, -1.8 * s, 9.8 * s, 1.8 * s, 3 * s, 'rgba(255,255,255,0.75)');
      ctx.restore();
    }
    // goods piles with highlights + steam
    const goods = [c2 || '#e4574d', '#f2a03d', '#57a75e'];
    goods.forEach((g, gi) => {
      const gx = x - 27 * s + gi * 27 * s;
      for (const [dx, dy] of [[-7, -46], [7, -46], [-3.5, -53], [4, -53], [0, -59]]) {
        circ(ctx, gx + dx * s, y + dy * s, 5.6 * s, g, 1.7 * s);
        circ(ctx, gx + (dx - 1.8) * s, y + (dy - 2) * s, 1.6 * s, 'rgba(255,255,255,0.85)');
      }
      rr(ctx, gx - 13 * s, y - 44 * s, 26 * s, 6 * s, 2 * s, '#8a5a38', 1.6 * s);
    });
    puffs(ctx, x - 27 * s, y - 64 * s, s * 0.8, t, ph + 2);
    if (e.text) {
      ctx.fillStyle = '#fdf6e3';
      ctx.font = `bold ${12.5 * s}px Georgia, serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e.text, x, y - 17 * s);
    }
  },
  lantern(ctx, e) {
    const { x, y, s, c, t, ph } = e;
    line(ctx, x, y - 36 * s, x, y - 25 * s, '#3a2a1c', 2.2 * s);
    glow(ctx, x, y, 38 * s, c, 0.5 + 0.1 * Math.sin(t * 2.4 + ph * 3));
    ell(ctx, x, y, 15.5 * s, 19.5 * s, c, 0, 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, 15.5 * s, 19.5 * s, 0, 0, Math.PI * 2); ctx.clip();
    rect(ctx, x + 5 * s, y - 20 * s, 11 * s, 40 * s, cel(c));
    ell(ctx, x - 6 * s, y - 6 * s, 5.5 * s, 10 * s, 'rgba(255,255,255,0.55)', -0.25);
    ctx.strokeStyle = shade(c, 0.74); ctx.lineWidth = 1.7 * s;
    for (const dx of [-10, -5, 0, 5, 10]) {
      ctx.beginPath(); ctx.ellipse(x, y, Math.abs(dx) * s + 2.4 * s, 19.5 * s, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    // emblem
    circ(ctx, x, y, 5.6 * s, 'rgba(253,246,227,0.92)', 1.5 * s);
    circ(ctx, x, y, 2.6 * s, shade(c, 0.72));
    rr(ctx, x - 7.5 * s, y - 24.5 * s, 15 * s, 5.5 * s, 2 * s, '#d9a441', 1.8 * s);
    rr(ctx, x - 7.5 * s, y + 19 * s, 15 * s, 5.5 * s, 2 * s, '#d9a441', 1.8 * s);
    const sway = Math.sin(t * 2.2 + ph * 2) * 2.6 * s;
    curve(ctx, x, y + 24.5 * s, x + sway * 0.4, y + 30 * s, x + sway, y + 37 * s, '#c0392b', 3 * s);
    circ(ctx, x + sway, y + 38 * s, 2.2 * s, '#e4574d');
  },
  balloon(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    ell(ctx, x, y - 47 * s, 25 * s, 30 * s, c, 0, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y - 47 * s, 25 * s, 30 * s, 0, 0, Math.PI * 2); ctx.clip();
    rect(ctx, x - 9.5 * s, y - 79 * s, 19 * s, 66 * s, c2 || '#fdf6e3');
    rect(ctx, x + 12 * s, y - 79 * s, 14 * s, 66 * s, 'rgba(55,50,94,0.3)');
    ctx.strokeStyle = shade(c, 0.8); ctx.lineWidth = 1.8 * s;
    for (const dx of [-17, -9.5, 9.5, 17]) {
      ctx.beginPath(); ctx.ellipse(x, y - 47 * s, Math.abs(dx) * s, 30 * s, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ell(ctx, x - 11 * s, y - 60 * s, 6.5 * s, 11 * s, 'rgba(255,255,255,0.55)', -0.4);
    ctx.restore();
    // skirt + ropes + basket
    poly(ctx, [[x - 10 * s, y - 20 * s], [x + 10 * s, y - 20 * s], [x + 6 * s, y - 12 * s], [x - 6 * s, y - 12 * s]], shade(c, 0.82), 1.9 * s);
    line(ctx, x - 9 * s, y - 14 * s, x - 8 * s, y - 4 * s, '#6b4630', 1.9 * s);
    line(ctx, x + 9 * s, y - 14 * s, x + 8 * s, y - 4 * s, '#6b4630', 1.9 * s);
    const flame = 0.8 + 0.35 * Math.sin(t * 9 + ph * 4);
    poly(ctx, [[x - 3.4 * s, y - 6 * s], [x + 3.4 * s, y - 6 * s], [x, y - 6 * s - 9 * s * flame]], '#f2a03d');
    rr(ctx, x - 11.5 * s, y - 6 * s, 23 * s, 15 * s, 3.5 * s, '#9a6a42', 2.1 * s);
    ctx.strokeStyle = 'rgba(90,58,34,0.6)'; ctx.lineWidth = 1.6 * s;
    line(ctx, x - 11.5 * s, y - 1 * s, x + 11.5 * s, y - 1 * s, 'rgba(90,58,34,0.6)', 1.6 * s);
    line(ctx, x - 11.5 * s, y + 4 * s, x + 11.5 * s, y + 4 * s, 'rgba(90,58,34,0.6)', 1.6 * s);
    // tiny passenger head peeking out
    circ(ctx, x + 3 * s, y - 9 * s, 4.6 * s, '#ffd9b8', 1.6 * s);
    ctx.beginPath(); ctx.arc(x + 3 * s, y - 10.5 * s, 4.6 * s, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = hairOf(ph); ctx.fill();
    circ(ctx, x + 1.6 * s, y - 8.6 * s, 0.8 * s, '#241a30');
    circ(ctx, x + 4.6 * s, y - 8.6 * s, 0.8 * s, '#241a30');
  },
  snowman(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    circ(ctx, x, y - 20 * s, 21.5 * s, '#ffffff', 2.3 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y - 20 * s, 21.5 * s, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 12 * s, y - 10 * s, 15 * s, 13 * s, '#c9dcf2');
    ell(ctx, x - 9 * s, y - 30 * s, 9 * s, 5.5 * s, '#ffffff');
    ctx.restore();
    const hy = y - 53 * s + Math.sin(t * 1.9 + ph) * 0.7 * s;
    circ(ctx, x, hy, 15 * s, '#ffffff', 2.3 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, hy, 15 * s, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 9 * s, hy + 7 * s, 10 * s, 9 * s, '#c9dcf2');
    ctx.restore();
    // top hat
    rr(ctx, x - 9.5 * s, hy - 34 * s, 19 * s, 18 * s, 2.5 * s, '#2c3e50', 2.1 * s);
    rect(ctx, x + 2 * s, hy - 34 * s, 7.5 * s, 18 * s, '#1d2a3a');
    rect(ctx, x - 9.5 * s, hy - 21 * s, 19 * s, 4.6 * s, c2 || '#c0392b');
    ell(ctx, x, hy - 16.5 * s, 14.5 * s, 3.8 * s, '#2c3e50', 0, 2 * s);
    // face
    const bl = blinkAt(t, ph + 0.2);
    eye(ctx, x - 5 * s, hy - 2.5 * s, s * 0.9, '#2c4a6e', bl);
    eye(ctx, x + 5 * s, hy - 2.5 * s, s * 0.9, '#2c4a6e', bl);
    poly(ctx, [[x - 1 * s, hy + 1.5 * s], [x + 17 * s, hy + 4.5 * s], [x - 1 * s, hy + 6 * s]], '#e67e22', 1.7 * s);
    line(ctx, x + 4 * s, hy + 2.8 * s, x + 5 * s, hy + 5 * s, '#c95f16', 1.5 * s);
    ctx.beginPath(); ctx.arc(x - 1 * s, hy + 6.5 * s, 4.6 * s, Math.PI * 0.25, Math.PI * 0.85);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8 * s; ctx.lineCap = 'round'; ctx.stroke();
    blush(ctx, x - 9.6 * s, hy + 4.6 * s, s);
    blush(ctx, x + 9.6 * s, hy + 4.6 * s, s);
    // twig arms, one waving
    const wave = Math.sin(t * 3.6 + ph) * 3 * s;
    line(ctx, x - 17 * s, y - 36 * s, x - 33 * s, y - 50 * s + wave, '#6b4630', 3.8 * s);
    line(ctx, x - 29 * s, y - 46 * s + wave * 0.8, x - 36 * s, y - 54 * s + wave, '#6b4630', 2.6 * s);
    line(ctx, x + 17 * s, y - 36 * s, x + 32 * s, y - 46 * s, '#6b4630', 3.8 * s);
    line(ctx, x + 28 * s, y - 43 * s, x + 34 * s, y - 51 * s, '#6b4630', 2.6 * s);
    circ(ctx, x, y - 29 * s, 2.4 * s, '#2c3e50');
    circ(ctx, x, y - 19 * s, 2.4 * s, '#2c3e50');
    circ(ctx, x, y - 9.5 * s, 2.4 * s, '#2c3e50');
    // scarf with fluttering tail
    rr(ctx, x - 13 * s, hy + 11 * s, 26 * s, 7.5 * s, 3.5 * s, c || '#c0392b', 2 * s);
    rect(ctx, x + 3 * s, hy + 11 * s, 10 * s, 7.5 * s, cel(c || '#c0392b'));
    const fl = Math.sin(t * 3 + ph) * 2.6 * s;
    poly(ctx, [[x + 7 * s, hy + 17 * s], [x + 14.5 * s, hy + 17 * s], [x + 15.5 * s + fl, hy + 34 * s], [x + 8 * s + fl, hy + 34 * s]],
      c || '#c0392b', 1.9 * s);
    line(ctx, x + 8.6 * s + fl, hy + 29 * s, x + 15 * s + fl, hy + 29 * s, shade(c || '#c0392b', 0.75), 2.2 * s);
  },
  tent(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    poly(ctx, [[x - 44 * s, y], [x, y - 54 * s], [x + 44 * s, y]], c, 2.4 * s);
    poly(ctx, [[x, y - 54 * s], [x + 44 * s, y], [x + 13 * s, y]], cel(c));
    ctx.strokeStyle = shade(c, 0.84); ctx.lineWidth = 1.8 * s;
    line(ctx, x - 30 * s, y - 18 * s, x + 30 * s, y - 18 * s, shade(c, 0.84), 1.8 * s);
    line(ctx, x - 16 * s, y - 36 * s, x + 16 * s, y - 36 * s, shade(c, 0.84), 1.8 * s);
    // glowing doorway
    glow(ctx, x, y - 14 * s, 24 * s, '#ffd76e', 0.35);
    poly(ctx, [[x - 14 * s, y], [x, y - 36 * s], [x + 14 * s, y]], c2 || '#3a2a1c', 2.1 * s);
    poly(ctx, [[x - 8 * s, y], [x, y - 27 * s], [x + 8 * s, y]], '#ffd76e');
    poly(ctx, [[x, y - 27 * s], [x + 8 * s, y], [x, y]], '#f2a03d');
    // pennant flutter + guy ropes
    line(ctx, x, y - 54 * s, x, y - 63 * s, '#6b4630', 2.6 * s);
    const fl = Math.sin(t * 6.5 + ph * 2) * 2.6 * s;
    poly(ctx, [[x, y - 63 * s], [x + 16 * s, y - 59.5 * s + fl], [x, y - 55 * s]], '#e4574d', 1.6 * s);
    line(ctx, x - 44 * s, y - 2 * s, x - 56 * s, y + 2 * s, 'rgba(90,80,90,0.7)', 1.7 * s);
    line(ctx, x + 44 * s, y - 2 * s, x + 56 * s, y + 2 * s, 'rgba(90,80,90,0.7)', 1.7 * s);
    circ(ctx, x - 56 * s, y + 2 * s, 2.2 * s, '#8a8f98');
    circ(ctx, x + 56 * s, y + 2 * s, 2.2 * s, '#8a8f98');
  },
  rocket(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const bob = Math.sin(t * 2.2 + ph) * 1.6 * s;
    const ry = y + bob;
    // exhaust smoke
    puffs(ctx, x, ry + 12 * s, s * 1.05, t, ph, '226,232,244');
    // fins
    poly(ctx, [[x - 14 * s, ry - 36 * s], [x - 31 * s, ry - 5 * s], [x - 13 * s, ry - 9 * s]], c2, 2.2 * s);
    poly(ctx, [[x + 14 * s, ry - 36 * s], [x + 31 * s, ry - 5 * s], [x + 13 * s, ry - 9 * s]], cel(c2), 2.2 * s);
    // body
    ell(ctx, x, ry - 53 * s, 17.5 * s, 45 * s, c, 0, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, ry - 53 * s, 17.5 * s, 45 * s, 0, 0, Math.PI * 2); ctx.clip();
    rect(ctx, x + 6 * s, ry - 100 * s, 12 * s, 96 * s, cel(c));
    rect(ctx, x - 17.5 * s, ry - 32 * s, 35 * s, 7.5 * s, c2);
    rect(ctx, x - 17.5 * s, ry - 32 * s, 35 * s, 2.6 * s, hi(c2));
    ell(ctx, x - 9 * s, ry - 74 * s, 5 * s, 13 * s, 'rgba(255,255,255,0.65)', -0.2);
    ctx.restore();
    poly(ctx, [[x - 15.5 * s, ry - 79 * s], [x, ry - 106 * s], [x + 15.5 * s, ry - 79 * s]], c2, 2.2 * s);
    poly(ctx, [[x, ry - 106 * s], [x + 15.5 * s, ry - 79 * s], [x, ry - 79 * s]], cel(c2));
    // porthole with a tiny astronaut face
    circ(ctx, x, ry - 63 * s, 9.5 * s, '#bfe3ea', 3 * s);
    circ(ctx, x, ry - 62 * s, 5.6 * s, '#ffd9b8');
    ctx.beginPath(); ctx.arc(x, ry - 64.5 * s, 5.6 * s, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = hairOf(ph); ctx.fill();
    circ(ctx, x - 2 * s, ry - 61.4 * s, 0.95 * s, '#241a30');
    circ(ctx, x + 2 * s, ry - 61.4 * s, 0.95 * s, '#241a30');
    blush(ctx, x - 4 * s, ry - 59.4 * s, s * 0.6);
    blush(ctx, x + 4 * s, ry - 59.4 * s, s * 0.6);
    poly(ctx, [[x - 7 * s, ry - 70 * s], [x - 2 * s, ry - 70 * s], [x - 6 * s, ry - 57 * s], [x - 9 * s, ry - 57 * s]],
      'rgba(255,255,255,0.55)');
    // flickering flame
    const fl = 1 + 0.22 * Math.sin(t * 11 + ph * 4) + 0.1 * Math.sin(t * 23 + ph);
    poly(ctx, [[x - 9.5 * s, ry - 9 * s], [x + 9.5 * s, ry - 9 * s], [x, ry + 19 * s * fl]], '#f2a03d', 1.9 * s);
    poly(ctx, [[x - 5.5 * s, ry - 9 * s], [x + 5.5 * s, ry - 9 * s], [x, ry + 10 * s * fl]], '#ffd76e');
    poly(ctx, [[x - 2.6 * s, ry - 9 * s], [x + 2.6 * s, ry - 9 * s], [x, ry + 3.5 * s * fl]], '#fff7cf');
  },
  planet(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    glow(ctx, x, y, 46 * s, c, 0.32);
    circ(ctx, x, y, 26.5 * s, c, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 26.5 * s, 0, Math.PI * 2); ctx.clip();
    // drifting cloud bands
    const drift = Math.sin(t * 0.35 + ph) * 4 * s;
    ell(ctx, x - 6 * s + drift, y - 13 * s, 24 * s, 6 * s, shade(c, 0.88));
    ell(ctx, x + 4 * s - drift, y + 3 * s, 26 * s, 6.4 * s, shade(c, 1.14));
    ell(ctx, x - 2 * s + drift * 0.6, y + 15 * s, 22 * s, 5.4 * s, shade(c, 0.9));
    circ(ctx, x + 11 * s, y - 3 * s, 6.4 * s, shade(c, 0.74));
    circ(ctx, x + 9.4 * s, y - 5 * s, 2.2 * s, hi(c));
    ell(ctx, x + 14 * s, y + 12 * s, 14 * s, 16 * s, 'rgba(40,36,84,0.32)');
    ell(ctx, x - 12 * s, y - 14 * s, 10 * s, 6 * s, 'rgba(255,255,255,0.5)', -0.5);
    ctx.restore();
    // ring: back half behind, front half over — drawn as two arcs
    ctx.beginPath(); ctx.ellipse(x, y + 4 * s, 45 * s, 11.5 * s, -0.18, Math.PI * 1.02, Math.PI * 1.98);
    ctx.strokeStyle = shade(c2 || '#d9a441', 0.86); ctx.lineWidth = 5.4 * s; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y + 4 * s, 45 * s, 11.5 * s, -0.18, Math.PI * 0.02, Math.PI * 0.98);
    ctx.strokeStyle = c2 || '#d9a441'; ctx.lineWidth = 5.4 * s; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y + 4 * s, 38 * s, 9 * s, -0.18, Math.PI * 0.05, Math.PI * 0.95);
    ctx.strokeStyle = hi(c2 || '#d9a441'); ctx.lineWidth = 2.2 * s; ctx.stroke();
    // tiny orbiting moon
    const oa = t * 0.55 + ph * 2;
    const mx = x + Math.cos(oa) * 52 * s, my = y + Math.sin(oa) * 15 * s - 6 * s;
    circ(ctx, mx, my, 4.6 * s, '#e8e2d5', 1.6 * s);
    circ(ctx, mx - 1.4 * s, my - 1 * s, 1.3 * s, '#c9c2b2');
  },
  robot(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const bob = Math.sin(t * 2.4 + ph) * 1.1 * s;
    line(ctx, x - 6.5 * s, y - 14 * s, x - 6.5 * s, y - 3 * s, shade(c, 0.72), 6.6 * s);
    line(ctx, x + 6.5 * s, y - 14 * s, x + 6.5 * s, y - 3 * s, shade(c, 0.66), 6.6 * s);
    ell(ctx, x - 6.5 * s, y - 2.2 * s, 6 * s, 3.2 * s, shade(c, 0.6), 0, 1.7 * s);
    ell(ctx, x + 6.5 * s, y - 2.2 * s, 6 * s, 3.2 * s, shade(c, 0.6), 0, 1.7 * s);
    const by = y + bob;
    // arms: one waving
    line(ctx, x - 15 * s, by - 38 * s, x - 24 * s, by - 23 * s, shade(c, 0.84), 6.4 * s);
    circ(ctx, x - 24.5 * s, by - 21.5 * s, 4.8 * s, shade(c, 0.68), 1.8 * s);
    const wa = Math.sin(t * 5 + ph) * 3.6 * s;
    line(ctx, x + 15 * s, by - 38 * s, x + 23 * s, by - 50 * s, shade(c, 0.84), 6.4 * s);
    line(ctx, x + 23 * s, by - 50 * s, x + 26 * s + wa, by - 60 * s, shade(c, 0.78), 5.6 * s);
    circ(ctx, x + 26.5 * s + wa, by - 61.5 * s, 4.8 * s, shade(c, 0.68), 1.8 * s);
    // torso with heart-core
    rr(ctx, x - 15.5 * s, by - 45 * s, 31 * s, 33 * s, 7 * s, c, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x - 15.5 * s, by - 45 * s, 31 * s, 33 * s, 7 * s); ctx.clip();
    rect(ctx, x + 6 * s, by - 45 * s, 10 * s, 33 * s, cel(c));
    rect(ctx, x - 15.5 * s, by - 45 * s, 31 * s, 5 * s, hi(c));
    ctx.restore();
    const pulse = 1 + 0.13 * Math.sin(t * 3.6 + ph);
    glow(ctx, x, by - 32 * s, 13 * s * pulse, c2 || '#f6c453', 0.55);
    circ(ctx, x, by - 32 * s, 6.4 * s * pulse, c2 || '#f6c453', 2 * s);
    circ(ctx, x - 2 * s, by - 34.4 * s, 1.9 * s, 'rgba(255,255,255,0.9)');
    rr(ctx, x - 10 * s, by - 21 * s, 20 * s, 4 * s, 2 * s, shade(c, 0.7));
    circ(ctx, x - 6 * s, by - 19 * s, 1.4 * s, '#57e6c9');
    circ(ctx, x, by - 19 * s, 1.4 * s, '#e4574d');
    circ(ctx, x + 6 * s, by - 19 * s, 1.4 * s, '#f6c453');
    // head with screen face
    rr(ctx, x - 14.5 * s, by - 71 * s, 29 * s, 25 * s, 7 * s, shade(c, 1.08), 2.4 * s);
    rr(ctx, x - 11.5 * s, by - 68 * s, 23 * s, 19 * s, 5 * s, '#232a44');
    const bl = blinkAt(t, ph + 0.55);
    if (bl) {
      line(ctx, x - 8.5 * s, by - 59 * s, x - 3.5 * s, by - 59 * s, '#57e6c9', 2.4 * s);
      line(ctx, x + 3.5 * s, by - 59 * s, x + 8.5 * s, by - 59 * s, '#57e6c9', 2.4 * s);
    } else {
      ell(ctx, x - 6 * s, by - 59.5 * s, 2.9 * s, 4 * s, '#57e6c9');
      ell(ctx, x + 6 * s, by - 59.5 * s, 2.9 * s, 4 * s, '#57e6c9');
      circ(ctx, x - 6.9 * s, by - 61.2 * s, 1 * s, '#ffffff');
      circ(ctx, x + 5.1 * s, by - 61.2 * s, 1 * s, '#ffffff');
    }
    ctx.beginPath(); ctx.arc(x, by - 54.5 * s, 3.6 * s, Math.PI * 0.15, Math.PI * 0.85);
    ctx.strokeStyle = '#57e6c9'; ctx.lineWidth = 2.1 * s; ctx.lineCap = 'round'; ctx.stroke();
    ell(ctx, x - 9 * s, by - 54.5 * s, 2.6 * s, 1.6 * s, 'rgba(244,130,150,0.6)');
    ell(ctx, x + 9 * s, by - 54.5 * s, 2.6 * s, 1.6 * s, 'rgba(244,130,150,0.6)');
    // ear caps + antenna beacon
    rr(ctx, x - 18 * s, by - 64 * s, 4.4 * s, 11 * s, 2 * s, shade(c, 0.78), 1.8 * s);
    rr(ctx, x + 13.6 * s, by - 64 * s, 4.4 * s, 11 * s, 2 * s, shade(c, 0.72), 1.8 * s);
    line(ctx, x, by - 71 * s, x, by - 81 * s, shade(c, 0.72), 2.8 * s);
    glow(ctx, x, by - 84.5 * s, 11 * s, c2 || '#e4574d', 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(t * 4 + ph)));
    circ(ctx, x, by - 84.5 * s, 3.9 * s, c2 || '#e4574d', 1.7 * s);
    circ(ctx, x - 1.3 * s, by - 85.8 * s, 1.1 * s, 'rgba(255,255,255,0.9)');
  },
  alien(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const bob = Math.sin(t * 2.6 + ph) * 1.6 * s;
    const by = y + bob;
    ell(ctx, x, by - 13 * s, 11.5 * s, 15.5 * s, shade(c, 0.92), 0, 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, by - 13 * s, 11.5 * s, 15.5 * s, 0, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 6.5 * s, by - 6 * s, 8 * s, 11 * s, cel(shade(c, 0.92)));
    ell(ctx, x, by - 9 * s, 6.4 * s, 9 * s, hi(c));
    ctx.restore();
    circ(ctx, x, by - 15 * s, 4.2 * s, c2 || '#f6c453', 1.7 * s);
    circ(ctx, x - 1.4 * s, by - 16.6 * s, 1.2 * s, 'rgba(255,255,255,0.9)');
    // waving arms
    const wa = Math.sin(t * 4.6 + ph) * 3.4 * s;
    line(ctx, x - 10 * s, by - 22 * s, x - 19 * s, by - 11 * s, c, 4.8 * s);
    circ(ctx, x - 19.5 * s, by - 10 * s, 3.8 * s, c, 1.6 * s);
    line(ctx, x + 10 * s, by - 22 * s, x + 18 * s, by - 32 * s, c, 4.8 * s);
    line(ctx, x + 18 * s, by - 32 * s, x + 21 * s + wa, by - 41 * s, c, 4.2 * s);
    circ(ctx, x + 21.5 * s + wa, by - 42 * s, 3.8 * s, c, 1.6 * s);
    // big head
    const hy = by - 47 * s;
    ell(ctx, x, hy, 17.5 * s, 20.5 * s, c, 0, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, hy, 17.5 * s, 20.5 * s, 0, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 11 * s, hy + 9 * s, 12 * s, 15 * s, cel(c));
    ell(ctx, x - 8 * s, hy - 12 * s, 8 * s, 6 * s, hi(c), -0.5);
    ctx.restore();
    // huge glossy eyes
    const bl = blinkAt(t, ph + 0.85);
    for (const side of [-1, 1]) {
      const ex = x + side * 7.4 * s, ey = hy - 1 * s;
      if (bl) {
        ctx.beginPath(); ctx.arc(ex, ey - 2 * s, 4.6 * s, Math.PI * 1.1, Math.PI * 1.9);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round'; ctx.stroke();
      } else {
        ell(ctx, ex, ey, 5 * s, 7.6 * s, '#16281c', side * -0.32, 1.9 * s);
        ell(ctx, ex - 1.4 * s, ey - 2.8 * s, 1.9 * s, 2.9 * s, 'rgba(160,240,200,0.85)', side * -0.32);
        circ(ctx, ex + 1.8 * s, ey + 3.4 * s, 1.1 * s, 'rgba(255,255,255,0.9)');
      }
    }
    ctx.beginPath(); ctx.arc(x, hy + 9.5 * s, 4.6 * s, Math.PI * 0.2, Math.PI * 0.8);
    ctx.strokeStyle = shade(c, 0.58); ctx.lineWidth = 2 * s; ctx.lineCap = 'round'; ctx.stroke();
    blush(ctx, x - 12.4 * s, hy + 7.6 * s, s * 1.1);
    blush(ctx, x + 12.4 * s, hy + 7.6 * s, s * 1.1);
    // antennae with glowing tips
    for (const side of [-1, 1]) {
      const sway = Math.sin(t * 2.8 + ph + side) * 2 * s;
      curve(ctx, x + side * 7 * s, hy - 18 * s, x + side * 12 * s, hy - 26 * s,
        x + side * 13 * s + sway, hy - 31 * s, shade(c, 0.8), 2.6 * s);
      glow(ctx, x + side * 13 * s + sway, hy - 32.5 * s, 9 * s, c2 || '#f6c453', 0.5);
      circ(ctx, x + side * 13 * s + sway, hy - 32.5 * s, 3.4 * s, c2 || '#f6c453', 1.6 * s);
    }
  },
  fish(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const wig = Math.sin(t * 6 + ph * 3) * 3.4 * s;
    // tail fin wiggling
    poly(ctx, [[x - 16 * s, y], [x - 31 * s, y - 12 * s + wig], [x - 27 * s, y + wig * 0.4], [x - 31 * s, y + 12 * s + wig]],
      shade(c, 0.86), 2 * s);
    ell(ctx, x, y, 20.5 * s, 11.5 * s, c, 0, 2.2 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, 20.5 * s, 11.5 * s, 0, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 2 * s, y + 7.5 * s, 17 * s, 7 * s, hi(c));
    ell(ctx, x - 12 * s, y - 6 * s, 11 * s, 7 * s, cel(c));
    // scale arcs
    ctx.strokeStyle = shade(c, 0.84); ctx.lineWidth = 1.7 * s;
    for (const [dx, dy] of [[-12, -4], [-5, -6], [2, -5], [-9, 2], [-2, 1], [5, 2]]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, 4.2 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    ctx.restore();
    // dorsal + pectoral fins
    poly(ctx, [[x - 4 * s, y - 9.5 * s], [x + 5 * s, y - 18 * s], [x + 10 * s, y - 8.5 * s]], c2 || shade(c, 0.8), 1.9 * s);
    const finFlap = Math.sin(t * 6 + ph * 3 + 1) * 2 * s;
    ell(ctx, x + 3 * s, y + 5 * s + finFlap * 0.4, 6.4 * s, 3.4 * s, c2 || shade(c, 0.84), 0.6, 1.7 * s);
    eye(ctx, x + 11.5 * s, y - 3 * s, s * 0.95, '#2c4a6e', blinkAt(t, ph + 0.3));
    ctx.beginPath(); ctx.arc(x + 16.5 * s, y + 2.4 * s, 3 * s, Math.PI * 0.15, Math.PI * 0.8);
    ctx.strokeStyle = shade(c, 0.62); ctx.lineWidth = 1.8 * s; ctx.lineCap = 'round'; ctx.stroke();
    blush(ctx, x + 8.6 * s, y + 3.4 * s, s * 0.85);
    ctx.beginPath(); ctx.arc(x + 5.5 * s, y, 7.5 * s, -1.05, 1.05);
    ctx.strokeStyle = shade(c, 0.7); ctx.lineWidth = 2.1 * s; ctx.stroke();
    // rising bubbles
    for (let i = 0; i < 3; i++) {
      const f = ((t * 0.22 + ph * 0.19 + i / 3) % 1 + 1) % 1;
      const bx = x + (19 + Math.sin(f * 7 + ph) * 3) * s;
      const byy = y - (4 + f * 30) * s;
      ctx.beginPath(); ctx.arc(bx, byy, (1.8 + f * 2.2) * s, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(230,248,255,${0.85 * (1 - f)})`; ctx.lineWidth = 1.6 * s; ctx.stroke();
      circ(ctx, bx - 1 * s, byy - 1.2 * s, 0.8 * s, `rgba(255,255,255,${0.9 * (1 - f)})`);
    }
  },
  wave(ctx, e) {
    const { x, y, s, c, t, ph } = e;
    const bob = Math.sin(t * 1.9 + ph * 2) * 1.8 * s;
    ctx.strokeStyle = c; ctx.lineCap = 'round';
    ctx.lineWidth = 3.6 * s;
    ctx.beginPath();
    ctx.arc(x - 17 * s, y + bob, 10.5 * s, Math.PI * 1.02, Math.PI * 1.98);
    ctx.arc(x + 3 * s, y + bob, 12.5 * s, Math.PI * 1.02, Math.PI * 1.98);
    ctx.arc(x + 22 * s, y + bob, 8.5 * s, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
    // foam caps
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.arc(x + 3 * s, y + bob, 12.5 * s, Math.PI * 1.28, Math.PI * 1.62); ctx.stroke();
    ctx.beginPath(); ctx.arc(x - 17 * s, y + bob, 10.5 * s, Math.PI * 1.3, Math.PI * 1.58); ctx.stroke();
    circ(ctx, x + 14 * s, y - 9 * s + bob, 1.7 * s, 'rgba(255,255,255,0.85)');
    circ(ctx, x - 8 * s, y - 11 * s + bob, 1.4 * s, 'rgba(255,255,255,0.8)');
  },
  fence(ctx, e) {
    const { x, y, s, c } = e;
    rect(ctx, x - 47 * s, y - 27 * s, 94 * s, 5.5 * s, shade(c, 0.9));
    rect(ctx, x - 47 * s, y - 14.5 * s, 94 * s, 5.5 * s, shade(c, 0.9));
    for (let i = 0; i < 6; i++) {
      const fx = x - 45 * s + i * 17.6 * s;
      const tone = i % 2 ? shade(c, 0.96) : c;
      poly(ctx, [[fx, y], [fx, y - 34 * s], [fx + 5.2 * s, y - 41 * s], [fx + 10.4 * s, y - 34 * s], [fx + 10.4 * s, y]], tone, 1.9 * s);
      rect(ctx, fx + 6.4 * s, y - 34 * s, 4 * s, 34 * s, cel(tone));
      line(ctx, fx + 2.6 * s, y - 30 * s, fx + 2.6 * s, y - 6 * s, shade(tone, 0.88), 1.5 * s);
      circ(ctx, fx + 5.2 * s, y - 24.5 * s, 1.4 * s, shade(c, 0.66));
      circ(ctx, fx + 5.2 * s, y - 11.8 * s, 1.4 * s, shade(c, 0.66));
    }
  },
  giraffe(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const spot = c2 || '#b5762f';
    line(ctx, x - 14 * s, y - 34 * s, x - 14 * s, y - 2 * s, c, 7 * s);
    line(ctx, x + 14 * s, y - 34 * s, x + 14 * s, y - 2 * s, shade(c, 0.94), 7 * s);
    ell(ctx, x - 14 * s, y - 1.8 * s, 5.4 * s, 3 * s, shade(c, 0.78));
    ell(ctx, x + 14 * s, y - 1.8 * s, 5.4 * s, 3 * s, shade(c, 0.78));
    // tail swish
    const sw = Math.sin(t * 2.8 + ph) * 4 * s;
    curve(ctx, x - 25 * s, y - 48 * s, x - 33 * s + sw * 0.5, y - 36 * s, x - 31 * s + sw, y - 24 * s, c, 3.8 * s);
    circ(ctx, x - 31 * s + sw, y - 21.5 * s, 4 * s, spot, 1.6 * s);
    ell(ctx, x, y - 43 * s, 26.5 * s, 15.5 * s, c, 0, 2.3 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y - 43 * s, 26.5 * s, 15.5 * s, 0, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 12 * s, y - 34 * s, 18 * s, 11 * s, cel(c));
    ell(ctx, x - 6 * s, y - 36 * s, 15 * s, 8 * s, hi(c));
    ctx.restore();
    // neck with mane
    const nod = Math.sin(t * 1.7 + ph) * 1.8 * s;
    poly(ctx, [[x + 15 * s, y - 50 * s], [x + 33 * s + nod, y - 98 * s], [x + 45 * s + nod, y - 94 * s], [x + 28 * s, y - 41 * s]], c, 2.3 * s);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + 15 * s, y - 50 * s); ctx.lineTo(x + 33 * s + nod, y - 98 * s);
    ctx.lineTo(x + 45 * s + nod, y - 94 * s); ctx.lineTo(x + 28 * s, y - 41 * s); ctx.closePath(); ctx.clip();
    poly(ctx, [[x + 33 * s + nod, y - 98 * s], [x + 45 * s + nod, y - 94 * s], [x + 34 * s, y - 41 * s]], cel(c));
    ctx.restore();
    for (let i = 0; i < 5; i++) {
      const f = i / 4;
      const mx = x + (17 + f * 15) * s + nod * f, my = y + (-54 - f * 40) * s;
      tri(ctx, mx - 3.4 * s, my + 3 * s, mx + 2.6 * s, my - 4.5 * s, mx - 6.4 * s, my - 5.5 * s, spot);
    }
    for (const [dx, dy, r] of [[-13, -47, 5], [1, -38, 4.4], [12, -51, 4.8], [-21, -37, 3.8], [27, -68, 4.2], [33, -84, 3.8]]) {
      ell(ctx, x + dx * s + (dy < -60 ? nod * 0.7 : 0), y + dy * s, r * s, r * 0.78 * s, spot, 0.4);
    }
    // head
    const hx = x + 45 * s + nod, hy = y - 98 * s;
    ell(ctx, hx - 9 * s, hy - 4 * s, 6.4 * s, 3.6 * s, c, -0.7, 1.9 * s);
    ell(ctx, hx - 9 * s, hy - 4 * s, 3.6 * s, 1.9 * s, '#f2a7b8', -0.7);
    line(ctx, hx - 6 * s, hy - 9 * s, hx - 8 * s, hy - 18 * s, shade(c, 0.84), 3.8 * s);
    line(ctx, hx + 2 * s, hy - 10 * s, hx + 2 * s, hy - 19 * s, shade(c, 0.84), 3.8 * s);
    circ(ctx, hx - 8 * s, hy - 19.5 * s, 3.8 * s, spot, 1.7 * s);
    circ(ctx, hx + 2 * s, hy - 20.5 * s, 3.8 * s, spot, 1.7 * s);
    ell(ctx, hx, hy, 12.5 * s, 8.6 * s, c, 0.28, 2.2 * s);
    ell(ctx, hx + 8.5 * s, hy + 4.6 * s, 6.4 * s, 4.8 * s, hi(c), 0.28, 1.8 * s);
    circ(ctx, hx + 12.6 * s, hy + 3.4 * s, 1.7 * s, '#8a5a38');
    ctx.beginPath(); ctx.arc(hx + 8 * s, hy + 6.4 * s, 3.2 * s, Math.PI * 0.1, Math.PI * 0.8);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.7 * s; ctx.lineCap = 'round'; ctx.stroke();
    eye(ctx, hx - 1 * s, hy - 3 * s, s * 1.0, '#5a3a2a', blinkAt(t, ph + 0.15));
    // lashes
    line(ctx, hx - 4.6 * s, hy - 6.4 * s, hx - 7 * s, hy - 8.4 * s, INK, 1.8 * s);
    blush(ctx, hx - 6.4 * s, hy + 3.4 * s, s * 0.95);
  },
  elephant(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    line(ctx, x - 20 * s, y - 30 * s, x - 20 * s, y - 2 * s, shade(c, 0.92), 12 * s);
    line(ctx, x + 18 * s, y - 30 * s, x + 18 * s, y - 2 * s, c, 12 * s);
    ell(ctx, x - 20 * s, y - 2.4 * s, 8.4 * s, 3.6 * s, shade(c, 0.84));
    ell(ctx, x + 18 * s, y - 2.4 * s, 8.4 * s, 3.6 * s, shade(c, 0.84));
    for (const dx of [-24, -19, 14, 19]) circ(ctx, x + dx * s, y - 3.4 * s, 1.9 * s, '#fdf6e3');
    // tail
    const sw = Math.sin(t * 3 + ph) * 3.4 * s;
    curve(ctx, x - 33 * s, y - 52 * s, x - 40 * s + sw * 0.5, y - 40 * s, x - 38 * s + sw, y - 29 * s, shade(c, 0.86), 3.8 * s);
    circ(ctx, x - 38 * s + sw, y - 27 * s, 3.4 * s, shade(c, 0.72));
    ell(ctx, x, y - 45 * s, 34.5 * s, 24.5 * s, c, 0, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y - 45 * s, 34.5 * s, 24.5 * s, 0, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 15 * s, y - 32 * s, 24 * s, 16 * s, cel(c));
    ell(ctx, x - 12 * s, y - 56 * s, 17 * s, 9 * s, hi(c), -0.3);
    ctx.restore();
    // saddle blanket with tassels
    rr(ctx, x - 15 * s, y - 73 * s, 30 * s, 13 * s, 4.5 * s, c2 || '#c0392b', 2.1 * s);
    rect(ctx, x + 4 * s, y - 73 * s, 11 * s, 13 * s, cel(c2 || '#c0392b'));
    for (let dx = -12; dx <= 12; dx += 6) {
      tri(ctx, x + (dx - 2.4) * s, y - 60.5 * s, x + (dx + 2.4) * s, y - 60.5 * s, x + dx * s, y - 55.5 * s, '#f6c453');
    }
    circ(ctx, x, y - 66.5 * s, 3.6 * s, '#f6c453', 1.5 * s);
    // head + flapping ear + swaying trunk
    const hx = x + 34 * s, hy = y - 55 * s + Math.sin(t * 1.8 + ph) * 1.1 * s;
    const flap = Math.sin(t * 2.2 + ph) * 0.1;
    ell(ctx, hx - 9 * s, hy + 1 * s, 12 * s, 16 * s, shade(c, 0.86), 0.22 + flap, 2.2 * s);
    ell(ctx, hx - 9 * s, hy + 2 * s, 7.4 * s, 11 * s, mix(c, '#f2a7b8', 0.45), 0.22 + flap);
    circ(ctx, hx, hy, 17.5 * s, c, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(hx, hy, 17.5 * s, 0, Math.PI * 2); ctx.clip();
    ell(ctx, hx + 10 * s, hy + 9 * s, 12 * s, 12 * s, cel(c));
    ell(ctx, hx - 7 * s, hy - 10 * s, 8 * s, 5 * s, hi(c), -0.5);
    ctx.restore();
    const trunkSway = Math.sin(t * 1.9 + ph) * 3 * s;
    ctx.beginPath();
    ctx.moveTo(hx + 13 * s, hy + 2 * s);
    ctx.quadraticCurveTo(hx + 24 * s + trunkSway * 0.5, hy + 16 * s, hx + 17 * s + trunkSway, hy + 30 * s);
    ctx.strokeStyle = c; ctx.lineWidth = 9 * s; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx + 15.5 * s, hy + 4 * s);
    ctx.quadraticCurveTo(hx + 25 * s + trunkSway * 0.5, hy + 16 * s, hx + 19 * s + trunkSway, hy + 28 * s);
    ctx.strokeStyle = cel(c); ctx.lineWidth = 3.6 * s; ctx.stroke();
    circ(ctx, hx + 17 * s + trunkSway, hy + 30.5 * s, 4.2 * s, shade(c, 0.94), 1.8 * s);
    poly(ctx, [[hx + 11 * s, hy + 10 * s], [hx + 24 * s, hy + 19 * s], [hx + 10 * s, hy + 17 * s]], '#fdf6e3', 1.8 * s);
    eye(ctx, hx + 4 * s, hy - 4 * s, s * 1.0, '#33283e', blinkAt(t, ph + 0.45));
    blush(ctx, hx - 3 * s, hy + 4.6 * s, s);
  },
  monkey(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const face = c2 || '#e8c39a';
    // curling tail
    const curl = Math.sin(t * 2.6 + ph) * 0.22;
    ctx.save();
    ctx.translate(x - 13 * s, y - 24 * s); ctx.rotate(curl);
    ctx.beginPath(); ctx.arc(-8 * s, -7 * s, 12.5 * s, Math.PI * 0.55, Math.PI * 2.05);
    ctx.strokeStyle = c; ctx.lineWidth = 5 * s; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
    ell(ctx, x, y - 20 * s, 14.5 * s, 17.5 * s, c, 0, 2.2 * s);
    ell(ctx, x, y - 16.5 * s, 9.5 * s, 11.5 * s, face, 0, 1.8 * s);
    ell(ctx, x + 3.5 * s, y - 11 * s, 6 * s, 7.5 * s, shade(face, 0.92));
    // legs
    ell(ctx, x - 10 * s, y - 2.6 * s, 6.4 * s, 3.4 * s, shade(c, 0.9), 0.3, 1.7 * s);
    ell(ctx, x + 10 * s, y - 2.6 * s, 6.4 * s, 3.4 * s, shade(c, 0.9), -0.3, 1.7 * s);
    // arms: one up holding a banana
    line(ctx, x - 12 * s, y - 28 * s, x - 22 * s, y - 14 * s, c, 6 * s);
    circ(ctx, x - 22.5 * s, y - 13 * s, 4 * s, face, 1.6 * s);
    const wa = Math.sin(t * 3.8 + ph) * 2.6 * s;
    line(ctx, x + 12 * s, y - 28 * s, x + 20 * s, y - 38 * s + wa * 0.4, c, 6 * s);
    circ(ctx, x + 20.5 * s, y - 39 * s + wa * 0.4, 4 * s, face, 1.6 * s);
    ctx.save();
    ctx.translate(x + 23 * s, y - 44 * s + wa * 0.4); ctx.rotate(0.5 + Math.sin(t * 3.8 + ph) * 0.12);
    ctx.beginPath(); ctx.arc(0, 0, 8.5 * s, Math.PI * 0.15, Math.PI * 0.95);
    ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 5.4 * s; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 8.5 * s, Math.PI * 0.3, Math.PI * 0.8);
    ctx.strokeStyle = '#e0a83a'; ctx.lineWidth = 2 * s; ctx.stroke();
    ctx.restore();
    // head
    const hy = y - 47 * s + Math.sin(t * 2.4 + ph) * 0.9 * s;
    circ(ctx, x - 13.5 * s, hy, 6.4 * s, c, 2 * s);
    circ(ctx, x + 13.5 * s, hy, 6.4 * s, c, 2 * s);
    circ(ctx, x - 13.5 * s, hy, 3.4 * s, '#f2a7b8');
    circ(ctx, x + 13.5 * s, hy, 3.4 * s, '#f2a7b8');
    circ(ctx, x, hy, 13.5 * s, c, 2.3 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, hy, 13.5 * s, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 8 * s, hy + 7 * s, 9 * s, 9 * s, cel(c));
    ctx.restore();
    // hair tuft
    for (const dx of [-4.5, 0, 4.5]) {
      poly(ctx, [[x + (dx - 2.6) * s, hy - 11.5 * s], [x + (dx + 2.6) * s, hy - 11.5 * s], [x + dx * s, hy - 17.5 * s]], shade(c, 0.86), 1.6 * s);
    }
    ell(ctx, x, hy + 3.4 * s, 10 * s, 8.6 * s, face, 0, 1.8 * s);
    const bl = blinkAt(t, ph + 0.6);
    eye(ctx, x - 4.4 * s, hy - 2.4 * s, s * 1.0, '#4a2f22', bl);
    eye(ctx, x + 4.4 * s, hy - 2.4 * s, s * 1.0, '#4a2f22', bl);
    ell(ctx, x, hy + 5.6 * s, 5.2 * s, 3.6 * s, shade(face, 0.94));
    circ(ctx, x - 1.8 * s, hy + 4.4 * s, 0.95 * s, shade(face, 0.72));
    circ(ctx, x + 1.8 * s, hy + 4.4 * s, 0.95 * s, shade(face, 0.72));
    ctx.beginPath(); ctx.arc(x, hy + 6.6 * s, 3.8 * s, Math.PI * 0.15, Math.PI * 0.85);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8 * s; ctx.lineCap = 'round'; ctx.stroke();
    blush(ctx, x - 8.6 * s, hy + 3.6 * s, s * 0.95);
    blush(ctx, x + 8.6 * s, hy + 3.6 * s, s * 0.95);
  },
  penguin(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const sway = Math.sin(t * 2.6 + ph) * 0.05;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(sway); ctx.translate(-x, -y);
    ell(ctx, x - 7.5 * s, y - 2 * s, 7.4 * s, 3.2 * s, '#e67e22', 0, 1.7 * s);
    ell(ctx, x + 7.5 * s, y - 2 * s, 7.4 * s, 3.2 * s, '#d96f1a', 0, 1.7 * s);
    ell(ctx, x, y - 27 * s, 17.5 * s, 26.5 * s, c, 0, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y - 27 * s, 17.5 * s, 26.5 * s, 0, 0, Math.PI * 2); ctx.clip();
    ell(ctx, x + 10 * s, y - 16 * s, 12 * s, 19 * s, cel(c));
    ell(ctx, x - 9 * s, y - 42 * s, 8 * s, 10 * s, shade(c, 1.14), -0.4);
    ctx.restore();
    ell(ctx, x, y - 20.5 * s, 11.8 * s, 19.5 * s, '#ffffff', 0, 1.9 * s);
    ell(ctx, x + 4.5 * s, y - 12 * s, 7.4 * s, 11 * s, '#dcebf7');
    // flippers, one waving
    const wa = Math.sin(t * 4.4 + ph) * 0.3;
    ell(ctx, x - 17.5 * s, y - 29 * s, 5.4 * s, 14.5 * s, shade(c, 0.92), 0.38, 2 * s);
    ctx.save();
    ctx.translate(x + 15 * s, y - 40 * s); ctx.rotate(-0.9 + wa);
    ell(ctx, 3 * s, 8 * s, 5.2 * s, 13.5 * s, shade(c, 0.88), 0, 2 * s);
    ctx.restore();
    const bl = blinkAt(t, ph + 0.1);
    eye(ctx, x - 5.6 * s, y - 45 * s, s * 1.05, '#2c4a6e', bl);
    eye(ctx, x + 5.6 * s, y - 45 * s, s * 1.05, '#2c4a6e', bl);
    poly(ctx, [[x - 4.4 * s, y - 41 * s], [x + 4.4 * s, y - 41 * s], [x, y - 35.6 * s]], '#e67e22', 1.8 * s);
    poly(ctx, [[x, y - 41 * s], [x + 4.4 * s, y - 41 * s], [x, y - 35.6 * s]], '#c95f16');
    blush(ctx, x - 10.6 * s, y - 39.6 * s, s * 1.05);
    blush(ctx, x + 10.6 * s, y - 39.6 * s, s * 1.05);
    // scarf with flutter tail
    rr(ctx, x - 11.5 * s, y - 37 * s, 23 * s, 6.8 * s, 3.4 * s, c2 || '#c0392b', 2 * s);
    rect(ctx, x + 3 * s, y - 37 * s, 8.5 * s, 6.8 * s, cel(c2 || '#c0392b'));
    const fl = Math.sin(t * 3.2 + ph) * 2.4 * s;
    poly(ctx, [[x + 6 * s, y - 31 * s], [x + 13 * s, y - 31 * s], [x + 14 * s + fl, y - 16 * s], [x + 7 * s + fl, y - 16 * s]],
      c2 || '#c0392b', 1.9 * s);
    line(ctx, x + 7.6 * s + fl, y - 20.5 * s, x + 13.6 * s + fl, y - 20.5 * s, shade(c2 || '#c0392b', 0.75), 2.2 * s);
    ctx.restore();
  },
  kite(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    poly(ctx, [[x, y - 35 * s], [x + 23 * s, y], [x, y + 41 * s], [x - 23 * s, y]], c, 2.3 * s);
    poly(ctx, [[x, y - 35 * s], [x + 23 * s, y], [x, y]], c2 || '#fdf6e3', 1.9 * s);
    poly(ctx, [[x, y], [x - 23 * s, y], [x, y + 41 * s]], shade(c, 0.86), 1.9 * s);
    poly(ctx, [[x, y], [x + 23 * s, y], [x, y + 41 * s]], cel(c));
    line(ctx, x, y - 35 * s, x, y + 41 * s, shade(c, 0.7), 1.8 * s);
    line(ctx, x - 23 * s, y, x + 23 * s, y, shade(c, 0.7), 1.8 * s);
    circ(ctx, x, y - 12 * s, 4.6 * s, '#fdf6e3', 1.7 * s);
    circ(ctx, x - 1.4 * s, y - 13.4 * s, 1.3 * s, 'rgba(255,255,255,0.9)');
    // fluttering tail with bows
    const sway = Math.sin(t * 2.4 + ph) * 5 * s;
    ctx.beginPath();
    ctx.moveTo(x, y + 41 * s);
    ctx.quadraticCurveTo(x + 15 * s + sway, y + 62 * s, x - 3 * s + sway * 1.4, y + 86 * s);
    ctx.strokeStyle = 'rgba(80,70,90,0.8)'; ctx.lineWidth = 1.9 * s; ctx.stroke();
    [[9, 54], [4, 70], [-2, 83]].forEach(([dx, dy], i) => {
      const bx = x + dx * s + sway * (0.6 + i * 0.35), byy = y + dy * s;
      const rot = Math.sin(t * 3.4 + ph + i) * 0.35;
      ctx.save(); ctx.translate(bx, byy); ctx.rotate(rot);
      poly(ctx, [[-7 * s, -3.4 * s], [0, 0], [-7 * s, 3.4 * s]], i % 2 ? c : (c2 || '#f6c453'), 1.5 * s);
      poly(ctx, [[7 * s, -3.4 * s], [0, 0], [7 * s, 3.4 * s]], i % 2 ? shade(c, 0.88) : shade(c2 || '#f6c453', 0.9), 1.5 * s);
      circ(ctx, 0, 0, 1.9 * s, '#fdf6e3', 1.2 * s);
      ctx.restore();
    });
  },
  umbrella(ctx, e) {
    const { x, y, s, c, c2 } = e;
    line(ctx, x, y, x, y - 60 * s, '#6b4630', 3.8 * s);
    ctx.beginPath(); ctx.arc(x - 4.4 * s, y - 3 * s, 4.4 * s, 0, Math.PI * 1.1);
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round'; ctx.stroke();
    // scalloped canopy, alternating panels
    const panels = 6;
    for (let i = 0; i < panels; i++) {
      const a0 = Math.PI + (i / panels) * Math.PI;
      const a1 = Math.PI + ((i + 1) / panels) * Math.PI;
      const tone = i % 2 ? (c2 || '#fdf6e3') : c;
      ctx.beginPath();
      ctx.moveTo(x, y - 57 * s);
      ctx.arc(x, y - 57 * s, 39 * s, a0, a1);
      ctx.quadraticCurveTo(
        x + Math.cos((a0 + a1) / 2) * 33 * s, y - 57 * s + Math.sin((a0 + a1) / 2) * 33 * s - 4.5 * s,
        x + Math.cos(a0) * 39 * s, y - 57 * s + Math.sin(a0) * 39 * s);
      ctx.closePath(); fillStroke(ctx, tone, 2 * s);
      if (i >= 4) {
        ctx.save(); ctx.clip();
        rect(ctx, x + 16 * s, y - 98 * s, 24 * s, 44 * s, 'rgba(55,50,94,0.22)');
        ctx.restore();
      }
    }
    ell(ctx, x - 17 * s, y - 82 * s, 10 * s, 5 * s, 'rgba(255,255,255,0.5)', -0.55);
    line(ctx, x, y - 95 * s, x, y - 104 * s, '#6b4630', 3.2 * s);
    circ(ctx, x, y - 105.5 * s, 2.8 * s, '#f6c453', 1.4 * s);
  },
  bench(ctx, e) {
    const { x, y, s, c } = e;
    // cast-iron sides
    for (const side of [-1, 1]) {
      const lx = x + side * 29 * s;
      line(ctx, lx, y - 40 * s, lx, y - 2 * s, '#3a3f52', 5 * s);
      line(ctx, lx, y - 19 * s, lx + side * 7 * s, y - 19 * s, '#3a3f52', 4.4 * s);
      ctx.beginPath(); ctx.arc(lx + side * 6 * s, y - 24 * s, 5 * s, 0, Math.PI * 2);
      ctx.strokeStyle = '#3a3f52'; ctx.lineWidth = 3.4 * s; ctx.stroke();
      ell(ctx, lx, y - 1.6 * s, 6 * s, 2.6 * s, '#3a3f52');
    }
    // slats with grain + cel shadow
    for (const [yy, h] of [[-40, 6.4], [-30, 6.4], [-19.5, 7.5]]) {
      rr(ctx, x - 35 * s, y + yy * s, 70 * s, h * s, 3 * s, c, 2 * s);
      rect(ctx, x + 12 * s, y + yy * s, 23 * s, h * s, cel(c));
      line(ctx, x - 30 * s, y + (yy + h * 0.38) * s, x + 30 * s, y + (yy + h * 0.38) * s, shade(c, 0.86), 1.5 * s);
    }
  },
  barrel(ctx, e) {
    const { x, y, s, c } = e;
    ctx.beginPath();
    ctx.moveTo(x - 13 * s, y - 38 * s);
    ctx.quadraticCurveTo(x - 18.5 * s, y - 19 * s, x - 13 * s, y);
    ctx.lineTo(x + 13 * s, y);
    ctx.quadraticCurveTo(x + 18.5 * s, y - 19 * s, x + 13 * s, y - 38 * s);
    ctx.closePath(); fillStroke(ctx, c, 2.2 * s);
    ctx.save(); ctx.clip();
    rect(ctx, x + 5 * s, y - 39 * s, 14 * s, 40 * s, cel(c));
    ctx.strokeStyle = shade(c, 0.84); ctx.lineWidth = 1.7 * s;
    for (const dx of [-8, -2.5, 3]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * s, y - 38 * s);
      ctx.quadraticCurveTo(x + (dx - 2.6) * s, y - 19 * s, x + dx * s, y);
      ctx.stroke();
    }
    rect(ctx, x - 19 * s, y - 31 * s, 38 * s, 4.8 * s, '#4a5064');
    rect(ctx, x - 19 * s, y - 12.5 * s, 38 * s, 4.8 * s, '#4a5064');
    rect(ctx, x - 19 * s, y - 31 * s, 38 * s, 1.8 * s, '#7d84a0');
    rect(ctx, x - 19 * s, y - 12.5 * s, 38 * s, 1.8 * s, '#7d84a0');
    ctx.restore();
    ell(ctx, x, y - 38 * s, 13.5 * s, 4.6 * s, hi(c), 0, 2 * s);
    ell(ctx, x, y - 38 * s, 8.5 * s, 2.8 * s, shade(c, 0.92));
  },
  crate(ctx, e) {
    const { x, y, s, c } = e;
    rr(ctx, x - 19.5 * s, y - 35 * s, 39 * s, 35 * s, 2.5 * s, c, 2.3 * s);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x - 19.5 * s, y - 35 * s, 39 * s, 35 * s, 2.5 * s); ctx.clip();
    rect(ctx, x + 7 * s, y - 35 * s, 13 * s, 35 * s, cel(c));
    ctx.strokeStyle = shade(c, 0.84); ctx.lineWidth = 1.6 * s;
    for (const yy of [-26, -17, -8]) line(ctx, x - 19.5 * s, y + yy * s, x + 19.5 * s, y + yy * s, shade(c, 0.84), 1.6 * s);
    ctx.restore();
    ctx.strokeStyle = shade(c, 0.7); ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
    ctx.strokeRect(x - 16.5 * s, y - 32 * s, 33 * s, 29 * s);
    line(ctx, x - 16.5 * s, y - 32 * s, x + 16.5 * s, y - 3 * s, shade(c, 0.76), 3.2 * s);
    line(ctx, x + 16.5 * s, y - 32 * s, x - 16.5 * s, y - 3 * s, shade(c, 0.76), 3.2 * s);
    for (const [dx, dy] of [[-16.5, -32], [16.5, -32], [-16.5, -3], [16.5, -3]]) {
      circ(ctx, x + dx * s, y + dy * s, 1.7 * s, shade(c, 0.58));
    }
  },
  snowball(ctx, e) {
    const { x, y, s, t, ph } = e;
    for (const [dx, dy, r, tone] of [[-16, -13, 14.5, '#ffffff'], [14, -11, 12.5, '#f2f7fd'], [0, -25, 11.5, '#ffffff']]) {
      circ(ctx, x + dx * s, y + dy * s, r * s, tone, 2.1 * s);
      ctx.save();
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.clip();
      ell(ctx, x + (dx + r * 0.45) * s, y + (dy + r * 0.5) * s, r * 0.8 * s, r * 0.62 * s, '#c9dcf2');
      ell(ctx, x + (dx - r * 0.38) * s, y + (dy - r * 0.44) * s, r * 0.42 * s, r * 0.26 * s, '#ffffff', -0.5);
      ctx.restore();
    }
    // sparkles
    for (const [dx, dy, f] of [[-20, -22, 0], [4, -33, 0.4], [18, -18, 0.75]]) {
      const tw = 0.5 + 0.5 * Math.sin(t * 3.4 + ph * 3 + f * 6.28);
      const r = (2.6 + tw * 2.4) * s;
      ctx.strokeStyle = `rgba(255,255,255,${0.45 + tw * 0.55})`; ctx.lineWidth = 1.7 * s; ctx.lineCap = 'round';
      line(ctx, x + dx * s - r, y + dy * s, x + dx * s + r, y + dy * s, ctx.strokeStyle, 1.7 * s);
      line(ctx, x + dx * s, y + dy * s - r, x + dx * s, y + dy * s + r, ctx.strokeStyle, 1.7 * s);
    }
  },
  igloo(ctx, e) {
    const { x, y, s, c, t, ph } = e;
    const base = c || '#eef6fb';
    ctx.beginPath(); ctx.arc(x, y, 47 * s, Math.PI, 0); ctx.closePath();
    fillStroke(ctx, base, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 47 * s, Math.PI, 0); ctx.closePath(); ctx.clip();
    ell(ctx, x + 26 * s, y - 12 * s, 30 * s, 34 * s, '#c9dcf2');
    ell(ctx, x - 20 * s, y - 34 * s, 17 * s, 9 * s, '#ffffff', -0.5);
    ctx.strokeStyle = 'rgba(120,160,200,0.6)'; ctx.lineWidth = 2 * s;
    for (const r of [47, 35, 23]) {
      ctx.beginPath(); ctx.arc(x, y, r * s, Math.PI, 0); ctx.stroke();
    }
    for (const dx of [-34, -17, 0, 17, 34]) {
      const top = Math.sqrt(Math.max(0, 47 * 47 - dx * dx));
      line(ctx, x + dx * s, y - top * s, x + dx * s, y, 'rgba(120,160,200,0.45)', 1.9 * s);
    }
    ctx.restore();
    // entrance tunnel with warm light
    glow(ctx, x + 19 * s, y - 8 * s, 20 * s, '#ffd76e', 0.4);
    ctx.beginPath(); ctx.arc(x + 19 * s, y, 15.5 * s, Math.PI, 0); ctx.closePath();
    fillStroke(ctx, '#d7e9f6', 2.2 * s);
    ctx.beginPath(); ctx.arc(x + 19 * s, y, 9.5 * s, Math.PI, 0); ctx.closePath();
    fillStroke(ctx, '#5d7d94', 1.9 * s);
    ell(ctx, x + 19 * s, y - 4 * s, 6 * s, 4.4 * s, '#ffd76e');
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + ph * 3);
    circ(ctx, x - 26 * s, y - 30 * s, (1.4 + tw) * s, `rgba(255,255,255,${0.5 + tw * 0.5})`);
    circ(ctx, x + 8 * s, y - 42 * s, (1.1 + tw * 0.8) * s, `rgba(255,255,255,${0.45 + tw * 0.5})`);
  },
  dome(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    ctx.beginPath(); ctx.arc(x, y, 53 * s, Math.PI, 0); ctx.closePath();
    fillStroke(ctx, c, 2.4 * s);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 53 * s, Math.PI, 0); ctx.closePath(); ctx.clip();
    ell(ctx, x + 28 * s, y - 14 * s, 32 * s, 38 * s, cel(c));
    // glass shine sweep
    poly(ctx, [[x - 40 * s, y], [x - 14 * s, y - 53 * s], [x - 2 * s, y - 53 * s], [x - 26 * s, y]],
      'rgba(255,255,255,0.4)');
    poly(ctx, [[x - 20 * s, y], [x - 4 * s, y - 50 * s], [x + 2 * s, y - 50 * s], [x - 13 * s, y]],
      'rgba(255,255,255,0.28)');
    ctx.strokeStyle = shade(c, 0.78); ctx.lineWidth = 2.3 * s;
    for (const dx of [-37, -18.5, 0, 18.5, 37]) {
      ctx.beginPath(); ctx.ellipse(x, y, Math.abs(dx) * s + 4 * s, 53 * s, 0, Math.PI, 0); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(x, y - 27 * s, 47 * s, 10.5 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // airlock door + portholes
    rr(ctx, x - 12.5 * s, y - 35 * s, 25 * s, 35 * s, 11 * s, c2 || '#3a4a5a', 2.3 * s);
    rr(ctx, x - 7.5 * s, y - 30 * s, 15 * s, 13 * s, 5 * s, '#ffe9a8', 1.9 * s);
    circ(ctx, x + 6.4 * s, y - 15 * s, 2.4 * s, '#f6c453', 1.4 * s);
    for (const dx of [-31, 31]) {
      glow(ctx, x + dx * s, y - 26 * s, 13 * s, '#ffd76e', 0.45);
      circ(ctx, x + dx * s, y - 26 * s, 6.4 * s, '#ffe9a8', 2.1 * s);
      circ(ctx, x + (dx - 2) * s, y - 28.4 * s, 1.8 * s, 'rgba(255,255,255,0.9)');
    }
    line(ctx, x, y - 53 * s, x, y - 67 * s, shade(c, 0.7), 3.2 * s);
    glow(ctx, x, y - 70.5 * s, 11 * s, '#e4574d', 0.3 + 0.3 * (0.5 + 0.5 * Math.sin(t * 4.2 + ph)));
    circ(ctx, x, y - 70.5 * s, 3.9 * s, '#e4574d', 1.8 * s);
    // base skirt
    rr(ctx, x - 55 * s, y - 5 * s, 110 * s, 6 * s, 3 * s, shade(c, 0.72), 1.9 * s);
  },
  dish(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    poly(ctx, [[x - 9 * s, y], [x - 3 * s, y - 30 * s], [x + 3 * s, y - 30 * s], [x + 9 * s, y]], shade(c, 0.76), 2 * s);
    ell(ctx, x, y - 1.8 * s, 13 * s, 3.6 * s, shade(c, 0.66), 0, 1.8 * s);
    // parabolic dish, tilted skyward
    ctx.save();
    ctx.translate(x, y - 44 * s); ctx.rotate(-0.42);
    ctx.beginPath(); ctx.ellipse(0, 0, 31 * s, 13.5 * s, 0, 0, Math.PI * 2);
    fillStroke(ctx, c, 2.3 * s);
    ctx.save(); ctx.clip();
    ell(ctx, 12 * s, 5 * s, 22 * s, 10 * s, cel(c));
    ell(ctx, -12 * s, -5 * s, 14 * s, 6 * s, hi(c), -0.3);
    ctx.strokeStyle = shade(c, 0.82); ctx.lineWidth = 1.8 * s;
    ctx.beginPath(); ctx.ellipse(0, 0, 21 * s, 8.6 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 11 * s, 4.4 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    circ(ctx, 0, 0, 3.4 * s, shade(c, 0.72), 1.6 * s);
    ctx.restore();
    line(ctx, x, y - 44 * s, x + 21 * s, y - 67 * s, shade(c, 0.8), 3.2 * s);
    glow(ctx, x + 23 * s, y - 69 * s, 12 * s, c2 || '#e4574d', 0.4 + 0.25 * Math.sin(t * 3.4 + ph));
    circ(ctx, x + 23 * s, y - 69 * s, 4.6 * s, c2 || '#e4574d', 1.8 * s);
    // expanding signal arcs
    for (let i = 0; i < 3; i++) {
      const f = ((t * 0.4 + ph * 0.23 + i / 3) % 1 + 1) % 1;
      ctx.beginPath();
      ctx.arc(x + 23 * s, y - 69 * s, (7 + f * 17) * s, -1.25, 0.35);
      ctx.strokeStyle = `rgba(255,150,140,${0.75 * (1 - f)})`;
      ctx.lineWidth = 2.5 * s; ctx.lineCap = 'round'; ctx.stroke();
    }
  },
  flag(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    ell(ctx, x, y - 1.8 * s, 9 * s, 3.2 * s, '#8a8f98', 0, 1.7 * s);
    line(ctx, x, y - 2 * s, x, y - 76 * s, '#9aa0ac', 3.8 * s);
    line(ctx, x - 1.2 * s, y - 4 * s, x - 1.2 * s, y - 74 * s, '#c6ccd6', 1.5 * s);
    circ(ctx, x, y - 78.5 * s, 3.6 * s, '#d9a441', 1.6 * s);
    // waving flag: two-segment wave
    const w1 = Math.sin(t * 5.4 + ph * 2) * 3.2 * s;
    const w2 = Math.sin(t * 5.4 + ph * 2 + 1.1) * 4.6 * s;
    ctx.beginPath();
    ctx.moveTo(x, y - 75 * s);
    ctx.quadraticCurveTo(x + 20 * s, y - 73 * s + w1, x + 40 * s, y - 67 * s + w2);
    ctx.quadraticCurveTo(x + 20 * s, y - 61 * s + w1, x, y - 56 * s);
    ctx.closePath(); fillStroke(ctx, c, 2.1 * s);
    ctx.save(); ctx.clip();
    rect(ctx, x + 24 * s, y - 80 * s, 18 * s, 28 * s, cel(c));
    ctx.restore();
    circ(ctx, x + 14 * s, y - 65.5 * s + w1 * 0.55, 5 * s, c2 || '#fdf6e3', 1.7 * s);
    circ(ctx, x + 12.6 * s, y - 67 * s + w1 * 0.55, 1.5 * s, 'rgba(255,255,255,0.9)');
  },
  ferris(ctx, e) {
    const { x, y, s, c, c2, t, ph } = e;
    const cy = y - 80 * s;
    line(ctx, x, cy, x - 36 * s, y, shade(c, 0.74), 5.4 * s);
    line(ctx, x, cy, x + 36 * s, y, shade(c, 0.68), 5.4 * s);
    line(ctx, x - 24 * s, y - 26 * s, x + 24 * s, y - 26 * s, shade(c, 0.8), 3.4 * s);
    ell(ctx, x - 36 * s, y - 1.8 * s, 8 * s, 3 * s, shade(c, 0.66));
    ell(ctx, x + 36 * s, y - 1.8 * s, 8 * s, 3 * s, shade(c, 0.66));
    const rot = t * 0.16 + ph;
    ctx.beginPath(); ctx.arc(x, cy, 63 * s, 0, Math.PI * 2);
    ctx.strokeStyle = c; ctx.lineWidth = 4.6 * s; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, cy, 45 * s, 0, Math.PI * 2);
    ctx.strokeStyle = shade(c, 1.14); ctx.lineWidth = 2.5 * s; ctx.stroke();
    const cabCols = [c2 || '#e4574d', '#f2a03d', '#57a75e', '#4a90c9', '#9b6bc9', '#e88ca0', '#3fb8af', '#f6c453'];
    for (let i = 0; i < 8; i++) {
      const a = rot + (i / 8) * Math.PI * 2;
      const px = x + Math.cos(a) * 63 * s, py = cy + Math.sin(a) * 63 * s;
      line(ctx, x, cy, px, py, shade(c, 0.86), 2.3 * s);
      // rim light bulbs
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7 + ph);
      circ(ctx, x + Math.cos(a + 0.39) * 63 * s, cy + Math.sin(a + 0.39) * 63 * s, 2.6 * s,
        tw > 0.5 ? '#ffd76e' : '#ff9d76');
      // cabin hangs upright from its pivot
      const sway = Math.sin(t * 1.8 + i * 0.9 + ph) * 0.05;
      ctx.save();
      ctx.translate(px, py); ctx.rotate(sway);
      line(ctx, 0, 0, 0, 5 * s, shade(c, 0.7), 2.6 * s);
      poly(ctx, [[-11 * s, 9 * s], [11 * s, 9 * s], [0, 1.5 * s]], shade(cabCols[i], 0.82), 1.8 * s);
      rr(ctx, -9.5 * s, 9 * s, 19 * s, 15 * s, 4.5 * s, cabCols[i], 2 * s);
      rect(ctx, 2.5 * s, 9 * s, 7 * s, 15 * s, cel(cabCols[i]));
      rr(ctx, -5.5 * s, 12 * s, 11 * s, 7.5 * s, 2.5 * s, '#ffe9a8', 1.6 * s);
      ctx.restore();
    }
    glow(ctx, x, cy, 17 * s, '#ffd76e', 0.5);
    circ(ctx, x, cy, 7.5 * s, '#d9a441', 2.1 * s);
    circ(ctx, x - 2.4 * s, cy - 2.6 * s, 2 * s, 'rgba(255,255,255,0.9)');
  },
};

// Marker centre + hit radius per kind (relative to anchor, times scale).
const ANCHOR = {
  sun: [0, 0, 40], moon: [0, 0, 30], cloud: [0, -6, 40], bird: [0, -4, 20],
  star: [0, 0, 16], mountain: [0, -52, 70], pine: [0, -44, 34], tree: [0, -52, 40],
  bush: [0, -14, 28], flower: [0, -16, 16], house: [0, -42, 48], shop: [0, -44, 52],
  lighthouse: [0, -76, 40], sailboat: [0, -38, 44], boat: [0, -22, 44],
  person: [0, -34, 30], cat: [0, -16, 26], dog: [0, -20, 30], lamp: [0, -44, 26],
  sign: [0, -46, 36], stall: [0, -46, 52], lantern: [0, 0, 26], balloon: [0, -40, 40],
  snowman: [0, -42, 36], tent: [0, -26, 46], rocket: [0, -52, 44], planet: [0, 0, 40],
  robot: [0, -42, 34], alien: [0, -36, 30], fish: [0, 0, 28], wave: [0, -6, 30],
  fence: [0, -20, 48], giraffe: [6, -58, 52], elephant: [0, -44, 48],
  monkey: [0, -34, 30], penguin: [0, -28, 30], kite: [0, 6, 40],
  umbrella: [0, -56, 44], bench: [0, -22, 40], barrel: [0, -19, 22],
  crate: [0, -17, 26], snowball: [0, -16, 30], igloo: [0, -24, 50],
  dome: [0, -28, 56], dish: [6, -44, 40], flag: [12, -58, 34], ferris: [0, -78, 72],
};

export function elementCenter(e) {
  const a = ANCHOR[e.kind] || [0, -20, 30];
  return { x: e.x + a[0] * e.s * (e.flip ? -1 : 1), y: e.y + a[1] * e.s, r: Math.max(24, a[2] * e.s) };
}

// Kinds that float — no ground shadow.
const FLOATING = new Set(['sun', 'moon', 'cloud', 'bird', 'star', 'lantern',
  'balloon', 'kite', 'planet', 'fish', 'wave', 'mountain', 'ferris']);

// Deterministic per-element phase. Uses kind + anchor y only: mutations
// shift x, scale s, swap colours or flip — never y — so the original and
// the suspect copy animate identically.
function phaseOf(e) {
  let h = Math.round(e.y) * 31;
  for (let i = 0; i < e.kind.length; i++) h = (h * 33 + e.kind.charCodeAt(i)) % 100003;
  return (h % 628) / 100;
}

/**
 * Draw one element at animation time `t` (seconds, shared by both panels).
 * Idle motion is applied as a transform around the anchor; painters also
 * receive t/ph for internal motion (flapping, wagging, flickering).
 */
export function drawElement(ctx, e, t = 0) {
  const painter = painters[e.kind];
  if (!painter) return;
  const ph = phaseOf(e);
  const s = e.s;
  ctx.save();
  if (e.flip) {
    ctx.translate(e.x * 2, 0);
    ctx.scale(-1, 1);
  }
  if (e.alpha !== undefined) ctx.globalAlpha = e.alpha;
  // soft contact shadow grounds standing objects
  if (!FLOATING.has(e.kind)) {
    const a = ANCHOR[e.kind] || [0, -20, 30];
    ctx.save();
    ctx.globalAlpha *= 0.2;
    ell(ctx, e.x + a[0] * s * 0.4, e.y + 3 * s, a[2] * s * 0.58, 5.2 * s, '#2e2a4e');
    ctx.restore();
  }
  // idle motion around the anchor
  const rotAround = (px, py, ang) => {
    ctx.translate(px, py); ctx.rotate(ang); ctx.translate(-px, -py);
  };
  switch (e.kind) {
    case 'cloud':
      ctx.translate(Math.sin(t * 0.14 + ph) * 15 * s, Math.sin(t * 0.32 + ph) * 2.6 * s);
      break;
    case 'bird':
      ctx.translate(Math.sin(t * 0.55 + ph) * 7 * s, Math.sin(t * 2.3 + ph * 2) * 3.2 * s);
      break;
    case 'lantern':
      rotAround(e.x, e.y - 36 * s, Math.sin(t * 1.7 + ph * 2) * 0.1);
      break;
    case 'kite':
      ctx.translate(Math.sin(t * 0.9 + ph) * 6 * s, Math.sin(t * 1.4 + ph) * 4 * s);
      rotAround(e.x, e.y, Math.sin(t * 1.2 + ph) * 0.09);
      break;
    case 'balloon':
      ctx.translate(Math.sin(t * 0.4 + ph) * 5 * s, Math.sin(t * 0.8 + ph) * 4.5 * s);
      rotAround(e.x, e.y - 20 * s, Math.sin(t * 0.6 + ph) * 0.03);
      break;
    case 'planet':
      ctx.translate(0, Math.sin(t * 0.5 + ph) * 3 * s);
      break;
    case 'fish':
      ctx.translate(Math.sin(t * 0.85 + ph) * 9 * s, Math.sin(t * 1.7 + ph) * 2.6 * s);
      break;
    case 'wave':
      ctx.translate(Math.sin(t * 1.05 + ph * 2) * 5 * s, 0);
      break;
    case 'sailboat':
    case 'boat':
      ctx.translate(0, Math.sin(t * 1.45 + ph * 2) * 2.3 * s);
      rotAround(e.x, e.y - 10 * s, Math.sin(t * 1.15 + ph * 2) * 0.021);
      break;
    case 'umbrella':
      rotAround(e.x, e.y, Math.sin(t * 1.3 + ph) * 0.025);
      break;
    case 'tree':
    case 'pine':
    case 'bush':
      rotAround(e.x, e.y, Math.sin(t * 1.05 + ph) * 0.011);
      break;
    case 'flower':
      rotAround(e.x, e.y, Math.sin(t * 1.8 + ph * 2) * 0.03);
      break;
    case 'person':
    case 'cat':
    case 'dog':
    case 'monkey':
    case 'giraffe':
    case 'elephant':
    case 'snowman':
      // breathing: a whisper of vertical scale around the feet
      ctx.translate(e.x, e.y);
      ctx.scale(1, 1 + 0.011 * Math.sin(t * 2.1 + ph));
      ctx.translate(-e.x, -e.y);
      break;
    default:
      break;
  }
  painter(ctx, { ...e, t, ph });
  ctx.restore();
}

export const ELEMENT_KINDS = Object.keys(painters);
