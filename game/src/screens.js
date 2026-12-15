// Non-play screens: the title folder, the case-file map (six cases with
// scene thumbnails, stars and locks), the closed-case report, and the pause
// overlay. Each screen exposes its buttons so input.js hit-tests the same
// rectangles render draws.

import {
  W, H, PANEL, INK, PAPER, PAPER_DARK, RED, RED_BRIGHT, TEAL, GOLD, CREAM,
  FONT_TITLE, FONT_UI, FONT_HAND, CASE_TUNING,
} from './config.js';
import { drawElement } from './elements.js';
import { buildCase, LEVELS } from './levels.js';
import { drawDesk, drawSceneBackdrop, animTime } from './render.js';

function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function bigButton(ctx, g, b, primary = false) {
  const hover = g.mouse.x >= b.x && g.mouse.x <= b.x + b.w && g.mouse.y >= b.y && g.mouse.y <= b.y + b.h;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
  rr(ctx, b.x, b.y, b.w, b.h, 12, primary ? (hover ? '#a93226' : RED) : hover ? '#fff3da' : '#fff8ea');
  ctx.restore();
  if (!primary) {
    ctx.strokeStyle = PAPER_DARK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 12); ctx.stroke();
  }
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, `bold 20px ${FONT_UI}`,
    primary ? CREAM : INK, 'center');
}
function stamp(ctx, str, x, y, color, rot = -0.14, size = 44) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `bold ${size}px ${FONT_TITLE}`;
  const w = ctx.measureText(str).width + 44;
  ctx.strokeStyle = color; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-w / 2, -size * 0.72, w, size * 1.44, 10); ctx.stroke();
  ctx.globalAlpha = 0.16; ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(-w / 2, -size * 0.72, w, size * 1.44, 10); ctx.fill();
  ctx.globalAlpha = 1;
  text(ctx, str, 0, 2, `bold ${size}px ${FONT_TITLE}`, color, 'center');
  ctx.restore();
}
function stars(ctx, x, y, earned, size = 17) {
  for (let i = 0; i < 3; i++) {
    const sx = x + i * (size * 2 + 6);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const r = k % 2 === 0 ? size : size * 0.46;
      const px = sx + Math.cos(a) * r, py = y + Math.sin(a) * r;
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < earned ? GOLD : '#e2d3ac';
    ctx.fill();
    ctx.strokeStyle = i < earned ? '#b57f1e' : PAPER_DARK; ctx.lineWidth = 1.6; ctx.stroke();
  }
}

// Thumbnail scenes, built once per level with a fixed seed.
const thumbCache = new Map();
function thumbnail(levelIdx) {
  if (!thumbCache.has(levelIdx)) thumbCache.set(levelIdx, buildCase(levelIdx, 4242));
  return thumbCache.get(levelIdx);
}
function drawThumb(ctx, levelIdx, x, y, w, h, t = 0) {
  const data = thumbnail(levelIdx);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.clip();
  ctx.translate(x, y);
  ctx.scale(w / PANEL.w, h / PANEL.h);
  drawSceneBackdrop(ctx, data.level, t);
  for (const el of data.elements) drawElement(ctx, el, t);
  ctx.restore();
  ctx.strokeStyle = PAPER_DARK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.stroke();
}

/* ---------------- title ---------------- */

export function titleButtons() {
  return [
    { id: 'play', x: W / 2 - 170, y: 520, w: 340, h: 62, label: 'OPEN THE CASE FILES' },
    { id: 'howto', x: W / 2 - 170, y: 596, w: 340, h: 46, label: 'HOW TO INVESTIGATE' },
  ];
}

