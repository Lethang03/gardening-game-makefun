// Keyboard and mouse: clicks map to the layout's rectangles, keys pick
// tools and seeds, and the mouse position is tracked so the renderer can
// draw the held tool (a watering can) at the cursor. Input comes out as a
// small queue the main loop drains, so it never mutates the world mid-frame.
import { CROPS } from './config.js';
import { TOOLS } from './state.js';
import { hitTest } from './layout.js';

export const ACTION_CONFIRM = 1 << 0;
export const ACTION_END_DAY = 1 << 1;

export function createInput(canvas, getScreen, getLayout, getState) {
  let actions = 0;
  let mouse = { x: -1, y: -1, inside: false };
  let clicked = null;
  const keys = new Set();

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    mouse = { x: p.x, y: p.y, inside: true };
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    mouse = { x: p.x, y: p.y, inside: true };
    clicked = hitTest(getLayout(), getState(), p.x, p.y, getScreen());
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    const toolIndex = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(event.code);
    if (toolIndex >= 0) clicked = { kind: 'tool', index: toolIndex };
    else if (event.code === 'KeyE' || event.code === 'Enter') actions |= ACTION_END_DAY;
    else if (event.code === 'Space') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyM') clicked = { kind: 'mute' };
    else {
      const seedIndex = ['KeyQ', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF'].indexOf(event.code);
      if (seedIndex >= 0 && CROPS[seedIndex]) clicked = { kind: 'selectSeed', crop: CROPS[seedIndex].id };
    }
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));

  return {
    get mouse() { return mouse; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const taken = clicked;
      clicked = null;
      return taken;
    },
    get toolNames() { return TOOLS.map((t) => t.name); },
  };
}
