// The six cases. Each builder composes a dense flat-illustration scene from
// 60+ procedural elements (sky, backdrop, buildings, people, animals, props,
// foreground detail) with a seeded rng, then buildCase() plants the
// differences into the suspect copy: things vanish, change colour, move,
// flip, resize, change their lettering, or appear from nowhere.

import { SCENE_W, SCENE_H, CASE_TUNING } from './config.js';
import { elementCenter } from './elements.js';
import { makeRng, hashSeed } from './random.js';

const E = (kind, x, y, s, c, c2, extra = {}) => ({ kind, x, y, s, c, c2, ...extra });
const G = SCENE_H; // ground anchor baseline helper (scenes use absolute y)

export const LEVELS = [
  {
    id: 'harbor', name: 'Case 01 · Harbor Town', place: 'Portside, 7:04 AM',
    blurb: 'Someone retouched the photograph.',
    sky: ['#ffb877', '#fff0d0', '#ffd9a3'], far: '#e8a37c', ground: '#3e7d8c', groundY: 330,
    groundKind: 'water', accent: '#c0392b',
  },
  {
    id: 'village', name: 'Case 02 · Mountain Village', place: 'Alpenfeld, noon',
    blurb: 'A postcard village — with edits.',
    sky: ['#6fb7e8', '#e3f4fd', '#a8d8f2'], far: '#93bd8d', ground: '#7cb35c', groundY: 348,
    groundKind: 'meadow', accent: '#1f6f6b',
  },
  {
    id: 'nightmarket', name: 'Case 03 · Night Market', place: 'Lantern Row, 9:40 PM',
    blurb: 'The copy is lying somewhere.',
    sky: ['#1e1c46', '#5c4076', '#372e63'], far: '#342a5c', ground: '#4a3a5e', groundY: 372,
    groundKind: 'street', accent: '#e74c3c',
  },
  {
    id: 'zoo', name: 'Case 04 · The Old Zoo', place: 'Menagerie Gardens, Sunday',
    blurb: 'Every animal correct — except in the copy.',
    sky: ['#7fd0f0', '#eafaf1', '#b5e6f5'], far: '#8ac47c', ground: '#8fbf6a', groundY: 356,
    groundKind: 'meadow', accent: '#d35400',
  },
  {
    id: 'snowcamp', name: 'Case 05 · Snow Camp', place: 'Glacier Base, dusk',
    blurb: 'Count the penguins twice.',
    sky: ['#7d9fd0', '#ffd9b8', '#c9b8dd'], far: '#a9c2de', ground: '#eef4fa', groundY: 350,
    groundKind: 'snow', accent: '#2980b9',
  },
  {
    id: 'station', name: 'Case 06 · Orbital Station', place: 'Meridian Ring, sol 114',
    blurb: 'The final file, doctored.',
    sky: ['#0c0f2c', '#3a2a63', '#1d2150'], far: '#232a52', ground: '#8d93ad', groundY: 386,
    groundKind: 'deck', accent: '#8e44ad',
  },
];

function skyScatter(rng, els, kind, n, yMax, colors, sLo = 0.7, sHi = 1.2) {
  for (let i = 0; i < n; i++) {
    els.push(E(kind, rng.range(30, SCENE_W - 30), rng.range(26, yMax),
      rng.range(sLo, sHi), rng.pick(colors), undefined, { deco: true }));
  }
}
function groundScatter(rng, els, kind, n, yLo, yHi, colors, c2s, sLo = 0.8, sHi = 1.15) {
  for (let i = 0; i < n; i++) {
    els.push(E(kind, rng.range(24, SCENE_W - 24), rng.range(yLo, yHi),
      rng.range(sLo, sHi), rng.pick(colors), c2s ? rng.pick(c2s) : undefined, { deco: true }));
  }
}

