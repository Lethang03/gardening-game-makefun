// One place that knows where everything on screen is: the renderer draws
// these rectangles and the input handler clicks them, so the two can never
// drift apart. All coordinates are in the 1280x720 logical playfield.
import { CROPS, ORDER_SLOTS } from './config.js';
import { bedCount } from './state.js';

export const TOP_BAR = { x: 0, y: 0, w: 1280, h: 56 };
export const GARDEN = { x: 16, y: 68, w: 856, h: 640 };
export const SIDEBAR = { x: 888, y: 68, w: 376, h: 640 };

const BED_GAP = 10;
const BED_COLS = 5;
export const BED_W = (GARDEN.w - BED_GAP * (BED_COLS - 1)) / BED_COLS; // 163.2
export const BED_H = 148;

// Rectangle of bed `index` (0-19, five columns).
export function bedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return {
    x: GARDEN.x + col * (BED_W + BED_GAP),
    y: GARDEN.y + row * (BED_H + BED_GAP),
    w: BED_W,
    h: BED_H,
  };
}

// The strip where the locked fourth row waits until the extra row is bought.
export function lockedRowRect() {
  return {
    x: GARDEN.x,
    y: GARDEN.y + 3 * (BED_H + BED_GAP),
    w: GARDEN.w,
    h: BED_H,
  };
}

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

// Every clickable rectangle on the play screen, rebuilt from the state.
export function computeLayout(state) {
  const layout = {
    plots: [],
    tools: [],
    seeds: [],
    orders: [],
    upgrades: [],
    sellButton: null,
    endDayButton: null,
    muteButton: null,
    startButton: { x: 490, y: 520, w: 300, h: 64 },
    helpButton: { x: 490, y: 596, w: 300, h: 44 },
    restartButton: { x: 490, y: 560, w: 300, h: 64 },
    titleButton: { x: 490, y: 636, w: 300, h: 44 },
    seasonChips: [],
  };
  const count = bedCount(state);
  for (let i = 0; i < count; i += 1) layout.plots.push(bedRect(i));

  // Season calendar: 20 day chips across the top bar.
  const chipW = 24;
  const chipGap = 4;
  const chipsW = 20 * chipW + 19 * chipGap;
  const chipsX = 640 - chipsW / 2;
  for (let d = 1; d <= 20; d += 1) {
    layout.seasonChips.push({ x: chipsX + (d - 1) * (chipW + chipGap), y: 16, w: chipW, h: 26, day: d });
  }

  // Right sidebar, stacked top to bottom with a running cursor.
  // The stack is budgeted to end by y=712: tools 50, seeds 6x36, harvest 48,
  // orders 3x42, upgrades 38, end-day 40, with small gaps between sections.
  let y = SIDEBAR.y;
  const toolW = (SIDEBAR.w - 4 * 6) / 5;
  for (let i = 0; i < 5; i += 1) {
    layout.tools.push({ x: SIDEBAR.x + i * (toolW + 6), y, w: toolW, h: 50, index: i });
  }
  y += 50 + 6;
  layout.seedHeader = { x: SIDEBAR.x, y, w: SIDEBAR.w, h: 18 };
  y += 18 + 2;
  for (let i = 0; i < CROPS.length; i += 1) {
    const row = { x: SIDEBAR.x, y, w: SIDEBAR.w, h: 36, crop: CROPS[i].id };
    row.buy1 = { x: SIDEBAR.x + SIDEBAR.w - 116, y: y + 5, w: 54, h: 26 };
    row.buy5 = { x: SIDEBAR.x + SIDEBAR.w - 58, y: y + 5, w: 54, h: 26 };
    layout.seeds.push(row);
    y += 36 + 2;
  }
  y += 4;
  layout.harvestBox = { x: SIDEBAR.x, y, w: SIDEBAR.w, h: 48 };
  layout.sellButton = { x: SIDEBAR.x + SIDEBAR.w - 110, y: y + 7, w: 104, h: 34 };
  y += 48 + 6;
  layout.orderHeader = { x: SIDEBAR.x, y, w: SIDEBAR.w, h: 18 };
  y += 18 + 2;
  for (let i = 0; i < ORDER_SLOTS; i += 1) {
    const row = { x: SIDEBAR.x, y, w: SIDEBAR.w, h: 42, index: i };
    row.fill = { x: SIDEBAR.x + SIDEBAR.w - 62, y: y + 7, w: 56, h: 28 };
    layout.orders.push(row);
    y += 42 + 3;
  }
  y += 4;
  layout.upgradeHeader = { x: SIDEBAR.x, y, w: SIDEBAR.w, h: 18 };
  y += 18 + 2;
  const upW = (SIDEBAR.w - 2 * 6) / 3;
  for (let i = 0; i < 3; i += 1) {
    layout.upgrades.push({ x: SIDEBAR.x + i * (upW + 6), y, w: upW, h: 38, index: i });
  }
  y += 38 + 6;
  layout.endDayButton = { x: SIDEBAR.x, y, w: SIDEBAR.w, h: 40 };
  layout.muteButton = { x: 1240, y: 10, w: 32, h: 32 };
  return layout;
}

// What a click at logical (x, y) hits, or null.
export function hitTest(layout, state, x, y, screen) {
  if (screen === 'title') {
    if (inside(layout.startButton, x, y)) return { kind: 'start' };
    if (inside(layout.helpButton, x, y)) return { kind: 'help' };
    return null;
  }
  if (screen === 'over') {
    if (inside(layout.restartButton, x, y)) return { kind: 'restart' };
    if (inside(layout.titleButton, x, y)) return { kind: 'title' };
    return null;
  }
  if (inside(layout.muteButton, x, y)) return { kind: 'mute' };
  if (inside(layout.endDayButton, x, y)) return { kind: 'endDay' };
  if (inside(layout.sellButton, x, y)) return { kind: 'sell' };
  for (let i = 0; i < layout.plots.length; i += 1) {
    if (inside(layout.plots[i], x, y)) return { kind: 'plot', index: i };
  }
  for (let i = 0; i < layout.tools.length; i += 1) {
    if (inside(layout.tools[i], x, y)) return { kind: 'tool', index: i };
  }
  for (let i = 0; i < layout.seeds.length; i += 1) {
    const row = layout.seeds[i];
    if (inside(row.buy1, x, y)) return { kind: 'buySeed', crop: row.crop, count: 1 };
    if (inside(row.buy5, x, y)) return { kind: 'buySeed', crop: row.crop, count: 5 };
    if (inside(row, x, y)) return { kind: 'selectSeed', crop: row.crop };
  }
  for (let i = 0; i < layout.orders.length; i += 1) {
    const row = layout.orders[i];
    if (inside(row.fill, x, y)) return { kind: 'fillOrder', index: i };
  }
  for (let i = 0; i < layout.upgrades.length; i += 1) {
    if (inside(layout.upgrades[i], x, y)) return { kind: 'upgrade', index: i };
  }
  if (!state.extraRow && inside(lockedRowRect(), x, y)) return { kind: 'upgrade', index: 0 };
  return null;
}
