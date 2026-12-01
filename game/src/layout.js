// Where everything sits on the 1280×720 canvas, computed fresh from the
// state each frame. The driver and the click handler both read this one
// object, so a button you can see is always the button you can click:
// layout.plots, layout.seeds (with .buy5), layout.tools, layout.orders
// (with .fill), layout.sellButton, layout.endDayButton, layout.startButton.

import { CROPS, PLOT_COLS, SEASON_DAYS, TOOLS, UPGRADES } from './config.js';

const GARDEN_X = 20;
const GARDEN_Y = 100;
const PLOT_W = 140;
const PLOT_H = 100;
const GAP_X = 10;
const GAP_Y = 12;

const SIDE_X = 776;
const SIDE_W = 488;

export function computeLayout(state, screen) {
  const layout = {
    plots: [],
    seeds: [],
    tools: [],
    orders: [],
    upgrades: [],
    calendar: [],
    startButton: { x: 490, y: 498, w: 300, h: 64 },
    howButton: { x: 490, y: 574, w: 300, h: 44 },
    againButton: { x: 490, y: 516, w: 300, h: 64 },
    sellButton: { x: 908, y: 584, w: 128, h: 46 },
    endDayButton: { x: 1052, y: 584, w: 212, h: 46 },
    muteButton: { x: 1180, y: 646, w: 84, h: 28 },
    pauseButton: { x: 1076, y: 646, w: 88, h: 28 },
    coinsBox: { x: 1004, y: 10, w: 260, h: 62 },
  };

  for (let i = 0; i < state.plots.length; i += 1) {
    const row = Math.floor(i / PLOT_COLS);
    const col = i % PLOT_COLS;
    layout.plots.push({
      x: GARDEN_X + col * (PLOT_W + GAP_X),
      y: GARDEN_Y + row * (PLOT_H + GAP_Y),
      w: PLOT_W,
      h: PLOT_H,
    });
  }

  CROPS.forEach((crop, i) => {
    const y = 116 + i * 36;
    layout.seeds.push({
      crop: crop.id,
      x: SIDE_X,
      y,
      w: SIDE_W,
      h: 32,
      buy5: { x: SIDE_X + SIDE_W - 58, y: y + 3, w: 52, h: 26 },
    });
  });

  TOOLS.forEach((tool, i) => {
    layout.tools.push({
      tool: tool.id,
      x: 20 + i * 140,
      y: 584,
      w: 132,
      h: 46,
    });
  });

  state.orders.forEach((order, i) => {
    const y = 400 + i * 36;
    layout.orders.push({
      crop: order.crop,
      x: SIDE_X,
      y,
      w: SIDE_W,
      h: 32,
      fill: { x: SIDE_X + SIDE_W - 84, y: y + 3, w: 78, h: 26 },
    });
  });

  UPGRADES.forEach((up, i) => {
    layout.upgrades.push({
      id: up.id,
      x: SIDE_X + i * 164,
      y: 536,
      w: 158,
      h: 30,
    });
  });

  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    layout.calendar.push({ day: d, x: 340 + (d - 1) * 32, y: 14, w: 30, h: 48 });
  }

  return layout;
}

export function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
