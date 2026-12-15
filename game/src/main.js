// Double Take — Case Files. Boot, the render loop, and pointer plumbing.
// The stage is a fixed 1280x720 logical canvas scaled to fit the window;
// screens are title / case map / play / report, with pause as an overlay.

import { W, H } from './config.js';
import { newGame, update } from './state.js';
import { drawPlay } from './render.js';
import { drawTitle, drawMap, drawReport, drawPause } from './screens.js';
import { handleClick, handleKey } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const g = newGame();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(g, shot, Number(params.get('seed')) || 1);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function stageTransform() {
  const scale = Math.min(canvas.width / W, canvas.height / H);
  const ox = (canvas.width - W * scale) / 2;
  const oy = (canvas.height - H * scale) / 2;
  return { scale, ox, oy };
}
function toStage(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const px = (clientX - rect.left) * (canvas.width / rect.width);
  const py = (clientY - rect.top) * (canvas.height / rect.height);
  const { scale, ox, oy } = stageTransform();
  return { x: (px - ox) / scale, y: (py - oy) / scale };
}

canvas.addEventListener('pointermove', (ev) => {
  const p = toStage(ev.clientX, ev.clientY);
  g.mouse.x = p.x;
  g.mouse.y = p.y;
});
canvas.addEventListener('pointerdown', (ev) => {
  const p = toStage(ev.clientX, ev.clientY);
  g.mouse.x = p.x;
  g.mouse.y = p.y;
  g.mouse.down = true;
  handleClick(g, p.x, p.y);
});
window.addEventListener('pointerup', () => { g.mouse.down = false; });
window.addEventListener('keydown', (ev) => {
  if (ev.key === ' ') ev.preventDefault();
  handleKey(g, ev.key);
});

let last = performance.now();
let lastStatus = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(g, dt);
  const { scale, ox, oy } = stageTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  if (g.screen === 'title') drawTitle(ctx, g);
  else if (g.screen === 'map') drawMap(ctx, g);
  else if (g.screen === 'play') {
    drawPlay(ctx, g);
    if (g.paused) drawPause(ctx, g);
  } else drawReport(ctx, g);
  const line = g.screen === 'play' && g.caseData
    ? `${g.caseData.total - g.foundCount} differences remain. Score ${g.score}.`
    : `Double Take, ${g.screen} screen.`;
  if (line !== lastStatus) { lastStatus = line; status.textContent = line; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for the headless smoke test (read-only handle on live state).
window.__doubleTake = g;
