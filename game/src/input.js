// Pointer and keyboard input. Clicks land either on a button (footer,
// title, map, report, pause) or inside one of the two photographs, where
// they become a guess in scene coordinates. Keys: H hint, M magnifier,
// P/Esc pause, S sound, 1-6 open a case from the map, Enter advances.

import { PANEL } from './config.js';
import { footerButtons } from './render.js';
import { titleButtons, howtoButtons, mapCards, mapButtons, winButtons, pauseButtons } from './screens.js';
import { startCase, guessAt, useHint } from './state.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { LEVELS } from './levels.js';

const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

function pressButton(g, id) {
  sfx.click();
  if (id === 'play' || id === 'map') { g.screen = 'map'; g.paused = false; sfx.paper(); }
  else if (id === 'title') { g.screen = 'title'; }
  else if (id === 'howto') { g.showHowto = true; }
  else if (id === 'close-howto') { g.showHowto = false; }
  else if (id === 'hint') { useHint(g); }
  else if (id === 'magnifier') { g.magnifier = !g.magnifier; }
  else if (id === 'pause') { g.paused = true; }
  else if (id === 'resume') { g.paused = false; }
  else if (id === 'restart' || id === 'replay') { startCase(g, g.levelIdx); }
  else if (id === 'next') { startCase(g, Math.min(LEVELS.length - 1, g.levelIdx + 1)); }
  else if (id === 'mute') { setMuted(!isMuted()); }
  else if (id.startsWith('case-')) {
    const idx = Number(id.slice(5));
    if (idx < g.progress.unlocked) startCase(g, idx);
  }
}

export function handleClick(g, x, y) {
  if (g.screen === 'title') {
    const buttons = g.showHowto ? howtoButtons() : titleButtons();
    for (const b of buttons) if (inRect(x, y, b)) return pressButton(g, b.id);
    return;
  }
  if (g.screen === 'map') {
    for (const b of mapButtons()) if (inRect(x, y, b)) return pressButton(g, b.id);
    for (const card of mapCards(g)) {
      if (inRect(x, y, card) && !card.locked) return pressButton(g, card.id);
    }
    return;
  }
  if (g.screen === 'win' || g.screen === 'lose') {
    for (const b of winButtons(g)) if (inRect(x, y, b)) return pressButton(g, b.id);
    return;
  }
  if (g.screen === 'play') {
    if (g.paused) {
      for (const b of pauseButtons()) if (inRect(x, y, b)) return pressButton(g, b.id);
      return;
    }
    for (const b of footerButtons(g)) {
      if (inRect(x, y, b) && !b.disabled) return pressButton(g, b.id);
    }
    for (const panelX of [PANEL.leftX, PANEL.rightX]) {
      if (x >= panelX && x <= panelX + PANEL.w && y >= PANEL.y && y <= PANEL.y + PANEL.h) {
        guessAt(g, x - panelX, y - PANEL.y, x, y);
        return;
      }
    }
  }
}

export function handleKey(g, key) {
  const k = key.toLowerCase();
  if (k === 's') { setMuted(!isMuted()); return; }
  if (g.screen === 'play') {
    if (k === 'h') useHint(g);
    else if (k === 'm') g.magnifier = !g.magnifier;
    else if (k === 'p' || k === 'escape') g.paused = !g.paused;
  } else if (g.screen === 'map') {
    const idx = Number(k) - 1;
    if (idx >= 0 && idx < LEVELS.length && idx < g.progress.unlocked) startCase(g, idx);
    else if (k === 'escape') g.screen = 'title';
  } else if (g.screen === 'title') {
    if (k === 'enter' || k === ' ') { g.screen = 'map'; sfx.paper(); }
    else if (k === 'escape') g.showHowto = false;
  } else if (g.screen === 'win' || g.screen === 'lose') {
    if (k === 'enter') {
      if (g.screen === 'win' && g.levelIdx + 1 < LEVELS.length) startCase(g, g.levelIdx + 1);
      else startCase(g, g.levelIdx);
    } else if (k === 'escape') g.screen = 'map';
  }
}