const BUILDERS = {
  harbor(rng) {
    const els = [];
    els.push(E('sun', 512, 74, 1.15, '#f6a93b'));
    skyScatter(rng, els, 'cloud', 5, 110, ['#ffffff', '#fff6e8'], 0.8, 1.25);
    skyScatter(rng, els, 'bird', 8, 150, ['#5d6d7e', '#7a8a99'], 0.8, 1.2);
    els.push(E('mountain', 96, 332, 0.85, '#c98a6b', '#ffffff'));
    els.push(E('lighthouse', 548, 336, 1.02, '#fdf6e3', '#c0392b'));
    els.push(E('house', 66, 338, 0.95, '#f7dcb9', '#c0392b'));
    els.push(E('shop', 168, 340, 1.0, '#f9e7c9', '#1f6f6b', { text: 'FISH' }));
    els.push(E('house', 268, 338, 0.9, '#fbd9c0', '#2980b9'));
    els.push(E('shop', 362, 340, 0.96, '#fdeeda', '#d35400', { text: 'CAFE' }));
    els.push(E('house', 452, 338, 0.85, '#f7dcb9', '#27ae60'));
    els.push(E('tree', 118, 342, 0.9, '#4c9953', '#e74c3c'));
    els.push(E('tree', 318, 344, 0.8, '#57a75e', '#f39c12'));
    els.push(E('lamp', 216, 344, 0.95, '#ffd76e'));
    els.push(E('lamp', 412, 344, 0.95, '#ffd76e'));
    els.push(E('sign', 30, 348, 0.9, '#fdf6e3', '#c0392b', { text: 'PIER 9' }));
    els.push(E('sailboat', 120, 412, 1.05, '#8a5a38', '#fdf6e3'));
    els.push(E('boat', 300, 428, 1.0, '#c0392b', '#fdf6e3'));
    els.push(E('sailboat', 470, 404, 0.85, '#1f6f6b', '#f6c453'));
    els.push(E('boat', 566, 442, 0.8, '#2980b9', '#fdeeda'));
    skyScatter(rng, els, 'wave', 13, 0, ['#bfe3ea'], 0.8, 1.2);
    els.forEach((e) => { if (e.kind === 'wave') e.y = rng.range(356, 458); });
    els.push(E('person', 196, 352, 0.95, '#e74c3c', '#f6c453'));
    els.push(E('person', 392, 354, 0.9, '#2980b9', '#fdf6e3'));
    els.push(E('cat', 252, 356, 0.95, '#e67e22', '#e88ca0'));
    els.push(E('dog', 486, 356, 0.9, '#b07a45', '#8a5a38'));
    els.push(E('barrel', 150, 356, 0.95, '#a9713f'));
    els.push(E('crate', 338, 358, 0.95, '#c99a5b'));
    els.push(E('barrel', 524, 358, 0.85, '#8a5a38'));
    els.push(E('bench', 74, 360, 0.9, '#7a4f30'));
    els.push(E('fish', 210, 452, 0.9, '#f39c12', '#e67e22'));
    els.push(E('fish', 404, 460, 0.8, '#57b8c9', '#2980b9', { flip: true }));
    groundScatter(rng, els, 'flower', 11, 344, 362, ['#e74c3c', '#f6c453', '#e88ca0'], null, 0.8, 1.05);
    return els;
  },
  village(rng) {
    const els = [];
    els.push(E('sun', 84, 70, 1.1, '#f6c453'));
    skyScatter(rng, els, 'cloud', 5, 100, ['#ffffff'], 0.8, 1.2);
    skyScatter(rng, els, 'bird', 5, 140, ['#4a6b8a'], 0.8, 1.1);
    els.push(E('mountain', 130, 352, 1.25, '#7d9bb5', '#ffffff'));
    els.push(E('mountain', 330, 352, 1.05, '#8fb0c4', '#ffffff'));
    els.push(E('mountain', 520, 352, 1.35, '#7496b3', '#ffffff'));
    els.push(E('balloon', 452, 128, 0.95, '#e74c3c', '#fdf6e3'));
    els.push(E('kite', 238, 118, 0.9, '#f39c12', '#2980b9'));
    els.push(E('house', 92, 368, 1.05, '#fdf0d5', '#c0392b'));
    els.push(E('shop', 206, 370, 1.0, '#fdeeda', '#27ae60', { text: 'BAKERY' }));
    els.push(E('house', 318, 368, 0.95, '#f9e7c9', '#8e44ad'));
    els.push(E('shop', 424, 370, 0.98, '#fdf0d5', '#d35400', { text: 'INN' }));
    els.push(E('house', 528, 368, 0.9, '#fbd9c0', '#1f6f6b'));
    els.push(E('pine', 36, 372, 1.0, '#2e7d52'));
    els.push(E('pine', 268, 374, 0.9, '#35915f'));
    els.push(E('pine', 566, 372, 1.05, '#2e7d52'));
    els.push(E('tree', 152, 376, 0.95, '#4c9953', '#e74c3c'));
    els.push(E('tree', 372, 378, 0.85, '#57a75e', '#f6c453'));
    els.push(E('tree', 478, 376, 0.9, '#4c9953', '#e88ca0'));
    els.push(E('fence', 120, 424, 1.0, '#c99a5b'));
    els.push(E('fence', 452, 424, 1.0, '#c99a5b'));
    els.push(E('person', 250, 412, 0.95, '#8e44ad', '#f6c453'));
    els.push(E('person', 356, 416, 0.9, '#27ae60', '#fdf6e3'));
    els.push(E('person', 168, 420, 0.85, '#e67e22', '#2980b9'));
    els.push(E('cat', 306, 424, 0.95, '#5d6d7e', '#e88ca0'));
    els.push(E('dog', 410, 426, 0.95, '#d9b380', '#b07a45'));
    els.push(E('lamp', 212, 386, 0.9, '#ffd76e'));
    els.push(E('sign', 548, 420, 0.9, '#fdf6e3', '#1f6f6b', { text: 'ALP' }));
    els.push(E('bench', 66, 428, 0.9, '#7a4f30'));
    els.push(E('umbrella', 500, 430, 0.9, '#e74c3c', '#fdf6e3'));
    groundScatter(rng, els, 'flower', 18, 392, 462, ['#e74c3c', '#f6c453', '#e88ca0', '#ffffff', '#b388eb'], null, 0.85, 1.15);
    groundScatter(rng, els, 'bush', 6, 380, 420, ['#4c9953', '#57a75e'], ['#f6c453', '#e88ca0'], 0.8, 1.1);
    return els;
  },
  nightmarket(rng) {
    const els = [];
    els.push(E('moon', 540, 66, 1.1, '#f6e7b8', undefined, { bg: '#2b2a55' }));
    skyScatter(rng, els, 'star', 22, 150, ['#ffe9a8', '#ffffff'], 0.55, 1.0);
    els.push(E('ferris', 492, 330, 0.92, '#7d6ba8', '#e74c3c'));
    els.push(E('shop', 84, 386, 1.05, '#5e4a7a', '#e74c3c', { text: 'TEA' }));
    els.push(E('shop', 196, 388, 0.98, '#4a5e7a', '#f39c12', { text: 'TOYS' }));
    els.push(E('shop', 304, 386, 1.0, '#6e4a5e', '#27ae60', { text: 'BOOKS' }));
    els.push(E('stall', 120, 452, 1.0, '#e74c3c', '#f39c12', { text: 'NOODLES' }));
    els.push(E('stall', 262, 456, 1.02, '#1f6f6b', '#e74c3c', { text: 'FRUIT' }));
    els.push(E('stall', 404, 452, 0.98, '#8e44ad', '#f6c453', { text: 'SWEETS' }));
    els.push(E('stall', 534, 458, 0.92, '#d35400', '#27ae60', { text: 'TOFU' }));
    // lantern strings
    for (let i = 0; i < 9; i++) {
      els.push(E('lantern', 48 + i * 63, 128 + Math.sin(i * 1.1) * 14, 0.85,
        ['#e74c3c', '#f39c12', '#f6c453', '#e88ca0'][i % 4]));
    }
    for (let i = 0; i < 7; i++) {
      els.push(E('lantern', 80 + i * 74, 208 + Math.cos(i * 1.3) * 12, 0.72,
        ['#f6c453', '#e74c3c', '#57b8c9', '#f39c12'][i % 4]));
    }
    els.push(E('person', 186, 452, 0.95, '#f39c12', '#c0392b'));
    els.push(E('person', 330, 458, 0.9, '#27ae60', '#f6c453'));
    els.push(E('person', 468, 450, 0.92, '#e88ca0', '#8e44ad'));
    els.push(E('person', 66, 462, 0.85, '#57b8c9', '#fdf6e3'));
    els.push(E('cat', 226, 466, 0.9, '#2c3e50', '#e88ca0'));
    els.push(E('dog', 376, 468, 0.88, '#d9b380', '#8a5a38'));
    els.push(E('lamp', 158, 430, 0.9, '#ffd76e'));
    els.push(E('lamp', 442, 430, 0.9, '#ffd76e'));
    els.push(E('sign', 30, 404, 0.88, '#f6c453', '#7a2d12', { text: 'EAT' }));
    els.push(E('crate', 316, 470, 0.9, '#a9713f'));
    els.push(E('barrel', 508, 470, 0.9, '#8a5a38'));
    groundScatter(rng, els, 'star', 6, 430, 464, ['#ffe9a8'], null, 0.5, 0.8);
    return els;
  },
  zoo(rng) {
    const els = [];
    els.push(E('sun', 540, 68, 1.05, '#f6c453'));
    skyScatter(rng, els, 'cloud', 4, 96, ['#ffffff'], 0.8, 1.15);
    skyScatter(rng, els, 'bird', 8, 140, ['#4a6b8a', '#c0392b'], 0.85, 1.15);
    els.push(E('tree', 52, 366, 1.1, '#3e8d4a', '#f39c12'));
    els.push(E('tree', 556, 366, 1.05, '#4c9953', '#e74c3c'));
    els.push(E('tree', 300, 358, 0.9, '#57a75e', '#e88ca0'));
    els.push(E('giraffe', 128, 420, 1.02, '#f2c14e', '#b5762f'));
    els.push(E('elephant', 330, 428, 1.05, '#9db2c8', '#c0392b'));
    els.push(E('monkey', 466, 404, 0.95, '#8a5a38', '#e8c39a'));
    els.push(E('monkey', 516, 448, 0.85, '#7a4f30', '#e8c39a', { flip: true }));
    els.push(E('penguin', 216, 452, 0.95, '#2c3e50', '#c0392b'));
    els.push(E('penguin', 254, 458, 0.85, '#34495e', '#2980b9'));
    els.push(E('cat', 70, 456, 0.9, '#e67e22', '#e88ca0'));
    els.push(E('dog', 420, 462, 0.9, '#b07a45', '#8a5a38'));
    els.push(E('stall', 556, 452, 0.88, '#27ae60', '#f39c12', { text: 'POPCORN' }));
    els.push(E('sign', 36, 420, 0.92, '#fdf6e3', '#d35400', { text: 'ZOO' }));
    els.push(E('fence', 140, 458, 1.0, '#e8dcc0'));
    els.push(E('fence', 356, 462, 1.0, '#e8dcc0'));
    els.push(E('person', 176, 452, 0.92, '#e74c3c', '#f6c453'));
    els.push(E('person', 386, 448, 0.9, '#2980b9', '#fdf6e3'));
    els.push(E('person', 492, 456, 0.85, '#f39c12', '#27ae60'));
    els.push(E('bench', 268, 466, 0.88, '#7a4f30'));
    els.push(E('balloon', 96, 150, 0.8, '#57b8c9', '#fdf6e3'));
    els.push(E('kite', 420, 128, 0.85, '#e74c3c', '#f6c453'));
    groundScatter(rng, els, 'flower', 20, 404, 464, ['#e74c3c', '#f6c453', '#e88ca0', '#ffffff'], null, 0.85, 1.1);
    groundScatter(rng, els, 'bush', 9, 376, 420, ['#4c9953', '#3e8d4a'], ['#f6c453', '#e88ca0'], 0.85, 1.15);
    return els;
  },
  snowcamp(rng) {
    const els = [];
    els.push(E('sun', 92, 76, 1.0, '#f2a65a'));
    skyScatter(rng, els, 'cloud', 4, 104, ['#ffffff', '#fdeeda'], 0.85, 1.2);
    skyScatter(rng, els, 'bird', 4, 146, ['#7a8a99'], 0.8, 1.05);
    els.push(E('mountain', 140, 354, 1.3, '#a9c3d9', '#ffffff'));
    els.push(E('mountain', 356, 354, 1.1, '#bcd2e4', '#ffffff'));
    els.push(E('mountain', 540, 354, 1.4, '#9fbcd4', '#ffffff'));
    els.push(E('igloo', 110, 428, 1.05, '#eef6fb'));
    els.push(E('tent', 262, 424, 1.05, '#e67e22', '#3a2a1c'));
    els.push(E('tent', 392, 430, 0.92, '#2980b9', '#22303c'));
    els.push(E('snowman', 500, 436, 1.02, '#c0392b', '#2980b9'));
    els.push(E('pine', 36, 396, 1.05, '#2e6d5e', undefined, { snow: true }));
    els.push(E('pine', 196, 390, 0.9, '#35917a', undefined, { snow: true }));
    els.push(E('pine', 452, 392, 0.95, '#2e6d5e', undefined, { snow: true }));
    els.push(E('pine', 572, 398, 1.1, '#2a6355', undefined, { snow: true }));
    els.push(E('penguin', 170, 452, 0.95, '#2c3e50', '#c0392b'));
    els.push(E('penguin', 326, 458, 0.88, '#34495e', '#f39c12'));
    els.push(E('penguin', 556, 460, 0.85, '#2c3e50', '#27ae60', { flip: true }));
    els.push(E('person', 226, 448, 0.92, '#c0392b', '#fdf6e3'));
    els.push(E('person', 436, 452, 0.9, '#2980b9', '#f6c453'));
    els.push(E('dog', 300, 464, 0.9, '#e8e2d5', '#b07a45'));
    els.push(E('cat', 64, 458, 0.88, '#5d6d7e', '#e88ca0'));
    els.push(E('lamp', 150, 440, 0.9, '#ffd76e'));
    els.push(E('sign', 540, 416, 0.88, '#fdf6e3', '#2980b9', { text: 'BASE' }));
    els.push(E('flag', 352, 420, 0.95, '#e74c3c', '#fdf6e3'));
    els.push(E('crate', 206, 466, 0.9, '#c99a5b'));
    els.push(E('barrel', 478, 468, 0.88, '#a9713f'));
    els.push(E('snowball', 116, 468, 0.95, '#ffffff'));
    groundScatter(rng, els, 'star', 20, 30, 180, ['#ffffff'], null, 0.4, 0.75);
    groundScatter(rng, els, 'pine', 8, 372, 392, ['#3a7d6a'], null, 0.55, 0.75);
    return els;
  },
  station(rng) {
    const els = [];
    skyScatter(rng, els, 'star', 34, 300, ['#ffffff', '#ffe9a8', '#bfe3ea'], 0.45, 0.95);
    els.push(E('planet', 96, 92, 1.15, '#e88ca0', '#d9a441'));
    els.push(E('planet', 522, 74, 0.8, '#57b8c9', '#b388eb'));
    els.push(E('moon', 320, 62, 0.85, '#e8e2d5', undefined, { bg: '#10142e' }));
    els.push(E('rocket', 540, 392, 1.08, '#eef1f6', '#c0392b'));
    els.push(E('dome', 150, 398, 1.12, '#cfd8ea', '#3a4a5a'));
    els.push(E('dome', 330, 402, 0.92, '#bccbe0', '#2c3e50'));
    els.push(E('dish', 452, 400, 1.0, '#dfe6f2', '#e74c3c'));
    els.push(E('robot', 238, 448, 1.0, '#b9c4d6', '#f6c453'));
    els.push(E('robot', 420, 454, 0.88, '#a8b8cc', '#e74c3c'));
    els.push(E('alien', 300, 450, 0.95, '#7ed491', '#f6c453'));
    els.push(E('alien', 96, 456, 0.85, '#6bc47f', '#57b8c9', { flip: true }));
    els.push(E('person', 368, 452, 0.9, '#fdf6e3', '#c0392b'));
    els.push(E('cat', 182, 462, 0.88, '#e67e22', '#e88ca0'));
    els.push(E('flag', 262, 430, 0.95, '#2980b9', '#fdf6e3'));
    els.push(E('sign', 36, 436, 0.88, '#2c3e50', '#57e6c9', { text: 'RING-6' }));
    els.push(E('lamp', 206, 436, 0.9, '#bfe3ea'));
    els.push(E('lamp', 486, 440, 0.9, '#bfe3ea'));
    els.push(E('crate', 130, 466, 0.9, '#8d93ad'));
    els.push(E('barrel', 340, 468, 0.88, '#7d84a0'));
    els.push(E('bench', 516, 464, 0.85, '#6e7590'));
    els.push(E('fish', 420, 150, 0.85, '#57b8c9', '#2980b9')); // station mascot balloon-fish
    els.push(E('balloon', 210, 140, 0.78, '#8e44ad', '#fdf6e3'));
    groundScatter(rng, els, 'star', 8, 404, 462, ['#ffe9a8'], null, 0.45, 0.7);
    return els;
  },
};

