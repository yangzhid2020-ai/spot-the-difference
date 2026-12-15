// Rendering: a detective's desk. The two evidence photographs are taped to a
// kraft case folder, joined by red string and pins; the header carries the
// case name, a big "how many remain" counter and the case clock; the footer
// holds the hint / magnifier / pause controls and the found-progress pips.

import {
  W, H, PANEL, INK, PAPER, PAPER_DARK, DESK, RED, RED_BRIGHT, TEAL, GOLD, CREAM,
  FONT_TITLE, FONT_UI, FONT_HAND,
} from './config.js';
import { drawElement } from './elements.js';
import { remaining } from './state.js';
import { makeRng, hashSeed } from './random.js';
import { isMuted } from './audio.js';

export function footerButtons(g) {
  const y = 612;
  return [
    { id: 'hint', x: 26, y, w: 168, h: 44, label: `HINT  (${g.hintsLeft})`, sub: 'H key · -75 pts', disabled: g.hintsLeft <= 0 },
    { id: 'magnifier', x: 208, y, w: 196, h: 44, label: g.magnifier ? 'MAGNIFIER: ON' : 'MAGNIFIER', sub: 'hover to zoom · M', active: g.magnifier },
    { id: 'pause', x: 418, y, w: 128, h: 44, label: 'PAUSE', sub: 'P key' },
    { id: 'map', x: 560, y, w: 150, h: 44, label: 'CASE FILES', sub: 'all 6 cases' },
    { id: 'mute', x: 1126, y, w: 128, h: 44, label: isMuted() ? 'SOUND: OFF' : 'SOUND: ON', sub: 'S key' },
  ];
}

