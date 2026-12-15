// Shared layout and palette for Double Take. The logical stage is 1280x720;
// main.js scales it to the window. Panels are the two evidence photographs.

export const W = 1280;
export const H = 720;

// Evidence panels: left "ORIGINAL", right "SUSPECT COPY".
export const PANEL = { y: 118, w: 600, h: 472, leftX: 26, rightX: 654 };
export const SCENE_W = PANEL.w;
export const SCENE_H = PANEL.h;

export const INK = '#33241a';        // dark brown ink
export const PAPER = '#f3e5c8';      // kraft folder paper
export const PAPER_DARK = '#e2cda1';
export const DESK = '#4a3626';       // wooden desk
export const RED = '#c0392b';        // stamp / string red
export const RED_BRIGHT = '#e74c3c';
export const TEAL = '#1f6f6b';
export const GOLD = '#d9a441';
export const CREAM = '#fdf6e3';

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_UI = '"Trebuchet MS", Verdana, sans-serif';
export const FONT_HAND = '"Comic Sans MS", "Segoe Print", cursive';

// Difficulty curve: differences to find, case-clock seconds, hints per case.
export const CASE_TUNING = [
  { diffs: 5, seconds: 180, hints: 3 },
  { diffs: 6, seconds: 200, hints: 3 },
  { diffs: 7, seconds: 220, hints: 3 },
  { diffs: 8, seconds: 240, hints: 2 },
  { diffs: 9, seconds: 260, hints: 2 },
  { diffs: 10, seconds: 300, hints: 2 },
];

export const SCORE = {
  find: 100,
  comboStep: 25,      // extra per combo level
  comboWindow: 6,     // seconds to keep a combo alive
  missPenalty: 40,
  missTime: 5,        // seconds docked per wrong click
  hintCost: 75,
  timeBonusPerSec: 2,
};