const RECOLORS = ['#e74c3c', '#2980b9', '#27ae60', '#f39c12', '#8e44ad', '#e88ca0', '#1f6f6b', '#d35400', '#f6c453', '#57b8c9'];
const TEXT_SWAPS = {
  FISH: 'FISK', CAFE: 'CAFF', 'PIER 9': 'PIER 6', BAKERY: 'BAKREY', INN: 'INM', ALP: 'ALPS',
  TEA: 'TEE', TOYS: 'TOYZ', BOOKS: 'BOORS', NOODLES: 'NOODLEZ', FRUIT: 'FRU1T',
  SWEETS: 'SWEETZ', TOFU: 'TOFU!', EAT: 'EAT!', POPCORN: 'POPCORM', ZOO: 'ZOO!',
  BASE: 'BACE', 'RING-6': 'RING-9',
};
const LABELS = {
  remove: 'something vanished', recolor: 'a colour was swapped', move: 'something shifted',
  flip: 'something was mirrored', resize: 'something changed size',
  text: 'the lettering was altered', add: 'something appeared',
};

function mutate(rng, el, type, levelIdx) {
  const copy = { ...el };
  if (type === 'remove') return null;
  if (type === 'recolor') {
    let c = rng.pick(RECOLORS);
    if (c === el.c) c = RECOLORS[(RECOLORS.indexOf(c) + 3) % RECOLORS.length];
    copy.c = c;
  } else if (type === 'flip') {
    copy.flip = !el.flip;
  } else if (type === 'move') {
    const d = rng.range(30, 48) * (rng.chance(0.5) ? -1 : 1);
    copy.x = Math.max(28, Math.min(SCENE_W - 28, el.x + d));
  } else if (type === 'resize') {
    copy.s = el.s * (levelIdx >= 3 ? rng.pick([0.78, 1.28]) : rng.pick([0.68, 1.42]));
  } else if (type === 'text') {
    copy.text = TEXT_SWAPS[el.text] || `${el.text}!`;
  }
  return copy;
}

