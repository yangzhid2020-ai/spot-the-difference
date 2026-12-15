// Game state and saved progress. One `g` object carries the screen, the
// current case, score/combo/clock and transient feedback (markers, misses,
// hint pulse); progress (stars, best scores, unlocks) persists in
// localStorage between visits.

import { CASE_TUNING, SCORE } from './config.js';
import { buildCase, LEVELS } from './levels.js';
import { sfx } from './audio.js';

const SAVE_KEY = 'double-take-progress-v1';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p.stars) && p.stars.length === LEVELS.length) return p;
    }
  } catch { /* private mode etc. — play unsaved */ }
  return { stars: LEVELS.map(() => 0), best: LEVELS.map(() => 0), unlocked: 1 };
}

export function saveProgress(progress) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* unsaved */ }
}

export function newGame() {
  return {
    screen: 'title', // title | map | play | win | lose | pause (overlay flag)
    paused: false,
    time: 0,
    progress: loadProgress(),
    caseData: null,
    levelIdx: 0,
    score: 0,
    combo: 0,
    comboLeft: 0,
    bestCombo: 0,
    clock: 0,
    elapsed: 0,
    hintsLeft: 0,
    clicks: 0,
    misses: 0,
    foundCount: 0,
    markers: [],     // {x, y, r, at} found-difference rings (scene coords)
    missMarks: [],   // {x, y, panel, at} red X feedback
    floaters: [],    // {x, y, text, color, at} score popups (stage coords)
    hintPulse: null, // {x, y, r, at}
    shake: 0,
    message: '',
    messageAt: -10,
    lastTickSecond: -1,
    winStats: null,
    mouse: { x: -100, y: -100, down: false },
    magnifier: false,
    frozen: false,   // screenshot staging freezes the clock
  };
}

export function startCase(g, levelIdx, seed = (Date.now() % 100000) + 1) {
  g.levelIdx = levelIdx;
  g.caseData = buildCase(levelIdx, seed);
  const tuning = CASE_TUNING[levelIdx];
  g.screen = 'play';
  g.paused = false;
  g.score = 0;
  g.combo = 0;
  g.comboLeft = 0;
  g.bestCombo = 0;
  g.clock = tuning.seconds;
  g.elapsed = 0;
  g.hintsLeft = tuning.hints;
  g.clicks = 0;
  g.misses = 0;
  g.foundCount = 0;
  g.markers = [];
  g.missMarks = [];
  g.floaters = [];
  g.hintPulse = null;
  g.shake = 0;
  g.lastTickSecond = -1;
  g.winStats = null;
  g.message = `Find ${g.caseData.total} differences`;
  g.messageAt = g.time;
  sfx.paper();
}

export function remaining(g) {
  return g.caseData ? g.caseData.total - g.foundCount : 0;
}

/** Try to mark a difference at scene coords (x, y). Returns 'found'|'miss'|'done'. */
export function guessAt(g, x, y, stageX, stageY) {
  if (!g.caseData || g.screen !== 'play' || g.paused) return 'done';
  g.clicks++;
  const hit = g.caseData.diffs.find(
    (d) => !d.found && Math.hypot(d.x - x, d.y - y) <= d.r + 10,
  );
  if (hit) {
    hit.found = true;
    g.foundCount++;
    g.combo = g.comboLeft > 0 ? g.combo + 1 : 1;
    g.bestCombo = Math.max(g.bestCombo, g.combo);
    g.comboLeft = SCORE.comboWindow;
    const gained = SCORE.find + (g.combo - 1) * SCORE.comboStep;
    g.score += gained;
    g.markers.push({ x: hit.x, y: hit.y, r: Math.max(26, hit.r * 0.82), at: g.time });
    g.floaters.push({ x: stageX, y: stageY - 14, text: `+${gained}`, color: '#1f6f6b', at: g.time });
    if (g.combo >= 3) {
      g.floaters.push({ x: stageX, y: stageY - 42, text: `COMBO x${g.combo}`, color: '#c0392b', at: g.time });
    }
    g.message = remaining(g) > 0 ? `${hit.label} — ${remaining(g)} to go` : 'Case closed!';
    g.messageAt = g.time;
    sfx.find(g.combo - 1);
    if (remaining(g) === 0) closeCase(g, true);
    return 'found';
  }
  g.misses++;
  g.combo = 0;
  g.comboLeft = 0;
  g.score = Math.max(0, g.score - SCORE.missPenalty);
  g.clock = Math.max(0, g.clock - SCORE.missTime);
  g.shake = 0.35;
  g.missMarks.push({ x, y, sx: stageX, sy: stageY, at: g.time });
  g.floaters.push({ x: stageX, y: stageY - 14, text: `-${SCORE.missPenalty} · -${SCORE.missTime}s`, color: '#c0392b', at: g.time });
  g.message = 'Not a difference — the clock docks you 5s';
  g.messageAt = g.time;
  sfx.miss();
  if (g.clock <= 0) closeCase(g, false);
  return 'miss';
}

