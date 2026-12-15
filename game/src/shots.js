// Screenshot scenes behind ?shot=play|map|win|hint&seed=N. Each stages a
// real moment of the game with a fixed seed — a harbor case mid-hunt with
// three differences ringed and two still hiding, the case-file map, a
// closed-case report, and a night-market hint glinting — then freezes the
// clock so the frame is deterministic.

import { PANEL } from './config.js';
import { startCase, guessAt, useHint } from './state.js';

function findDiff(g, diff) {
  guessAt(g, diff.x, diff.y, PANEL.leftX + diff.x, PANEL.y + diff.y);
}

/** Put `g` into the named screenshot scene. Returns true when staged. */
export function stageShot(g, name, seed) {
  g.frozen = true;
  g.time = 120;
  if (name === 'play') {
    // Cover: harbor case, 3 of 5 found, 2 still hiding, combo alive.
    startCase(g, 0, seed);
    g.frozen = true;
    const diffs = g.caseData.diffs;
    findDiff(g, diffs[0]);
    g.time += 1.2;
    findDiff(g, diffs[1]);
    g.time += 1.1;
    findDiff(g, diffs[2]);
    g.floaters = [];
    g.clock = 104;
    g.elapsed = 76;
    g.message = 'two forgeries still hiding…';
    g.messageAt = g.time;
    g.mouse = { x: PANEL.rightX + 430, y: PANEL.y + 300, down: false };
    return true;
  }
  if (name === 'map') {
    g.progress = { stars: [3, 2, 1, 0, 0, 0], best: [1240, 980, 760, 0, 0, 0], unlocked: 4 };
    g.screen = 'map';
    g.mouse = { x: 244, y: 270, down: false };
    return true;
  }
  if (name === 'win') {
    startCase(g, 1, seed);
    g.frozen = true;
    for (const diff of g.caseData.diffs) {
      g.time += 0.9;
      findDiff(g, diff);
    }
    g.elapsed = 96;
    if (g.winStats) {
      g.winStats.elapsed = 96;
      g.winStats.accuracy = 100;
      g.winStats.misses = 0;
      g.winStats.stars = 3;
    }
    return true;
  }
  if (name === 'hint') {
    // Night market, magnifier on, hint pulse mid-glint.
    startCase(g, 2, seed);
    g.frozen = true;
    const diffs = g.caseData.diffs;
    findDiff(g, diffs[0]);
    g.time += 1.0;
    findDiff(g, diffs[1]);
    useHint(g);
    const open = diffs.filter((d) => !d.found).sort((a, b) => a.y - b.y);
    const target0 = open[0];
    g.hintPulse = { x: target0.x, y: target0.y, r: Math.max(56, target0.r + 28), at: g.time - 0.4 };
    g.floaters = [];
    g.magnifier = true;
    g.clock = 168;
    g.elapsed = 52;
    g.message = 'the magnifier glints over one spot…';
    g.messageAt = g.time;
    const target = g.hintPulse;
    g.mouse = {
      x: Math.min(PANEL.rightX + target.x, 1150),
      y: Math.min(PANEL.y + target.y, 470),
      down: false,
    };
    return true;
  }
  return false;
}