/**
 * Build one case: original element list, suspect copy with planted
 * differences, and the difference records used for hit-testing.
 */
export function buildCase(levelIdx, seed) {
  const level = LEVELS[levelIdx];
  const tuning = CASE_TUNING[levelIdx];
  const rng = makeRng(hashSeed(`${level.id}:${seed}`));
  const elements = BUILDERS[level.id](rng);

  // Candidates: named objects first (not tiny deco), spread across the scene.
  const candidates = rng.shuffle(elements.filter((e) => !e.deco));
  const chosen = [];
  for (const el of candidates) {
    if (chosen.length >= tuning.diffs) break;
    const c = elementCenter(el);
    if (chosen.some((o) => Math.hypot(o.cx - c.x, o.cy - c.y) < 78)) continue;
    chosen.push({ el, cx: c.x, cy: c.y });
  }
  // Top up with deco if a sparse scene ever runs short.
  if (chosen.length < tuning.diffs) {
    for (const el of rng.shuffle(elements.filter((e) => e.deco))) {
      if (chosen.length >= tuning.diffs) break;
      const c = elementCenter(el);
      if (chosen.some((o) => Math.hypot(o.cx - c.x, o.cy - c.y) < 70)) continue;
      chosen.push({ el, cx: c.x, cy: c.y });
    }
  }

  const typePool = rng.shuffle(levelIdx === 0
    ? ['remove', 'recolor', 'flip', 'resize', 'text', 'move', 'recolor', 'remove']
    : ['remove', 'recolor', 'move', 'flip', 'resize', 'text', 'recolor', 'move', 'add', 'remove', 'flip', 'resize']);
  const copyElements = elements.map((e) => ({ ...e }));
  const diffs = [];
  chosen.forEach(({ el, cx, cy }, i) => {
    let type = typePool[i % typePool.length];
    if (type === 'text' && !el.text) type = 'recolor';
    if (type === 'flip' && ['sun', 'moon', 'cloud', 'star', 'lamp', 'barrel'].includes(el.kind)) type = 'recolor';
    const idx = elements.indexOf(el);
    if (type === 'add') {
      // A new small object appears in the copy near the chosen spot.
      const kinds = ['cat', 'flower', 'bird', 'star', 'fish'];
      const kind = rng.pick(kinds);
      const added = E(kind, Math.max(36, Math.min(SCENE_W - 36, el.x + rng.range(-70, 70))),
        kind === 'bird' || kind === 'star' ? rng.range(50, 130) : el.y,
        rng.range(0.85, 1.05), rng.pick(RECOLORS), '#e88ca0');
      copyElements.push(added);
      const c = elementCenter(added);
      diffs.push({ id: i, x: c.x, y: c.y, r: c.r, kind: type, label: LABELS[type], found: false });
      return;
    }
    const mutated = mutate(rng, el, type, levelIdx);
    if (mutated === null) copyElements[idx] = null;
    else copyElements[idx] = mutated;
    const c = elementCenter(el);
    const mc = mutated ? elementCenter(mutated) : c;
    diffs.push({
      id: i, x: (c.x + mc.x) / 2, y: (c.y + mc.y) / 2,
      r: Math.max(c.r, Math.hypot(mc.x - c.x, mc.y - c.y) / 2 + 26),
      kind: type, label: LABELS[type], found: false,
    });
  });

  return {
    level, levelIdx, tuning, seed,
    elements,
    copyElements: copyElements.filter(Boolean),
    diffs,
    total: diffs.length,
  };
}