export function useHint(g) {
  if (!g.caseData || g.screen !== 'play' || g.paused || g.hintsLeft <= 0) return false;
  const open = g.caseData.diffs.filter((d) => !d.found);
  if (!open.length) return false;
  const target = open[Math.floor(Math.random() * open.length)];
  g.hintsLeft--;
  g.score = Math.max(0, g.score - SCORE.hintCost);
  g.hintPulse = { x: target.x, y: target.y, r: Math.max(52, target.r + 26), at: g.time };
  g.message = 'The magnifier glints over one spot…';
  g.messageAt = g.time;
  sfx.hint();
  return true;
}

export function starsFor(g) {
  const accuracy = g.clicks ? g.foundCount / g.clicks : 1;
  let stars = 1;
  if (accuracy >= 0.75 && g.hintsLeft >= 1) stars = 2;
  if (accuracy >= 0.9 && g.misses <= 1 && g.clock > CASE_TUNING[g.levelIdx].seconds * 0.25) stars = 3;
  return stars;
}

export function closeCase(g, won) {
  const timeBonus = won ? Math.round(g.clock) * SCORE.timeBonusPerSec : 0;
  if (won) g.score += timeBonus;
  const accuracy = g.clicks ? Math.round((g.foundCount / g.clicks) * 100) : 100;
  g.winStats = {
    won,
    score: g.score,
    timeBonus,
    elapsed: Math.round(g.elapsed),
    accuracy,
    misses: g.misses,
    bestCombo: g.bestCombo,
    stars: won ? starsFor(g) : 0,
    found: g.foundCount,
    total: g.caseData.total,
  };
  g.screen = won ? 'win' : 'lose';
  if (won) {
    const p = g.progress;
    p.stars[g.levelIdx] = Math.max(p.stars[g.levelIdx], g.winStats.stars);
    p.best[g.levelIdx] = Math.max(p.best[g.levelIdx], g.score);
    p.unlocked = Math.max(p.unlocked, Math.min(LEVELS.length, g.levelIdx + 2));
    saveProgress(p);
    sfx.win();
  } else {
    sfx.lose();
  }
}

/** Advance timers. dt in seconds. */
export function update(g, dt) {
  g.time += dt;
  if (g.screen !== 'play' || g.paused || g.frozen) return;
  g.elapsed += dt;
  g.clock -= dt;
  if (g.comboLeft > 0) {
    g.comboLeft -= dt;
    if (g.comboLeft <= 0) g.combo = 0;
  }
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt);
  const whole = Math.ceil(g.clock);
  if (whole <= 10 && whole > 0 && whole !== g.lastTickSecond) {
    g.lastTickSecond = whole;
    sfx.tick();
  }
  if (g.clock <= 0) {
    g.clock = 0;
    closeCase(g, false);
  }
}