function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawDesk(ctx, g) {
  // wooden desk
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#5a4230');
  grad.addColorStop(1, DESK);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const rng = makeRng(7);
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = 40 + i * 104 + rng.range(-8, 8);
    ctx.beginPath(); ctx.moveTo(0, y);
    ctx.bezierCurveTo(W * 0.3, y + rng.range(-6, 6), W * 0.7, y + rng.range(-6, 6), W, y);
    ctx.stroke();
  }
  // kraft case folder
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  rr(ctx, 14, 12, W - 28, H - 24, 14, PAPER);
  ctx.restore();
  rr(ctx, 14, 12, W - 28, H - 24, 14, null);
  ctx.strokeStyle = PAPER_DARK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(14, 12, W - 28, H - 24, 14); ctx.stroke();
  // folder tab
  rr(ctx, 44, 12, 300, 30, 8, PAPER_DARK);
  text(ctx, 'DOUBLE TAKE · BUREAU OF VISUAL EVIDENCE', 58, 28, `bold 14px ${FONT_UI}`, INK);
  // coffee ring stain, because every case file has one
  ctx.beginPath(); ctx.arc(640, 692, 26, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(122,79,48,0.28)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(640, 692, 20, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(122,79,48,0.2)'; ctx.lineWidth = 3; ctx.stroke();
}

// Shared animation clock: frozen screenshot scenes pin it so frames are
// deterministic; live play uses g.time. Both panels (and the magnifier)
// read the same t, so the two photographs move in perfect sync.
export const animTime = (g) => (g.frozen ? 37.3 : g.time);

function mixHex(a, b, f) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const m = pa.map((v, i) => Math.round(v + (pb[i] - v) * f));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

// Anime background painting: three-stop sky, two hazy far ridges with a
// silhouette skyline, then a textured ground plane per case. `t` drives
// water sparkle, light pools and deck strips on the shared clock.
export function drawSceneBackdrop(ctx, level, t = 0) {
  const rng = makeRng(hashSeed(`${level.id}-bg`));
  const gy = level.groundY;
  const sky = ctx.createLinearGradient(0, 0, 0, gy + 30);
  sky.addColorStop(0, level.sky[0]);
  sky.addColorStop(0.62, level.sky[2] || level.sky[1]);
  sky.addColorStop(1, level.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL.w, PANEL.h);
  // high cirrus streaks (daytime cases)
  if (level.groundKind === 'water' || level.groundKind === 'meadow' || level.groundKind === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 5; i++) {
      const cx = rng.range(40, PANEL.w - 40), cy = rng.range(24, 120);
      ctx.beginPath();
      ctx.ellipse(cx + Math.sin(t * 0.1 + i * 2.1) * 8, cy, rng.range(46, 86), rng.range(4, 7), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (level.groundKind === 'deck') {
    // nebula washes behind the station
    for (const [nx, ny, nr, col] of [[150, 90, 150, 'rgba(120,80,200,0.20)'], [470, 60, 130, 'rgba(60,140,220,0.16)'], [330, 190, 170, 'rgba(220,90,160,0.10)']]) {
      const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
    }
    // distant station ring
    ctx.beginPath(); ctx.ellipse(300, 150, 330, 74, -0.1, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = 'rgba(150,165,210,0.4)'; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(300, 150, 330, 74, -0.1, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = 'rgba(210,225,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  // two far ridges: paler + higher behind, deeper in front
  const ridge = (baseY, amp, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, gy + 4);
    ctx.lineTo(0, baseY);
    for (let x = 0; x <= PANEL.w; x += 50) {
      ctx.quadraticCurveTo(x + 25, baseY - amp - rng.range(0, amp * 0.8), x + 50, baseY - rng.range(0, amp * 0.45));
    }
    ctx.lineTo(PANEL.w, gy + 4);
    ctx.closePath(); ctx.fill();
  };
  ridge(gy - 34, 30, mixHex(level.far, level.sky[1], 0.5));
  ridge(gy - 8, 20, level.far);
  // silhouette skyline on the far shore / street / treeline
  const sil = mixHex(level.far, '#2e2a4e', 0.34);
  ctx.fillStyle = sil;
  if (level.groundKind === 'water' || level.groundKind === 'street') {
    let x = -8;
    while (x < PANEL.w) {
      const bw = rng.range(30, 58), bh = rng.range(20, 52);
      ctx.fillRect(x, gy - bh, bw, bh + 4);
      ctx.beginPath();
      ctx.moveTo(x - 3, gy - bh); ctx.lineTo(x + bw / 2, gy - bh - rng.range(9, 17)); ctx.lineTo(x + bw + 3, gy - bh);
      ctx.closePath(); ctx.fill();
      if (level.groundKind === 'street') {
        ctx.fillStyle = 'rgba(255,214,110,0.85)';
        for (let wy = gy - bh + 8; wy < gy - 6; wy += 12) {
          for (let wx = x + 6; wx < x + bw - 6; wx += 12) {
            if (rng.chance(0.55)) ctx.fillRect(wx, wy, 5, 6.5);
          }
        }
        ctx.fillStyle = sil;
      }
      x += bw + rng.range(2, 10);
    }
  } else if (level.groundKind !== 'deck') {
    // tree line
    for (let x = 6; x < PANEL.w; x += rng.range(20, 34)) {
      const r = rng.range(11, 21);
      ctx.beginPath(); ctx.arc(x, gy - r * 0.55, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 2, gy - r * 0.6, 4, r * 0.7);
    }
  }
  // ground plane
  const kind = level.groundKind;
  if (kind === 'water') {
    const wg = ctx.createLinearGradient(0, gy, 0, PANEL.h);
    wg.addColorStop(0, '#57a3b5'); wg.addColorStop(0.35, '#3e8296'); wg.addColorStop(1, '#27586e');
    ctx.fillStyle = wg;
    ctx.fillRect(0, gy, PANEL.w, PANEL.h - gy);
    // sun glitter path
    const gl = ctx.createLinearGradient(430, gy, 560, PANEL.h);
    gl.addColorStop(0, 'rgba(255,214,140,0.4)'); gl.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.moveTo(468, gy); ctx.lineTo(556, gy); ctx.lineTo(600, PANEL.h); ctx.lineTo(420, PANEL.h);
    ctx.closePath(); ctx.fill();
    // animated sparkle dashes
    ctx.lineCap = 'round';
    for (let i = 0; i < 44; i++) {
      const x = rng.range(8, PANEL.w - 44), y = rng.range(gy + 12, PANEL.h - 10);
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.93));
      ctx.strokeStyle = `rgba(255,243,214,${0.55 * tw})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rng.range(13, 32), y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(190,230,240,0.4)'; ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const x = rng.range(10, PANEL.w - 60), y = rng.range(gy + 16, PANEL.h - 12);
      ctx.beginPath(); ctx.arc(x + 14, y, 14, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    // dock planks along the shore
    ctx.fillStyle = '#96683f';
    ctx.fillRect(0, gy + 15, PANEL.w, 13);
    ctx.fillStyle = '#7d5433';
    ctx.fillRect(0, gy + 24, PANEL.w, 4);
    ctx.strokeStyle = 'rgba(58,42,28,0.55)'; ctx.lineWidth = 2;
    for (let x = 24; x < PANEL.w; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, gy + 15); ctx.lineTo(x, gy + 28); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(0, gy + 29, PANEL.w, 2.4);
  } else if (kind === 'meadow') {
    const mg = ctx.createLinearGradient(0, gy, 0, PANEL.h);
    mg.addColorStop(0, mixHex(level.ground, '#ffffff', 0.14));
    mg.addColorStop(1, mixHex(level.ground, '#2e5e34', 0.3));
    ctx.fillStyle = mg;
    ctx.fillRect(0, gy, PANEL.w, PANEL.h - gy);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.beginPath(); ctx.ellipse(150, gy + 52, 190, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(470, gy + 88, 215, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(46,94,52,0.2)';
    ctx.beginPath(); ctx.ellipse(320, gy + 30, 230, 24, 0, 0, Math.PI * 2); ctx.fill();
    // winding stone path
    ctx.strokeStyle = '#e8d5a8'; ctx.lineWidth = 27; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(60, PANEL.h);
    ctx.bezierCurveTo(200, gy + 68, 380, gy + 42, 540, PANEL.h - 6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(170,140,88,0.55)'; ctx.lineWidth = 2.2; ctx.setLineDash([9, 11]);
    ctx.beginPath();
    ctx.moveTo(60, PANEL.h);
    ctx.bezierCurveTo(200, gy + 68, 380, gy + 42, 540, PANEL.h - 6);
    ctx.stroke();
    ctx.setLineDash([]);
    // grass tufts swaying
    ctx.strokeStyle = mixHex(level.ground, '#2e5e34', 0.42); ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const x = rng.range(6, PANEL.w - 6), y = rng.range(gy + 14, PANEL.h - 4);
      const sway = Math.sin(t * 1.9 + i * 1.37) * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 2, y - 6, x - 4.5 + sway, y - 10);
      ctx.moveTo(x + 3, y); ctx.quadraticCurveTo(x + 3.5, y - 7, x + 5 + sway, y - 11.5);
      ctx.stroke();
    }
    // tiny wildflower dots
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = ['#ffffff', '#ffd9e8', '#fff3b0'][i % 3];
      ctx.beginPath();
      ctx.arc(rng.range(6, PANEL.w - 6), rng.range(gy + 16, PANEL.h - 6), 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'street') {
    const sg = ctx.createLinearGradient(0, gy, 0, PANEL.h);
    sg.addColorStop(0, '#584672'); sg.addColorStop(1, '#372b4e');
    ctx.fillStyle = sg;
    ctx.fillRect(0, gy, PANEL.w, PANEL.h - gy);
    // cobblestones in perspective rows
    for (let row = 0; row < 5; row++) {
      const y = gy + 16 + row * 21, h = 9 + row * 2.2;
      for (let x = -10 + (row % 2) * 22; x < PANEL.w; x += 46) {
        ctx.beginPath(); ctx.ellipse(x + 21, y, 20, h * 0.52, 0, 0, Math.PI * 2);
        ctx.fillStyle = row % 2 ? 'rgba(255,233,200,0.07)' : 'rgba(20,14,40,0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(20,14,40,0.3)'; ctx.lineWidth = 1.6; ctx.stroke();
      }
    }
    // warm light pools spilling from the stalls
    for (const px of [110, 250, 400, 520]) {
      const g = ctx.createRadialGradient(px, gy + 66, 4, px, gy + 66, 86);
      g.addColorStop(0, 'rgba(255,190,100,0.30)'); g.addColorStop(1, 'rgba(255,190,100,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(px, gy + 66, 86, 30, 0, 0, Math.PI * 2); ctx.fill();
    }
    // string lights with glowing bulbs
    for (const [y0, sag] of [[92, 36], [172, 32]]) {
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.quadraticCurveTo(PANEL.w / 2, y0 + sag * 2, PANEL.w, y0);
      ctx.strokeStyle = 'rgba(16,12,36,0.85)'; ctx.lineWidth = 2.2; ctx.stroke();
      for (let i = 1; i < 14; i++) {
        const tt = i / 14;
        const x = PANEL.w * tt;
        const y = (1 - tt) * (1 - tt) * y0 + 2 * (1 - tt) * tt * (y0 + sag * 2) + tt * tt * y0;
        const tw = 0.6 + 0.4 * Math.sin(t * 3.1 + i * 2.3 + y0);
        const g = ctx.createRadialGradient(x, y + 6, 0, x, y + 6, 13);
        g.addColorStop(0, `rgba(255,214,110,${0.55 * tw})`); g.addColorStop(1, 'rgba(255,214,110,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y + 6, 13, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x, y + 6, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = ['#ffd76e', '#ff9d76', '#9de6ff'][i % 3]; ctx.fill();
      }
    }
  } else if (kind === 'snow') {
    const ng = ctx.createLinearGradient(0, gy, 0, PANEL.h);
    ng.addColorStop(0, '#f7fbff'); ng.addColorStop(1, '#d9e8f6');
    ctx.fillStyle = ng;
    ctx.fillRect(0, gy, PANEL.w, PANEL.h - gy);
    for (let i = 0; i < 9; i++) {
      const x = rng.range(30, PANEL.w - 30), y = rng.range(gy + 18, PANEL.h - 12);
      ctx.beginPath(); ctx.ellipse(x, y, rng.range(52, 112), rng.range(10, 18), 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(185,212,238,0.5)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x - 8, y - 4, rng.range(34, 70), rng.range(6, 10), 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
    }
    // footprints wandering through camp
    ctx.fillStyle = 'rgba(150,180,214,0.55)';
    for (let i = 0; i < 12; i++) {
      const x = 70 + i * 40, y = gy + 78 + Math.sin(i * 0.9) * 13 + (i % 2) * 7;
      ctx.beginPath(); ctx.ellipse(x, y, 6.5, 3.4, 0.35, 0, Math.PI * 2); ctx.fill();
    }
    // falling snow, wrapping on the shared clock
    for (let i = 0; i < 56; i++) {
      const fx = (rng.range(0, PANEL.w) + Math.sin(t * 0.7 + i * 1.71) * 14 + PANEL.w) % PANEL.w;
      const fy = (rng.range(0, PANEL.h) + t * (13 + (i % 5) * 4)) % PANEL.h;
      ctx.beginPath(); ctx.arc(fx, fy, 1.3 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.55 + (i % 4) * 0.11})`; ctx.fill();
    }
  } else if (kind === 'deck') {
    const dg = ctx.createLinearGradient(0, gy, 0, PANEL.h);
    dg.addColorStop(0, '#aeb4c9'); dg.addColorStop(1, '#646b88');
    ctx.fillStyle = dg;
    ctx.fillRect(0, gy, PANEL.w, PANEL.h - gy);
    ctx.strokeStyle = 'rgba(40,46,70,0.45)'; ctx.lineWidth = 2;
    for (let x = 60; x < PANEL.w; x += 86) {
      ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x - 18, PANEL.h); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, gy + 36); ctx.lineTo(PANEL.w, gy + 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, gy + 68); ctx.lineTo(PANEL.w, gy + 68); ctx.stroke();
    // rivets + pulsing guide lights
    for (let i = 0; i < 9; i++) {
      const x = 36 + i * 66;
      const tw = 0.5 + 0.5 * Math.sin(t * 3.6 + i * 0.9);
      const g = ctx.createRadialGradient(x, gy + 15, 0, x, gy + 15, 15);
      const col = i % 2 ? '87,230,201' : '255,214,110';
      g.addColorStop(0, `rgba(${col},${0.5 * tw})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, gy + 15, 15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, gy + 15, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#57e6c9' : '#ffd76e'; ctx.fill();
    }
    ctx.fillStyle = 'rgba(40,46,70,0.5)';
    for (let x = 24; x < PANEL.w; x += 43) {
      ctx.beginPath(); ctx.arc(x, gy + 52, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawPanel(ctx, g, panelX, elements, label, labelColor) {
  const { y, w, h } = PANEL;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  rr(ctx, panelX - 8, y - 8, w + 16, h + 16, 6, '#fdfaf2');
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.rect(panelX, y, w, h); ctx.clip();
  ctx.translate(panelX, y);
  const t = animTime(g);
  drawSceneBackdrop(ctx, g.caseData.level, t);
  for (const el of elements) drawElement(ctx, el, t);
  // photograph vignette: warm centre, soft dark corners (same both panels)
  const vg = ctx.createRadialGradient(w / 2, h * 0.42, h * 0.34, w / 2, h * 0.52, h * 0.86);
  vg.addColorStop(0, 'rgba(255,240,214,0.07)');
  vg.addColorStop(0.72, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(43,30,58,0.20)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  // found markers: red ring + check, pop-in scale
  for (const m of g.markers) {
    const age = g.time - m.at;
    const pop = age < 0.28 ? 0.6 + (age / 0.28) * 0.55 : 1.15 - Math.min(0.15, (age - 0.28) * 0.5);
    const r = m.r * pop;
    ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = RED_BRIGHT; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(m.x, m.y, r + 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6; ctx.stroke();
    // check badge
    ctx.beginPath(); ctx.arc(m.x + r * 0.72, m.y - r * 0.72, 11, 0, Math.PI * 2);
    ctx.fillStyle = TEAL; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x + r * 0.72 - 5, m.y - r * 0.72);
    ctx.lineTo(m.x + r * 0.72 - 1.4, m.y - r * 0.72 + 4);
    ctx.lineTo(m.x + r * 0.72 + 5.4, m.y - r * 0.72 - 4.4);
    ctx.stroke();
  }
  // hint pulse on both panels
  if (g.hintPulse && g.time - g.hintPulse.at < 2.6) {
    const t = (g.time - g.hintPulse.at) % 0.9;
    const r = g.hintPulse.r * (0.55 + t * 0.6);
    ctx.beginPath(); ctx.arc(g.hintPulse.x, g.hintPulse.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(217,164,65,${0.95 - t})`; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(g.hintPulse.x, g.hintPulse.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = GOLD; ctx.fill();
  }
  ctx.restore();
  // miss X marks (only on the panel that was clicked — stored stage-side)
  // tape corners
  ctx.save();
  ctx.fillStyle = 'rgba(240,220,160,0.85)';
  for (const [tx, ty, rot] of [[panelX - 6, y - 14, -0.6], [panelX + w - 52, y - 14, 0.6]]) {
    ctx.save(); ctx.translate(tx + 29, ty + 9); ctx.rotate(rot);
    ctx.fillRect(-29, -9, 58, 18);
    ctx.restore();
  }
  ctx.restore();
  // evidence label tab
  rr(ctx, panelX + w - 202, y + 12, 190, 30, 5, labelColor);
  text(ctx, label, panelX + w - 107, y + 27, `bold 13.5px ${FONT_UI}`, CREAM, 'center');
}

function drawHeader(ctx, g) {
  const level = g.caseData.level;
  text(ctx, level.name, 44, 66, `bold 30px ${FONT_TITLE}`, INK);
  text(ctx, `${level.place} — ${level.blurb}`, 44, 94, `italic 15.5px ${FONT_TITLE}`, '#6e5138');
  // big remaining counter, centre
  const left = remaining(g);
  const cx = W / 2;
  rr(ctx, cx - 132, 44, 264, 62, 12, INK);
  // magnifier icon
  ctx.beginPath(); ctx.arc(cx - 96, 70, 15, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 85, 81); ctx.lineTo(cx - 72, 94);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
  text(ctx, `${left}`, cx - 38, 76, `bold 46px ${FONT_TITLE}`, CREAM, 'center');
  text(ctx, left === 1 ? 'DIFFERENCE' : 'DIFFERENCES', cx + 52, 64, `bold 16.5px ${FONT_UI}`, GOLD, 'center');
  text(ctx, 'STILL HIDING', cx + 52, 88, `bold 16.5px ${FONT_UI}`, GOLD, 'center');
  // clock + score, right
  const clock = Math.max(0, Math.ceil(g.clock));
  const mm = String(Math.floor(clock / 60));
  const ss = String(clock % 60).padStart(2, '0');
  const urgent = clock <= 30 && g.screen === 'play';
  const pulse = urgent && Math.floor(g.time * 2) % 2 === 0;
  rr(ctx, 968, 44, 132, 62, 12, pulse ? RED : '#fff8ea');
  ctx.strokeStyle = urgent ? RED : PAPER_DARK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(968, 44, 132, 62, 12); ctx.stroke();
  text(ctx, 'CASE CLOCK', 1034, 58, `bold 11.5px ${FONT_UI}`, urgent ? CREAM : '#8a6b4a', 'center');
  text(ctx, `${mm}:${ss}`, 1034, 86, `bold 30px ${FONT_TITLE}`, urgent ? '#fff' : INK, 'center');
  rr(ctx, 1112, 44, 124, 62, 12, '#fff8ea');
  ctx.strokeStyle = PAPER_DARK;
  ctx.beginPath(); ctx.roundRect(1112, 44, 124, 62, 12); ctx.stroke();
  text(ctx, 'SCORE', 1174, 58, `bold 11.5px ${FONT_UI}`, '#8a6b4a', 'center');
  text(ctx, `${g.score}`, 1174, 86, `bold 30px ${FONT_TITLE}`, TEAL, 'center');
  // red string between the two photographs, with pins
  ctx.beginPath();
  ctx.moveTo(PANEL.leftX + PANEL.w / 2, PANEL.y - 4);
  ctx.quadraticCurveTo(W / 2, PANEL.y + 16, PANEL.rightX + PANEL.w / 2, PANEL.y - 4);
  ctx.strokeStyle = RED; ctx.lineWidth = 2.4; ctx.stroke();
  for (const px of [PANEL.leftX + PANEL.w / 2, PANEL.rightX + PANEL.w / 2]) {
    ctx.beginPath(); ctx.arc(px, PANEL.y - 4, 6, 0, Math.PI * 2);
    ctx.fillStyle = RED_BRIGHT; ctx.fill();
    ctx.beginPath(); ctx.arc(px - 2, PANEL.y - 6, 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
  }
}

function drawFooter(ctx, g) {
  // progress pips + combo
  const total = g.caseData.total;
  text(ctx, 'EVIDENCE', 44, 600, `bold 12.5px ${FONT_UI}`, '#8a6b4a');
  for (let i = 0; i < total; i++) {
    const x = 138 + i * 30, y = 600;
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = i < g.foundCount ? TEAL : '#fff8ea'; ctx.fill();
    ctx.strokeStyle = i < g.foundCount ? TEAL : PAPER_DARK; ctx.lineWidth = 2; ctx.stroke();
    if (i < g.foundCount) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 5, y); ctx.lineTo(x - 1.4, y + 4); ctx.lineTo(x + 5.4, y - 4.4);
      ctx.stroke();
    } else {
      text(ctx, '?', x, y + 1, `bold 13px ${FONT_UI}`, '#b39b72', 'center');
    }
  }
  if (g.combo >= 2 && g.comboLeft > 0) {
    const x = 138 + total * 30 + 22;
    text(ctx, `COMBO x${g.combo}`, x, 600, `bold 19px ${FONT_TITLE}`, RED);
    rr(ctx, x + 108, 596, 84, 7, 3, '#e8d9b8');
    rr(ctx, x + 108, 596, 84 * Math.max(0, g.comboLeft / 6), 7, 3, RED_BRIGHT);
  }
  // message, handwritten on the folder
  if (g.time - g.messageAt < 4.5 && g.message) {
    text(ctx, g.message, 848, 600, `italic bold 17px ${FONT_HAND}`, '#5e4630', 'center');
  }
  // buttons
  for (const b of footerButtons(g)) {
    const hover = g.mouse.x >= b.x && g.mouse.x <= b.x + b.w && g.mouse.y >= b.y && g.mouse.y <= b.y + b.h;
    const fill = b.disabled ? '#d8c9a8' : b.active ? TEAL : hover ? '#fff3da' : '#fff8ea';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    rr(ctx, b.x, b.y, b.w, b.h, 10, fill);
    ctx.restore();
    ctx.strokeStyle = b.active ? TEAL : PAPER_DARK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + 17, `bold 16.5px ${FONT_UI}`,
      b.disabled ? '#a08c66' : b.active ? CREAM : INK, 'center');
    text(ctx, b.sub, b.x + b.w / 2, b.y + 35, `12px ${FONT_UI}`,
      b.disabled ? '#b3a07c' : b.active ? '#cfe8e2' : '#8a6b4a', 'center');
  }
  text(ctx, 'Click a difference in either photograph · wrong clicks cost 5 seconds',
    W / 2, 684, `13.5px ${FONT_UI}`, '#8a6b4a', 'center');
}

function drawMagnifier(ctx, g) {
  if (!g.magnifier || g.screen !== 'play') return;
  const { x, y } = g.mouse;
  const inLeft = x >= PANEL.leftX && x <= PANEL.leftX + PANEL.w;
  const inRight = x >= PANEL.rightX && x <= PANEL.rightX + PANEL.w;
  if ((!inLeft && !inRight) || y < PANEL.y || y > PANEL.y + PANEL.h) return;
  const panelX = inLeft ? PANEL.leftX : PANEL.rightX;
  const elements = inLeft ? g.caseData.elements : g.caseData.copyElements;
  const R = 92, zoom = 1.9;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#fff'; ctx.fillRect(x - R, y - R, R * 2, R * 2);
  ctx.translate(x, y);
  ctx.scale(zoom, zoom);
  ctx.translate(-(x - panelX), -(y - PANEL.y));
  drawSceneBackdrop(ctx, g.caseData.level, animTime(g));
  for (const el of elements) drawElement(ctx, el, animTime(g));
  for (const m of g.markers) {
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.strokeStyle = RED_BRIGHT; ctx.lineWidth = 4.5 / zoom + 2; ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#8a6b2f'; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, R - 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + R * 0.68, y + R * 0.68); ctx.lineTo(x + R * 1.18, y + R * 1.18);
  ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.stroke();
}

export function drawPlay(ctx, g) {
  drawDesk(ctx, g);
  ctx.save();
  if (g.shake > 0) {
    const s = g.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawPanel(ctx, g, PANEL.leftX, g.caseData.elements, 'EXHIBIT A · ORIGINAL', TEAL);
  drawPanel(ctx, g, PANEL.rightX, g.caseData.copyElements, 'EXHIBIT B · SUSPECT COPY', RED);
  // miss X marks in stage coords
  for (const m of g.missMarks) {
    const age = g.time - m.at;
    if (age > 0.9) continue;
    const a = 1 - age / 0.9;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = RED_BRIGHT; ctx.lineWidth = 5; ctx.lineCap = 'round';
    const r = 13;
    ctx.beginPath();
    ctx.moveTo(m.sx - r, m.sy - r); ctx.lineTo(m.sx + r, m.sy + r);
    ctx.moveTo(m.sx + r, m.sy - r); ctx.lineTo(m.sx - r, m.sy + r);
    ctx.stroke();
    ctx.restore();
  }
  drawHeader(ctx, g);
  drawFooter(ctx, g);
  ctx.restore();
  drawMagnifier(ctx, g);
  // score floaters
  for (const f of g.floaters) {
    const age = g.time - f.at;
    if (age > 1.3) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age / 1.3;
    text(ctx, f.text, f.x, f.y - age * 44, `bold 21px ${FONT_TITLE}`, f.color, 'center');
    ctx.restore();
  }
}