export function drawTitle(ctx, g) {
  drawDesk(ctx, g);
  // two tilted evidence photos behind the title
  for (const [idx, x, rot] of [[0, 92, -0.05], [3, W - 92 - 380, 0.045]]) {
    ctx.save();
    ctx.translate(x + 190, 300); ctx.rotate(rot); ctx.translate(-190, -150);
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    rr(ctx, x - 8, 142, 396, 316, 6, '#fdfaf2');
    ctx.shadowBlur = 0;
    drawThumb(ctx, idx, x, 150, 380, 300, animTime(g));
    ctx.restore();
  }
  text(ctx, 'THE BUREAU OF VISUAL EVIDENCE PRESENTS', W / 2, 128, `bold 16px ${FONT_UI}`, '#8a6b4a', 'center');
  text(ctx, 'DOUBLE TAKE', W / 2, 196, `bold 96px ${FONT_TITLE}`, INK, 'center');
  text(ctx, '— C A S E   F I L E S —', W / 2, 252, `bold 26px ${FONT_TITLE}`, RED, 'center');
  stamp(ctx, '6 CASES', W / 2 + 252, 168, TEAL, 0.16, 30);
  const lines = [
    'Two photographs. One is lying.',
    'Spot every difference before the case clock runs out —',
    'harbor dawns, night markets, a zoo, a snow camp, an orbital station.',
  ];
  lines.forEach((s, i) => text(ctx, s, W / 2, 330 + i * 34, `italic 21px ${FONT_TITLE}`, '#5e4630', 'center'));
  // feature chips
  const chips = ['60+ objects per scene', '7 kinds of forgery', 'hints & magnifier', 'combos & star ratings'];
  let chipX = W / 2 - 430;
  chips.forEach((chip) => {
    ctx.font = `bold 15px ${FONT_UI}`;
    const w = ctx.measureText(chip).width + 34;
    rr(ctx, chipX, 448, w, 34, 17, '#fff8ea');
    ctx.strokeStyle = PAPER_DARK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(chipX, 448, w, 34, 17); ctx.stroke();
    ctx.beginPath(); ctx.arc(chipX + 16, 465, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = RED_BRIGHT; ctx.fill();
    text(ctx, chip, chipX + 28, 466, `bold 15px ${FONT_UI}`, INK);
    chipX += w + 16;
  });
  const [play, howto] = titleButtons();
  bigButton(ctx, g, play, true);
  bigButton(ctx, g, howto);
  const totalStars = g.progress.stars.reduce((a, b) => a + b, 0);
  if (totalStars > 0) {
    text(ctx, `Your record: ${totalStars} of 18 stars · ${g.progress.unlocked} cases unlocked`,
      W / 2, 676, `italic 16px ${FONT_TITLE}`, '#6e5138', 'center');
  }
  if (g.showHowto) drawHowto(ctx, g);
}

export function howtoButtons() {
  return [{ id: 'close-howto', x: W / 2 - 110, y: 556, w: 220, h: 50, label: 'UNDERSTOOD' }];
}

function drawHowto(ctx, g) {
  ctx.fillStyle = 'rgba(43,33,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
  rr(ctx, W / 2 - 360, 92, 720, 536, 14, PAPER);
  ctx.restore();
  text(ctx, 'HOW TO INVESTIGATE', W / 2, 140, `bold 32px ${FONT_TITLE}`, INK, 'center');
  const rows = [
    ['1', 'Compare Exhibit A and Exhibit B. Click a difference in either photograph.'],
    ['2', 'Forgeries vanish, swap colour, shift, mirror, resize, re-letter — or appear.'],
    ['3', 'Wrong clicks cost 40 points and 5 seconds. Fast finds build a combo.'],
    ['4', 'Stuck? H spends a hint. M toggles the magnifier. P pauses the clock.'],
    ['5', 'Clear a case to unlock the next. Accuracy and speed earn up to 3 stars.'],
  ];
  rows.forEach(([n, s], i) => {
    const y = 206 + i * 62;
    ctx.beginPath(); ctx.arc(W / 2 - 300, y, 19, 0, Math.PI * 2);
    ctx.fillStyle = RED; ctx.fill();
    text(ctx, n, W / 2 - 300, y + 1, `bold 19px ${FONT_TITLE}`, CREAM, 'center');
    text(ctx, s, W / 2 - 262, y, `17.5px ${FONT_UI}`, INK);
  });
  bigButton(ctx, g, howtoButtons()[0], true);
}

/* ---------------- case map ---------------- */

export function mapCards(g) {
  const cards = [];
  for (let i = 0; i < LEVELS.length; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    cards.push({
      id: `case-${i}`, levelIdx: i,
      x: 64 + col * 392, y: 150 + row * 262, w: 360, h: 238,
      locked: i >= g.progress.unlocked,
    });
  }
  return cards;
}
export function mapButtons() {
  return [{ id: 'title', x: 44, y: 44, w: 150, h: 44, label: '← TITLE' }];
}

export function drawMap(ctx, g) {
  drawDesk(ctx, g);
  text(ctx, 'CASE FILES', W / 2, 66, `bold 44px ${FONT_TITLE}`, INK, 'center');
  text(ctx, 'Six photographs, six forgeries. Clear one to unlock the next.',
    W / 2, 104, `italic 17px ${FONT_TITLE}`, '#6e5138', 'center');
  bigButton(ctx, g, { ...mapButtons()[0], h: 44 });
  const totalStars = g.progress.stars.reduce((a, b) => a + b, 0);
  text(ctx, `${totalStars} / 18 ★`, W - 150, 66, `bold 26px ${FONT_TITLE}`, GOLD, 'right');
  for (const card of mapCards(g)) {
    const level = LEVELS[card.levelIdx];
    const hover = !card.locked && g.mouse.x >= card.x && g.mouse.x <= card.x + card.w
      && g.mouse.y >= card.y && g.mouse.y <= card.y + card.h;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = hover ? 20 : 10;
    ctx.shadowOffsetY = hover ? 8 : 4;
    rr(ctx, card.x, card.y, card.w, card.h, 12, '#fffaf0');
    ctx.restore();
    ctx.strokeStyle = hover ? level.accent : PAPER_DARK;
    ctx.lineWidth = hover ? 3.4 : 2;
    ctx.beginPath(); ctx.roundRect(card.x, card.y, card.w, card.h, 12); ctx.stroke();
    drawThumb(ctx, card.levelIdx, card.x + 14, card.y + 14, card.w - 28, 128, animTime(g));
    if (card.locked) {
      ctx.fillStyle = 'rgba(60,48,36,0.55)';
      ctx.beginPath(); ctx.roundRect(card.x + 14, card.y + 14, card.w - 28, 128, 8); ctx.fill();
      text(ctx, '🔒', card.x + card.w / 2, card.y + 74, '40px sans-serif', '#fff', 'center');
      text(ctx, 'SEALED — clear the previous case', card.x + card.w / 2, card.y + 116,
        `bold 14.5px ${FONT_UI}`, CREAM, 'center');
    }
    text(ctx, level.name, card.x + 18, card.y + 164, `bold 19.5px ${FONT_TITLE}`, INK);
    const tuning = CASE_TUNING[card.levelIdx];
    text(ctx, `${tuning.diffs} differences · ${Math.floor(tuning.seconds / 60)}:${String(tuning.seconds % 60).padStart(2, '0')} on the clock`,
      card.x + 18, card.y + 190, `14.5px ${FONT_UI}`, '#8a6b4a');
    stars(ctx, card.x + 34, card.y + 218, g.progress.stars[card.levelIdx], 13);
    if (g.progress.best[card.levelIdx] > 0) {
      text(ctx, `best ${g.progress.best[card.levelIdx]}`, card.x + card.w - 18, card.y + 218,
        `bold 15px ${FONT_UI}`, TEAL, 'right');
    }
    // case number tab
    rr(ctx, card.x + card.w - 86, card.y - 12, 72, 26, 6, level.accent);
    text(ctx, `No. ${card.levelIdx + 1}`, card.x + card.w - 50, card.y + 1,
      `bold 14px ${FONT_UI}`, CREAM, 'center');
  }
}

/* ---------------- win / lose report ---------------- */

export function winButtons(g) {
  const hasNext = g.levelIdx + 1 < LEVELS.length;
  const buttons = [];
  if (hasNext) buttons.push({ id: 'next', x: W / 2 - 330, y: 548, w: 300, h: 58, label: 'NEXT CASE →' });
  buttons.push({ id: 'replay', x: hasNext ? W / 2 + 30 : W / 2 - 330, y: 548, w: 300, h: 58, label: 'RE-EXAMINE' });
  buttons.push({ id: 'map', x: W / 2 - 150, y: 622, w: 300, h: 50, label: 'CASE FILES' });
  return buttons;
}

export function drawReport(ctx, g) {
  drawDesk(ctx, g);
  for (const [x, rot] of [[36, -0.06], [W - 36 - 210, 0.055]]) {
    ctx.save();
    ctx.translate(x + 105, 330); ctx.rotate(rot); ctx.translate(-105, -120);
    ctx.shadowColor = 'rgba(0,0,0,0.32)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    rr(ctx, x - 7, 203, 224, 254, 6, '#fdfaf2');
    ctx.shadowBlur = 0;
    drawThumb(ctx, g.levelIdx, x, 210, 210, 240, animTime(g));
    ctx.restore();
  }
  const s = g.winStats;
  const level = LEVELS[g.levelIdx];
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  rr(ctx, W / 2 - 380, 64, 760, 472, 14, '#fffaf0');
  ctx.restore();
  ctx.strokeStyle = PAPER_DARK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(W / 2 - 380, 64, 760, 472, 14); ctx.stroke();
  text(ctx, level.name.toUpperCase(), W / 2, 112, `bold 17px ${FONT_UI}`, '#8a6b4a', 'center');
  text(ctx, s.won ? 'Every forgery found.' : 'The clock beat you this time.',
    W / 2, 148, `italic 21px ${FONT_TITLE}`, '#5e4630', 'center');
  stamp(ctx, s.won ? 'CASE CLOSED' : 'TIME UP', W / 2, 214, s.won ? TEAL : RED, -0.1, 52);
  if (s.won) stars(ctx, W / 2 - 66, 282, s.stars, 24);
  const rows = [
    ['Differences found', `${s.found} / ${s.total}`],
    ['Time on the case', `${Math.floor(s.elapsed / 60)}:${String(s.elapsed % 60).padStart(2, '0')}`],
    ['Accuracy', `${s.accuracy}%  (${s.misses} wrong ${s.misses === 1 ? 'click' : 'clicks'})`],
    ['Best combo', `x${s.bestCombo}`],
    ['Time bonus', s.won ? `+${s.timeBonus}` : '—'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 326 + i * 33;
    text(ctx, k, W / 2 - 250, y, `16.5px ${FONT_UI}`, '#6e5138');
    text(ctx, v, W / 2 + 250, y, `bold 17.5px ${FONT_UI}`, INK, 'right');
    ctx.strokeStyle = 'rgba(190,160,110,0.5)'; ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(W / 2 - 250, y + 15); ctx.lineTo(W / 2 + 250, y + 15); ctx.stroke();
    ctx.setLineDash([]);
  });
  text(ctx, `SCORE  ${s.score}`, W / 2, 502, `bold 34px ${FONT_TITLE}`, s.won ? TEAL : INK, 'center');
  for (const b of winButtons(g)) bigButton(ctx, g, b, b.id === 'next' || (!s.won && b.id === 'replay'));
}

/* ---------------- pause ---------------- */

export function pauseButtons() {
  return [
    { id: 'resume', x: W / 2 - 160, y: 330, w: 320, h: 58, label: 'RESUME' },
    { id: 'restart', x: W / 2 - 160, y: 404, w: 320, h: 52, label: 'RESTART CASE' },
    { id: 'map', x: W / 2 - 160, y: 470, w: 320, h: 52, label: 'CASE FILES' },
  ];
}

export function drawPause(ctx, g) {
  ctx.fillStyle = 'rgba(43,33,24,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
  rr(ctx, W / 2 - 240, 196, 480, 348, 14, PAPER);
  ctx.restore();
  stamp(ctx, 'PAUSED', W / 2, 262, INK, -0.06, 40);
  text(ctx, 'The case clock is stopped.', W / 2, 308, `italic 16.5px ${FONT_TITLE}`, '#6e5138', 'center');
  const [resume, restart, map] = pauseButtons();
  bigButton(ctx, g, resume, true);
  bigButton(ctx, g, restart);
  bigButton(ctx, g, map);
}
